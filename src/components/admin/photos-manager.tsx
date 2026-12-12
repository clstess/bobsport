"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { cleanPhotosBatch, setDisplayScale, setDisplayScaleMany } from "@/app/actions/admin";
import { SCALE_MAX, SCALE_MIN, SCALE_STEP, clampScale } from "@/lib/display-scale";
import { ScaleControl } from "./scale-control";

type P = { id: string; name: string; images: string[]; displayScale: number; categoryId: string };

const hasBg = (src: string) => src.includes("e_background_removal");
/** Photo qu'il reste à détourer : photo en ligne (JPG, PNG, WebP) dont le fond n'a pas encore été retiré par IA. */
const needsClean = (src: string) => /^https?:\/\//.test(src) && !/\.svg($|\?)/i.test(src) && !hasBg(src);

export function PhotosManager({ products, categories, cloudinary }: { products: P[]; categories: { id: string; name: string }[]; cloudinary: boolean }) {
  const router = useRouter();
  const [scales, setScales] = useState<Record<string, number>>(() => Object.fromEntries(products.map((p) => [p.id, p.displayScale])));
  const [saved, setSaved] = useState<Record<string, "saving" | "ok" | "error">>({});
  const [cat, setCat] = useState<string>("all");
  const [bulk, setBulk] = useState(100);
  const [pendingBulk, startBulk] = useTransition();

  const shown = useMemo(() => (cat === "all" ? products : products.filter((p) => p.categoryId === cat)), [products, cat]);
  const toClean = products.filter((p) => p.images.some(needsClean));
  const photoCount = products.reduce((n, p) => n + p.images.filter(needsClean).length, 0);

  async function save(id: string, v: number) {
    setSaved((s) => ({ ...s, [id]: "saving" }));
    try {
      await setDisplayScale(id, v);
      setSaved((s) => ({ ...s, [id]: "ok" }));
    } catch {
      setSaved((s) => ({ ...s, [id]: "error" }));
    }
  }

  function applyBulk() {
    const ids = shown.map((p) => p.id);
    startBulk(async () => {
      await setDisplayScaleMany(ids, bulk);
      setScales((s) => ({ ...s, ...Object.fromEntries(ids.map((id) => [id, clampScale(bulk)])) }));
    });
  }

  // Détourage par lots
  const [run, setRun] = useState<{ running: boolean; done: number; total: number; cleaned: number; failed: { name: string; error: string }[]; error?: string; finished?: boolean } | null>(null);
  async function cleanAll(onlyIds?: string[]) {
    const total = onlyIds?.length ?? toClean.length;
    let state = { running: true, done: 0, total, cleaned: 0, failed: [] as { name: string; error: string }[] };
    setRun(state);
    let cursor: string | null = null;
    do {
      const r = await cleanPhotosBatch(cursor, onlyIds ?? toClean.map((p) => p.id));
      if (r.error) { setRun({ ...state, running: false, error: r.error }); return; }
      state = { ...state, done: state.done + r.processed, cleaned: state.cleaned + r.cleaned, failed: [...state.failed, ...r.failed] };
      setRun(state);
      cursor = r.next;
    } while (cursor);
    setRun({ ...state, running: false, finished: true });
    router.refresh();
  }

  return (
    <>
      {/* Détourage */}
      <section className="rounded-2xl bg-white border border-line p-6 space-y-4" aria-labelledby="detourage">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 id="detourage" className="text-xl font-bold">Retirer le fond de tous les articles</h2>
            <p className="text-sm text-muted mt-1">
              L&apos;IA de Cloudinary détoure chaque photo, même sur un fond chargé (boutique, extérieur), puis prépare ses versions HD.
              Les photos collées par adresse sont d&apos;abord importées dans Cloudinary. Les visuels SVG du site sont déjà sans fond.
            </p>
          </div>
          <button type="button" className="btn btn-dark" disabled={!cloudinary || run?.running || photoCount === 0} onClick={() => cleanAll()}>
            {run?.running ? "Détourage en cours…" : photoCount ? `Retirer le fond de ${photoCount} photo${photoCount > 1 ? "s" : ""}` : "Toutes les photos sont détourées"}
          </button>
        </div>
        {!cloudinary && (
          <p className="rounded-lg bg-sun/30 p-3 text-sm">
            Cloudinary n&apos;est pas configuré : remplissez CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET dans le fichier .env.
            En attendant, le site retire déjà les fonds unis (blanc, gris) directement dans le navigateur.
          </p>
        )}
        {run && (
          <div className="space-y-2" aria-live="polite">
            <div className="h-2 rounded-full bg-concrete overflow-hidden">
              <div className="h-full bg-ink transition-[width]" style={{ width: `${run.total ? (run.done / run.total) * 100 : 100}%` }} />
            </div>
            <p className="text-sm">
              {run.error ? <span className="text-danger">{run.error}</span>
                : run.finished ? `Terminé : ${run.cleaned} photo${run.cleaned > 1 ? "s" : ""} détourée${run.cleaned > 1 ? "s" : ""} sur ${run.done} article${run.done > 1 ? "s" : ""}.`
                : `${run.done} / ${run.total} articles traités…`}
            </p>
            {run.failed.length > 0 && (
              <details className="text-sm">
                <summary className="cursor-pointer text-danger">{run.failed.length} photo{run.failed.length > 1 ? "s" : ""} non détourée{run.failed.length > 1 ? "s" : ""}</summary>
                <ul className="mt-2 list-disc pl-5 text-muted">{run.failed.map((f, i) => <li key={i}>{f.name} : {f.error}</li>)}</ul>
              </details>
            )}
          </div>
        )}
      </section>

      {/* Tailles */}
      <section className="space-y-5" aria-labelledby="tailles">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="tailles" className="text-xl font-bold">Taille d&apos;affichage</h2>
            <p className="text-sm text-muted mt-1">Chaque réglage est enregistré dès que vous relâchez le curseur. 100 % = taille normale.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white border border-line p-2">
            <label htmlFor="bulk" className="text-sm font-semibold px-1">{cat === "all" ? "Tous les articles" : "Toute la catégorie"} à</label>
            <input id="bulk" type="number" min={SCALE_MIN} max={SCALE_MAX} step={SCALE_STEP} value={bulk}
              onChange={(e) => setBulk(Number(e.target.value))} className="field h-9! w-20!" />
            <span className="text-sm">%</span>
            <button type="button" className="btn btn-ghost h-9!" disabled={pendingBulk} onClick={applyBulk}>{pendingBulk ? "…" : "Appliquer"}</button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
          {[{ id: "all", name: "Tout" }, ...categories].map((c) => (
            <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold border ${cat === c.id ? "bg-ink text-white border-ink" : "bg-white border-line"}`}>
              {c.name}
            </button>
          ))}
        </div>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {shown.map((p) => (
            <li key={p.id} className="rounded-2xl bg-white border border-line p-4 space-y-3">
              <ScaleControl compact image={p.images[0]} name={p.name} value={scales[p.id] ?? 100}
                onChange={(v) => setScales((s) => ({ ...s, [p.id]: v }))} onCommit={(v) => save(p.id, v)} />
              <div className="flex items-start justify-between gap-2">
                <Link href={`/admin/produits/${p.id}`} className="font-semibold leading-snug hover:underline line-clamp-2">{p.name}</Link>
                <span className="text-xs text-muted whitespace-nowrap" aria-live="polite">
                  {saved[p.id] === "saving" ? "Enregistrement…" : saved[p.id] === "ok" ? "Enregistré" : saved[p.id] === "error" ? <span className="text-danger">Erreur</span> : ""}
                </span>
              </div>
              <p className="text-xs">
                {p.images.some(needsClean) ? (
                  <button type="button" className="underline underline-offset-2 disabled:opacity-50" disabled={!cloudinary || run?.running} onClick={() => cleanAll([p.id])}>
                    Retirer le fond de cet article
                  </button>
                ) : p.images.some(hasBg) ? <span className="text-ok">Fond retiré par IA</span> : <span className="text-muted">Visuel sans fond</span>}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
