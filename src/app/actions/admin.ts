"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { OrderStatus } from "@prisma/client";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { clampScale } from "@/lib/display-scale";
import { readColorHexes } from "@/lib/colors";
import { readSettings } from "@/lib/site-settings";
import { readLooks } from "@/lib/lookbook-data";
import { cleanImage, cloudinaryEnabled, diagnoseCloudinary } from "@/lib/cloudinary";

type State = { error?: string; ok?: boolean } | null;

const variantSchema = z.object({
  id: z.string().optional(),
  size: z.string().trim().min(1),
  color: z.string().trim().min(1),
  sku: z.string().trim().optional(),
  stock: z.coerce.number().int().min(0),
});

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Nom trop court."),
  slug: z.string().trim().optional(),
  description: z.string().trim().min(10, "Ajoutez une description d'au moins 10 caractères."),
  brand: z.string().trim().optional(),
  material: z.string().trim().optional(),
  fit: z.string().trim().optional(),
  price: z.coerce.number().int().positive("Le prix doit être positif."),
  compareAtPrice: z.coerce.number().int().positive().optional().or(z.literal("").transform(() => undefined)),
  gender: z.enum(["HOMME", "UNISEXE"]),
  categoryId: z.string().min(1, "Choisissez une catégorie."),
  featured: z.coerce.boolean(),
  active: z.coerce.boolean(),
  images: z.array(z.string().min(1)).min(1, "Ajoutez au moins une image."),
  displayScale: z.coerce.number().optional().transform((v) => clampScale(v ?? 100)),
  colorHexes: z.string().optional().transform((v) => { try { return readColorHexes(JSON.parse(v || "{}")); } catch { return {}; } }),
  recolorPrecision: z.coerce.number().optional().transform((v) => Math.max(0, Math.min(100, Math.round(v ?? 60)))),
  variants: z.array(variantSchema).min(1, "Ajoutez au moins une taille/couleur."),
});

export async function saveProduct(_: State, form: FormData): Promise<State> {
  await requireStaff();
  const raw = {
    ...Object.fromEntries(form),
    featured: form.get("featured") === "on",
    active: form.get("active") === "on",
    images: JSON.parse((form.get("images") as string) || "[]"),
    variants: JSON.parse((form.get("variants") as string) || "[]"),
  };
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, variants, ...d } = parsed.data;
  const slug = slugify(d.slug || d.name);

  const clash = await prisma.product.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) return { error: `L'adresse « ${slug} » est déjà utilisée par un autre produit.` };

  const data = { ...d, slug, brand: d.brand || null, material: d.material || null, fit: d.fit || null, compareAtPrice: d.compareAtPrice ?? null };

  try {
    await prisma.$transaction(async (tx) => {
      const product = id ? await tx.product.update({ where: { id }, data }) : await tx.product.create({ data });
      const keep = variants.filter((v) => v.id).map((v) => v.id!);
      // Variantes supprimées : on ne supprime que celles jamais commandées, sinon stock à 0.
      const removed = await tx.variant.findMany({ where: { productId: product.id, id: { notIn: keep } }, include: { _count: { select: { orderItems: true } } } });
      for (const r of removed) {
        if (r._count.orderItems === 0) await tx.variant.delete({ where: { id: r.id } });
        else await tx.variant.update({ where: { id: r.id }, data: { stock: 0 } });
      }
      for (const v of variants) {
        const sku = v.sku || `${slug}-${v.size}-${v.color}`.toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z0-9]+/g, "-");
        if (v.id) await tx.variant.update({ where: { id: v.id }, data: { size: v.size, color: v.color, stock: v.stock, sku } });
        else await tx.variant.create({ data: { productId: product.id, size: v.size, color: v.color, stock: v.stock, sku } });
      }
    });
  } catch (e) {
    console.error(e);
    return { error: "Enregistrement impossible : deux variantes ont peut-être la même taille, couleur ou référence." };
  }

  revalidatePath("/", "layout");
  redirect("/admin/produits");
}

export async function toggleProduct(id: string, active: boolean) {
  await requireStaff();
  await prisma.product.update({ where: { id }, data: { active } });
  revalidatePath("/", "layout");
}

const NEXT_STATUS: OrderStatus[] = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

export async function updateOrderStatus(form: FormData) {
  await requireStaff();
  const id = form.get("id") as string;
  const status = form.get("status") as OrderStatus;
  if (!NEXT_STATUS.includes(status)) return;

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
    // Annulation d'une commande payée : on remet le stock.
    if (status === "CANCELLED" && order.stockDeducted) {
      for (const i of order.items) await tx.variant.update({ where: { id: i.variantId }, data: { stock: { increment: i.quantity } } });
      await tx.order.update({ where: { id }, data: { status, stockDeducted: false } });
      return;
    }
    await tx.order.update({ where: { id }, data: { status } });
  });
  // E-mail au client (une seule fois par statut)
  revalidatePath(`/admin/commandes/${id}`);
  revalidatePath("/admin/commandes");
}

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  image: z.string().trim().optional(),
  position: z.coerce.number().int().default(0),
});

export async function saveCategory(_: State, form: FormData): Promise<State> {
  await requireStaff();
  const parsed = categorySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Nom de catégorie invalide." };
  const { id, image, ...rest } = parsed.data;
  const d = { ...rest, image: image || null };
  const slug = slugify(d.name);
  try {
    if (id) await prisma.category.update({ where: { id }, data: { ...d, slug } });
    else await prisma.category.create({ data: { ...d, slug } });
  } catch {
    return { error: "Une catégorie porte déjà ce nom." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ───────────── Photos & tailles ───────────── */

/** Règle la taille d'affichage d'un article (en %). */
export async function setDisplayScale(id: string, value: number) {
  await requireStaff();
  const displayScale = clampScale(value);
  const p = await prisma.product.update({ where: { id }, data: { displayScale }, select: { slug: true } });
  revalidatePath("/", "layout");
  return { ok: true, displayScale, slug: p.slug };
}

/** Applique la même taille à plusieurs articles (toute une catégorie, par exemple). */
export async function setDisplayScaleMany(ids: string[], value: number) {
  await requireStaff();
  const displayScale = clampScale(value);
  await prisma.product.updateMany({ where: { id: { in: ids } }, data: { displayScale } });
  revalidatePath("/", "layout");
  return { ok: true, displayScale };
}

export type CleanBatch = {
  error?: string;
  next: string | null;     // identifiant du prochain article à traiter, null = terminé
  processed: number;       // articles traités dans ce lot
  cleaned: number;         // photos détourées dans ce lot
  failed: { name: string; error: string }[];
};

/**
 * Retire le fond (IA Cloudinary) des photos de tous les articles, par lots de 3
 * pour rester sous la limite de durée d'une requête. Le navigateur rappelle l'action jusqu'à la fin.
 */
export async function cleanPhotosBatch(cursor: string | null, onlyIds?: string[]): Promise<CleanBatch> {
  await requireStaff();
  if (!cloudinaryEnabled()) {
    return { error: "Cloudinary n'est pas configuré : remplissez CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET dans .env.", next: null, processed: 0, cleaned: 0, failed: [] };
  }
  const products = await prisma.product.findMany({
    where: onlyIds ? { id: { in: onlyIds } } : undefined,
    orderBy: { id: "asc" },
    take: 4,
    ...(cursor ? { cursor: { id: cursor } } : {}),
    select: { id: true, name: true, images: true },
  });
  const batch = products.slice(0, 3);
  let cleaned = 0;
  const failed: CleanBatch["failed"] = [];
  for (const p of batch) {
    const results = [];
    for (const src of p.images) results.push(await cleanImage(src));
    cleaned += results.filter((r) => r.status === "nettoyee").length;
    for (const r of results) if (r.status === "echec") failed.push({ name: p.name, error: r.error ?? "Échec" });
    const images = results.map((r) => r.url);
    if (images.some((u, i) => u !== p.images[i])) await prisma.product.update({ where: { id: p.id }, data: { images } });
  }
  if (batch.length) revalidatePath("/", "layout");
  return { next: products[3]?.id ?? null, processed: batch.length, cleaned, failed };
}

/* ───────────── Pubs & bannières ───────────── */

const promoSchema = z.object({
  id: z.string().optional(),
  placement: z.enum(["hero", "annonce", "accueil", "boutique"]),
  kicker: z.string().trim().max(80).default(""),
  title: z.string().trim().min(2, "Ajoutez un titre (2 caractères au moins).").max(140),
  text: z.string().trim().max(400).default(""),
  ctaLabel: z.string().trim().max(40).default(""),
  href: z.string().trim().max(300).default("").refine((v) => !v || v.startsWith("/") || /^https?:\/\//.test(v), "Le lien doit commencer par / (page du site) ou https://"),
  image: z.string().trim().max(500).default(""),
  bg: z.string().regex(/^#[0-9a-f]{6}$/i, "Couleur de fond invalide."),
  dark: z.boolean(),
  active: z.boolean(),
  startsAt: z.string().default(""),
  endsAt: z.string().default(""),
});

const day = (v: string, end = false) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T${end ? "23:59:59" : "00:00:00"}`) : null);

export async function savePromo(input: unknown): Promise<{ error?: string; id?: string }> {
  await requireStaff();
  const parsed = promoSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, startsAt, endsAt, ...d } = parsed.data;
  const s = day(startsAt), e = day(endsAt, true);
  if (s && e && e < s) return { error: "La date de fin est avant la date de début." };
  const data = {
    ...d, kicker: d.kicker || null, text: d.text || null, ctaLabel: d.ctaLabel || null, href: d.href || null, image: d.image || null,
    startsAt: s, endsAt: e,
  };
  const saved = id
    ? await prisma.promo.update({ where: { id }, data })
    : await prisma.promo.create({ data: { ...data, position: await prisma.promo.count({ where: { placement: d.placement } }) } });
  revalidatePath("/", "layout");
  return { id: saved.id };
}

export async function deletePromo(id: string) {
  await requireStaff();
  await prisma.promo.delete({ where: { id } });
  revalidatePath("/", "layout");
}

/** Enregistre le nouvel ordre d'un emplacement (liste d'identifiants). */
export async function reorderPromos(ids: string[]) {
  await requireStaff();
  await prisma.$transaction(ids.map((id, position) => prisma.promo.update({ where: { id }, data: { position } })));
  revalidatePath("/", "layout");
}

export async function saveSiteSettings(input: unknown): Promise<{ error?: string }> {
  await requireStaff();
  const value = readSettings(input);
  await prisma.setting.upsert({ where: { key: "site" }, update: { value }, create: { key: "site", value } });
  revalidatePath("/", "layout");
  return {};
}

/* ───────────── Lancement : vérifications, boutiques, produits d'exemple ───────────── */

export async function runCloudinaryCheck(full: boolean) {
  await requireStaff();
  return diagnoseCloudinary(full);
}

/** Produits d'exemple : ceux dont toutes les photos sont les dessins fournis (/produits/….svg). */
const isDemo = (images: string[]) => images.length > 0 && images.every((i) => i.startsWith("/produits/"));

export async function removeDemoProducts(): Promise<{ deleted: number; hidden: number }> {
  await requireStaff();
  const products = await prisma.product.findMany({ select: { id: true, images: true, _count: { select: { orderItems: true } } } });
  const demo = products.filter((p) => isDemo(p.images));
  const withOrders = demo.filter((p) => p._count.orderItems > 0).map((p) => p.id);
  const free = demo.filter((p) => p._count.orderItems === 0).map((p) => p.id);
  // Déjà commandés : masqués (l'historique des commandes reste intact). Les autres : supprimés.
  if (withOrders.length) await prisma.product.updateMany({ where: { id: { in: withOrders } }, data: { active: false } });
  if (free.length) await prisma.product.deleteMany({ where: { id: { in: free } } });
  revalidatePath("/", "layout");
  return { deleted: free.length, hidden: withOrders.length };
}

const storeSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Nom trop court."),
  area: z.string().trim().min(2, "Indiquez le quartier."),
  address: z.string().trim().min(5, "Indiquez l'adresse (repère compris)."),
  phone: z.string().trim().regex(/^(\+225)?\s?\d{2}(\s?\d{2}){4}$/, "Téléphone au format 07 00 00 00 00."),
  whatsapp: z.string().trim().refine((v) => !v || /^(\+225)?\s?\d{2}(\s?\d{2}){4}$/.test(v), "WhatsApp au format 07 00 00 00 00.").default(""),
  hours: z.string().trim().min(3, "Indiquez les horaires."),
  mapsUrl: z.string().trim().refine((v) => !v || /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/.test(v), "Collez un lien Google Maps (https://maps.app.goo.gl/…).").default(""),
  active: z.boolean(),
  position: z.coerce.number().int().default(0),
});

export async function saveStore(input: unknown): Promise<{ error?: string; id?: string }> {
  await requireStaff();
  const parsed = storeSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...d } = parsed.data;
  const data = { ...d, whatsapp: d.whatsapp || null, mapsUrl: d.mapsUrl || null };
  const s = id ? await prisma.store.update({ where: { id }, data }) : await prisma.store.create({ data });
  revalidatePath("/", "layout");
  return { id: s.id };
}

export async function deleteStore(id: string): Promise<{ error?: string; hidden?: boolean }> {
  await requireStaff();
  const used = await prisma.order.count({ where: { storeId: id } });
  if (used) {
    await prisma.store.update({ where: { id }, data: { active: false } });
    revalidatePath("/", "layout");
    return { hidden: true };
  }
  await prisma.store.delete({ where: { id } });
  revalidatePath("/", "layout");
  return {};
}

/* ───────────── Lookbook d'accueil ───────────── */

export async function saveLookbook(input: unknown): Promise<{ error?: string; count?: number }> {
  await requireStaff();
  const looks = readLooks(input);
  if (!looks) return { error: "Données invalides." };
  if (Array.isArray(input) && looks.length < input.length) {
    return { error: "Chaque look doit avoir une photo valide et un titre." };
  }
  await prisma.setting.upsert({ where: { key: "lookbook" }, update: { value: looks }, create: { key: "lookbook", value: looks } });
  revalidatePath("/", "layout");
  return { count: looks.length };
}

/** Revenir aux looks fournis avec le site. */
export async function resetLookbook() {
  await requireStaff();
  await prisma.setting.deleteMany({ where: { key: "lookbook" } });
  revalidatePath("/", "layout");
}

/** Mot de passe oublié : l'administrateur génère un mot de passe provisoire à transmettre au client (en boutique, par téléphone ou WhatsApp). */
export async function resetCustomerPassword(userId: string): Promise<{ password?: string; error?: string }> {
  await requireStaff();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "CUSTOMER") return { error: "Client introuvable." };
  const { randomInt } = await import("node:crypto");
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const password = Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  const { resetRateLimit } = await import("@/lib/rate-limit");
  await resetRateLimit(`login:${user.email}`);
  return { password };
}

/* ─── Personnel (réservé aux administrateurs) ─── */

const tempPassword = async () => {
  const { randomInt } = await import("node:crypto");
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
};

const staffSchema = z.object({
  firstName: z.string().trim().min(1, "Prénom requis.").max(60),
  lastName: z.string().trim().min(1, "Nom requis.").max(60),
  email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
  phone: z.string().trim().max(30).optional(),
});

/**
 * Ajoute un membre du personnel. Si l'e-mail appartient déjà à un client, son compte passe en « personnel »
 * (il garde son mot de passe). Sinon un compte est créé avec un mot de passe provisoire à lui transmettre.
 */
export async function addStaff(input: unknown): Promise<{ error?: string; password?: string; promoted?: boolean }> {
  await requireAdmin();
  const parsed = staffSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { firstName, lastName, email, phone } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role === "ADMIN") return { error: "Ce compte est déjà administrateur." };
    if (existing.role === "STAFF") return { error: "Ce compte fait déjà partie du personnel." };
    await prisma.user.update({ where: { id: existing.id }, data: { role: "STAFF" } });
    revalidatePath("/admin/personnel");
    return { promoted: true };
  }
  const password = await tempPassword();
  await prisma.user.create({
    data: { firstName, lastName, name: `${firstName} ${lastName}`, email, phone: phone || null, role: "STAFF", passwordHash: await bcrypt.hash(password, 10) },
  });
  revalidatePath("/admin/personnel");
  return { password };
}

/** Retire l'accès à la gestion : le compte redevient un compte client normal. */
export async function removeStaff(userId: string): Promise<{ error?: string }> {
  await requireAdmin();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "STAFF") return { error: "Membre introuvable." };
  await prisma.user.update({ where: { id: userId }, data: { role: "CUSTOMER" } });
  revalidatePath("/admin/personnel");
  return {};
}

/** Nouveau mot de passe provisoire pour un membre du personnel qui a oublié le sien. */
export async function resetStaffPassword(userId: string): Promise<{ password?: string; error?: string }> {
  await requireAdmin();
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "STAFF") return { error: "Membre introuvable." };
  const password = await tempPassword();
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  const { resetRateLimit } = await import("@/lib/rate-limit");
  await resetRateLimit(`login:${user.email}`);
  return { password };
}
