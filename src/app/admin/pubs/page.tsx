import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/promos";
import { getLookbook } from "@/lib/lookbook";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { PromosManager } from "@/components/admin/promos-manager";
import type { PromoData, Placement } from "@/lib/site-settings";

export const metadata: Metadata = { title: "Pubs & bannières" };
export const dynamic = "force-dynamic";

const ymd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export default async function PubsPage() {
  const [promos, settings, products, lookbook, categories] = await Promise.all([
    prisma.promo.findMany({ orderBy: [{ placement: "asc" }, { position: "asc" }] }),
    getSettings(),
    prisma.product.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { name: true, images: true } }),
    getLookbook(),
    prisma.category.findMany({ orderBy: { position: "asc" }, select: { name: true, slug: true } }),
  ]);
  const data: PromoData[] = promos.map((p) => ({
    id: p.id, placement: p.placement as Placement, kicker: p.kicker ?? "", title: p.title, text: p.text ?? "",
    ctaLabel: p.ctaLabel ?? "", href: p.href ?? "", image: p.image ?? "", bg: p.bg, dark: p.dark, active: p.active,
    startsAt: ymd(p.startsAt), endsAt: ymd(p.endsAt),
  }));
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-black">Pubs &amp; bannières</h1>
        <p className="text-muted mt-1 max-w-2xl">
          Réglez le lookbook d&apos;accueil, le bandeau d&apos;annonce, les encarts publicitaires, les bandes défilantes et l&apos;écran d&apos;entrée.
          L&apos;aperçu se met à jour pendant que vous tapez ; rien ne change sur le site avant « Enregistrer ».
        </p>
      </header>
      <PromosManager
        promos={data}
        settings={settings}
        photos={products.filter((p) => p.images[0]).map((p) => ({ name: p.name, image: p.images[0] }))}
        cloudinary={cloudinaryEnabled()}
        lookbook={lookbook}
        categories={categories}
      />
    </div>
  );
}
