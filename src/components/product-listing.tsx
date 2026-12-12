import Link from "next/link";
import { Suspense } from "react";
import { getCatalog, BUDGETS, SORTS, type CatalogParams } from "@/lib/catalog";
import { GENDER_LABEL } from "@/lib/format";
import { ProductCard } from "./product-card";
import { FilterBar } from "./filter-bar";

/** Liste filtrable des produits, partagée par /boutique et /boutique/[categorie]. */
export async function ProductListing({ sp, basePath, categorySlug }: { sp: CatalogParams; basePath: string; categorySlug?: string }) {
  const { products, total, page, pages, smart } = await getCatalog(sp, categorySlug);
  const budgets = Object.fromEntries(Object.entries(BUDGETS).map(([k, v]) => [k, { label: v.label }]));
  const sorts = Object.fromEntries(Object.entries(SORTS).map(([k, v]) => [k, { label: v.label }]));
  const gender = sp.genre;

  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    Object.entries({ ...sp, page: undefined, ...patch }).forEach(([k, v]) => v && p.set(k, v));
    const s = p.toString();
    return `${basePath}${s ? `?${s}` : ""}#produits`;
  };
  const filtered = !!(sp.q || sp.budget || sp.genre || sp.promo || sp.tri);

  return (
    <div id="produits" className="scroll-mt-24">
      <Suspense><FilterBar budgets={budgets} sorts={sorts} /></Suspense>
      {smart && (
        <div className="mt-4 rounded-2xl border border-cobalt/30 bg-cobalt/5 p-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-cobalt">Recherche intelligente :</span>
          {smart.labels.length > 0
            ? smart.labels.map((l) => <span key={l} className="rounded-full bg-card border border-line px-3 py-1 text-sm font-semibold">{l}</span>)
            : <span className="text-sm">aucun critère reconnu, tous les produits sont affichés</span>}
          <Link href={href({ smart: undefined })} scroll={false} className="ml-auto text-sm font-semibold underline underline-offset-4">Chercher le texte exact</Link>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(["HOMME"] as const).map((g) => (
          <Link key={g} href={href({ genre: gender === g ? undefined : g })} scroll={false}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${gender === g ? "bg-ink text-white" : "bg-card border border-line"}`}>
            {GENDER_LABEL[g]}
          </Link>
        ))}
        <Link href={href({ promo: sp.promo === "1" ? undefined : "1" })} scroll={false}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${sp.promo === "1" ? "bg-sun" : "bg-card border border-line"}`}>
          En promotion
        </Link>
        <span className="ml-auto text-muted">{total} produit{total > 1 ? "s" : ""}{sp.q && <> pour « {sp.q} »</>}</span>
      </div>

      {products.length === 0 ? (
        <div className="mt-8 rounded-3xl bg-card border border-line p-10">
          <p className="text-xl font-semibold">Aucun produit ne correspond à ces critères.</p>
          <p className="text-muted mt-1">Élargissez le budget ou retirez un filtre.</p>
          {filtered && <Link href={`${basePath}#produits`} className="btn btn-dark mt-6">Effacer les filtres</Link>}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-5 gap-y-14">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-12 flex gap-2" aria-label="Pagination">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={href({ page: String(n) })} aria-current={n === page ? "page" : undefined}
              className={`h-11 w-11 grid place-items-center rounded-full font-semibold ${n === page ? "bg-ink text-white" : "bg-card border border-line"}`}>
              {n}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
