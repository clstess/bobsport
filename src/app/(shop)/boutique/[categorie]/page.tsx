import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Breadcrumb } from "@/components/breadcrumb";
import { ProductListing } from "@/components/product-listing";
import { Ticker } from "@/components/ticker";
import { getSettings } from "@/lib/promos";
import { CATEGORY_HINT } from "@/lib/content";
import type { CatalogParams } from "@/lib/catalog";

type Props = { params: Promise<{ categorie: string }>; searchParams: Promise<CatalogParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await prisma.category.findUnique({ where: { slug: (await params).categorie } });
  return c ? { title: c.name, description: CATEGORY_HINT[c.slug] ?? c.description ?? undefined } : { title: "Rayon introuvable" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ categorie }, sp] = await Promise.all([params, searchParams]);
  const [category, others] = await Promise.all([
    prisma.category.findUnique({ where: { slug: categorie } }),
    prisma.category.findMany({ where: { NOT: { slug: categorie } }, orderBy: { position: "asc" } }),
  ]);
  if (!category) notFound();

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 pt-8">
        <Breadcrumb items={[{ label: "Boutique", href: "/boutique" }, { label: category.name }]} />
      </div>
      <section className="mx-auto max-w-7xl px-4 pt-8">
        <h1 className="display text-6xl sm:text-8xl md:text-[10rem]">{category.name}</h1>
        <p className="mt-4 text-lg max-w-lg">{CATEGORY_HINT[category.slug] ?? category.description}</p>
      </section>
      <section className="mx-auto max-w-7xl px-4 mt-12">
        <ProductListing sp={sp} basePath={`/boutique/${category.slug}`} categorySlug={category.slug} />
      </section>
      <section className="mx-auto max-w-7xl px-4 mt-24">
        <h2 className="font-bold text-xl mb-4">Les autres rayons</h2>
        <div className="flex flex-wrap gap-2">
          {others.map((c) => (
            <Link key={c.id} href={`/boutique/${c.slug}`} className="display text-5xl rounded-2xl bg-card border border-line px-6 py-3 hover:bg-ink hover:text-white">{c.name}</Link>
          ))}
        </div>
      </section>
      <div className="mt-24"><Ticker items={(await getSettings()).tickerConfiance} /></div>
    </>
  );
}
