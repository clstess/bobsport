"use server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import crypto from "node:crypto";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { shippingFee } from "@/lib/shipping";
import { initPayment } from "@/lib/cinetpay";
import { generateOrderNumber } from "@/lib/orders";

const schema = z
  .object({
    customerName: z.string().trim().min(2, "Indiquez votre nom complet."),
    email: z.string().trim().toLowerCase().email("Adresse e-mail invalide."),
    phone: z.string().trim().regex(/^(\+225)?\s?\d{2}(\s?\d{2}){4}$/, "Numéro Mobile Money au format 07 00 00 00 00."),
    deliveryMethod: z.enum(["LIVRAISON", "RETRAIT"]),
    storeId: z.string().optional(),
    city: z.string().optional(),
    commune: z.string().optional(),
    address: z.string().optional(),
    note: z.string().max(500).optional(),
    items: z.array(z.object({ variantId: z.string(), quantity: z.number().int().min(1).max(20) })).min(1, "Votre panier est vide."),
  })
  .superRefine((d, ctx) => {
    if (d.deliveryMethod === "LIVRAISON" && (!d.city || !d.commune || !d.address || d.address.trim().length < 5)) {
      ctx.addIssue({ code: "custom", message: "Indiquez la ville, la commune et l'adresse de livraison." });
    }
    if (d.deliveryMethod === "RETRAIT" && !d.storeId) {
      ctx.addIssue({ code: "custom", message: "Choisissez la boutique de retrait." });
    }
  });

export type CheckoutInput = z.infer<typeof schema>;
export type CheckoutResult = { ok: true; paymentUrl: string; orderNumber: string } | { ok: false; error: string };

export async function createOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const data = parsed.data;
  const session = await auth();

  // Anti-abus : 10 commandes au plus par tranche de 10 minutes depuis une même connexion.
  const limit = await rateLimit(`checkout:${await clientIp()}`, 10, 600);
  if (!limit.ok) return { ok: false, error: `Trop de commandes en peu de temps. Réessayez dans ${limit.retryInMinutes} min.` };

  if (data.deliveryMethod === "RETRAIT" && !(await prisma.store.findFirst({ where: { id: data.storeId, active: true } }))) {
    return { ok: false, error: "Cette boutique n'est plus disponible pour le retrait. Choisissez-en une autre." };
  }

  // Les prix et stocks viennent TOUJOURS de la base, jamais du navigateur.
  const variants = await prisma.variant.findMany({
    where: { id: { in: data.items.map((i) => i.variantId) } },
    include: { product: true },
  });

  const lines = [];
  for (const item of data.items) {
    const v = variants.find((x) => x.id === item.variantId);
    if (!v || !v.product.active) return { ok: false, error: "Un article de votre panier n'est plus disponible. Retirez-le pour continuer." };
    if (v.stock < item.quantity) {
      return { ok: false, error: `Stock insuffisant pour ${v.product.name} (${v.size}) : ${v.stock} disponible(s).` };
    }
    lines.push({ v, quantity: item.quantity });
  }

  const subtotal = lines.reduce((n, l) => n + l.v.product.price * l.quantity, 0);
  const fee = shippingFee(data.city, subtotal, data.deliveryMethod);
  const total = subtotal + fee;
  const number = generateOrderNumber();
  // Sert aussi de jeton d'accès à la page de suivi de commande : doit être imprévisible.
  const transactionId = `${number}-${crypto.randomBytes(6).toString("hex")}`.toUpperCase();

  const order = await prisma.order.create({
    data: {
      number,
      userId: session?.user?.id,
      customerName: data.customerName,
      email: data.email,
      phone: data.phone,
      deliveryMethod: data.deliveryMethod,
      storeId: data.deliveryMethod === "RETRAIT" ? data.storeId : null,
      city: data.deliveryMethod === "LIVRAISON" ? data.city : null,
      commune: data.deliveryMethod === "LIVRAISON" ? data.commune : null,
      address: data.deliveryMethod === "LIVRAISON" ? data.address : null,
      note: data.note,
      subtotal,
      shippingFee: fee,
      total,
      items: {
        create: lines.map(({ v, quantity }) => ({
          productId: v.productId, variantId: v.id, name: v.product.name, size: v.size, color: v.color,
          image: v.product.images[0], unitPrice: v.product.price, quantity,
        })),
      },
      payment: { create: { transactionId, amount: total } },
    },
  });

  try {
    const { paymentUrl } = await initPayment({
      transactionId, amount: total, orderNumber: number,
      description: `Commande ${number} BOBSPORT`,
      customerName: data.customerName, customerEmail: data.email, customerPhone: data.phone.replace(/\D/g, "").slice(-10),
    });
    await prisma.payment.update({ where: { orderId: order.id }, data: { paymentUrl } });
    return { ok: true, paymentUrl, orderNumber: number };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Le paiement n'a pas pu démarrer. Réessayez dans un instant." };
  }
}
