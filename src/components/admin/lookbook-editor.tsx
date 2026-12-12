"use client";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { resetLookbook, saveLookbook } from "@/app/actions/admin";
import { LookbookHero } from "@/components/lookbook-hero";
import { MAX_LOOKS, MAX_SPOTS, type LookData, type LookSpotData } from "@/lib/lookbook-data";
import { uploadImage } from "@/lib/upload-client";

type Draft = LookData & { key: string };
let seq = 0;
const withKeys = (looks: LookData[]): Draft[] => looks.map((l) => ({ ...l, key: `l${++seq}` }));
const searchLink = (label: string) => `/boutique?q=${encodeURIComponent(label.trim().toLowerCase())}#produits`;

/** Taille réelle d'une photo (nécessaire pour placer les points et le cadrage). */
function measure(src: string) {
  return new Promise<{ w: number; h: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => reject(new Error("Image illisible"));
    img.src = src;
  });
}

export function LookbookEditor({ initial, custom, photos, cloudinary, categories }: {
  initial: LookData[]; custom: boolean; photos: { name: string; image: string }[]; cloudinary: boolean;
  categories: { name: string; slug: string }[];
}) {
  const router = useRouter();
  const [looks, setLooks] = useState<Draft[]>(() => withKeys(initial));
  const [open, setOpen] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<{ saving?: boolean; error?: string; ok?: string }>({});

  const set = (next: Draft[]) => { setLooks(next); setDirty(true); setState({}); };
  const patch = (key: string, p: Partial<Draft>) => set(looks.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const move = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= looks.length) return; const n = [...looks]; [n[i], n[j]] = [n[j], n[i]]; set(n); };

  async function save() {
    const bad = looks.findIndex((l) => !l.src || !l.title.trim() || !l.w);
    if (bad >= 0) { setOpen(looks[bad].key); setState({ error: `Look ${bad + 1} : ajoutez une photo et un titre.` }); return; }
    const noName = looks.findIndex((l) => l.spots.some((s) => !s.label.trim()));
    if (noName >= 0) { setOpen(looks[noName].key); setState({ error: `Look ${noName + 1} : donnez un nom à chaque pièce cliquable (ou retirez-la).` }); return; }
    setState({ saving: true });
    const r = await saveLookbook(looks.map(({ key, ...l }) => { void key; return l; }));
    if (r.error) { setState({ error: r.error }); return; }
    setDirty(false);
    setState({ ok: `Lookbook enregistré : ${r.count} look${(r.count ?? 0) > 1 ? "s" : ""} en ligne.` });
    router.refresh();
  }
  async function reset() {
    if (!confirm("Remettre les looks fournis avec le site ? Vos looks enregistrés seront effacés.")) return;
    await resetLookbook();
    router.refresh();
    location.reload();
  }

  const ready = looks.filter((l) => l.src && l.title.trim() && l.w);

  return (
    <div className="space-y-6">
      <p className="text-muted">
        Le grand lookbook en haut de l&apos;accueil. Chaque look : une photo, un titre en grand, une phrase, et des points cliquables sur les pièces portées.
        {!custom && " Vous voyez les looks fournis avec le site : modifiez-les puis enregistrez."}
      </p>

      <section aria-label="Aperçu" className="rounded-2xl border border-dashed border-line bg-paper py-2">
        <p className="px-4 pt-2 text-xs font-semibold text-muted">Aperçu en direct (rien ne change sur le site avant « Enregistrer »)</p>
        {ready.length ? <div className="-mx-4 [&_section]:pt-3"><LookbookHero key={ready.map((l) => l.key + l.src).join()} looks={ready} /></div>
          : <p className="py-16 text-center text-sm text-muted">Ajoutez un look avec une photo et un titre pour voir l&apos;aperçu.</p>}
      </section>

      <ul className="space-y-3">
        {looks.map((l, i) => {
          const isOpen = open === l.key;
          return (
            <li key={l.key} className="rounded-2xl border border-line bg-white">
              <div className="flex flex-wrap items-center gap-3 p-4">
                <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md bg-concrete">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {l.src && <img src={l.src} alt="" className="h-full w-full object-cover" />}
                </span>
                <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : l.key)}>
                  <span className="block truncate font-semibold">Look {String(i + 1).padStart(2, "0")} · {l.title || "Sans titre"}</span>
                  <span className="text-xs text-muted">{l.spots.length} pièce{l.spots.length > 1 ? "s" : ""} cliquable{l.spots.length > 1 ? "s" : ""} · {isOpen ? "Replier" : "Modifier"}</span>
                </button>
                <div className="flex gap-1">
                  <button type="button" aria-label="Monter" disabled={i === 0} onClick={() => move(i, -1)} className="grid h-8 w-8 place-items-center rounded-full border border-line disabled:opacity-30">↑</button>
                  <button type="button" aria-label="Descendre" disabled={i === looks.length - 1} onClick={() => move(i, 1)} className="grid h-8 w-8 place-items-center rounded-full border border-line disabled:opacity-30">↓</button>
                </div>
                <button type="button" className="text-sm font-semibold text-danger underline underline-offset-2"
                  onClick={() => { if (confirm(`Retirer « ${l.title || "ce look"} » ?`)) set(looks.filter((x) => x.key !== l.key)); }}>Retirer</button>
              </div>
              {isOpen && <LookForm look={l} photos={photos} cloudinary={cloudinary} categories={categories} onChange={(p) => patch(l.key, p)} />}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-dark" disabled={looks.length >= MAX_LOOKS}
          onClick={() => { const d = withKeys([{ src: "", w: 0, h: 0, title: "", caption: "", alt: "", href: "/boutique", focus: [0.5, 0.35], spots: [] }])[0]; set([...looks, d]); setOpen(d.key); }}>
          + Ajouter un look
        </button>
        <button type="button" className="btn btn-primary" disabled={!dirty || state.saving || !looks.length} onClick={save}>
          {state.saving ? "Enregistrement…" : dirty ? "Enregistrer le lookbook" : "Enregistré"}
        </button>
        {custom && <button type="button" className="text-sm underline underline-offset-2" onClick={reset}>Revenir aux looks d&apos;origine</button>}
      </div>
      {state.error && <p role="alert" className="rounded-lg border-2 border-danger p-3 text-sm font-semibold text-danger">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm font-semibold text-ok">{state.ok}</p>}
    </div>
  );
}

function LookForm({ look, photos, cloudinary, categories, onChange }: {
  look: Draft; photos: { name: string; image: string }[]; cloudinary: boolean; categories: { name: string; slug: string }[];
  onChange: (p: Partial<Draft>) => void;
}) {
  const id = useId();
  const [mode, setMode] = useState<"spot" | "focus">("spot");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  async function choosePhoto(src: string) {
    setErr(null);
    try { const { w, h } = await measure(src); onChange({ src, w, h }); }
    catch { setErr("Impossible de lire cette image. Vérifiez l'adresse."); }
  }
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true); setErr(null);
    try { await choosePhoto(await uploadImage(file, { keepBackground: true })); }
    catch (e) { setErr(e instanceof Error ? e.message : "Envoi impossible"); }
    finally { setBusy(false); }
  }


  const point = (e: React.PointerEvent) => {
    const r = imgRef.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  function onImageClick(e: React.PointerEvent) {
    if (drag !== null) return;
    const p = point(e);
    if (mode === "focus") { onChange({ focus: [p.x, p.y] }); return; }
    if (look.spots.length >= MAX_SPOTS) { setErr(`${MAX_SPOTS} pièces au maximum par look.`); return; }
    onChange({ spots: [...look.spots, { ...p, label: "", href: "" }] });
  }
  const setSpot = (i: number, p: Partial<LookSpotData>) => onChange({ spots: look.spots.map((s, k) => (k === i ? { ...s, ...p } : s)) });

  return (
    <div className="grid gap-8 border-t border-line p-4 md:p-6 lg:grid-cols-[minmax(0,340px)_1fr]">
      {/* Photo : clic pour placer les points ou le cadrage */}
      <div className="space-y-3">
        {look.src ? (
          <>
            <div role="group" aria-label="Que fait un clic sur la photo ?" className="inline-flex rounded-full border border-line p-1 text-sm">
              {([["spot", "Placer une pièce"], ["focus", "Régler le cadrage"]] as const).map(([m, label]) => (
                <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
                  className={`rounded-full px-3 py-1.5 font-semibold ${mode === m ? "bg-ink text-white" : ""}`}>{label}</button>
              ))}
            </div>
            <div className="relative select-none touch-none overflow-hidden rounded-xl border border-line"
              onPointerMove={(e) => { if (drag !== null) setSpot(drag, point(e)); }}
              onPointerUp={() => setTimeout(() => setDrag(null), 0)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={imgRef} src={look.src} alt="" draggable={false} onPointerUp={onImageClick}
                className={`block w-full ${mode === "spot" ? "cursor-copy" : "cursor-crosshair"}`} />
              {look.spots.map((s, k) => (
                <button key={k} type="button" aria-label={`Déplacer la pièce ${k + 1}`}
                  onPointerDown={(e) => { e.stopPropagation(); (e.target as HTMLElement).setPointerCapture(e.pointerId); setDrag(k); }}
                  className="absolute -ml-3.5 -mt-3.5 grid h-7 w-7 cursor-grab place-items-center rounded-full bg-white text-xs font-black text-ink shadow-[0_2px_8px_rgba(0,0,0,.4)] ring-2 ring-ink active:cursor-grabbing"
                  style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}>{k + 1}</button>
              ))}
              <span aria-hidden className="pointer-events-none absolute -ml-4 -mt-4 h-8 w-8 rounded-full border-2 border-dashed border-sun shadow-[0_0_0_2px_rgba(0,0,0,.5)]"
                style={{ left: `${look.focus[0] * 100}%`, top: `${look.focus[1] * 100}%` }} />
            </div>
            <p className="text-xs text-muted">
              {mode === "spot"
                ? "Cliquez sur une pièce portée pour y poser un point, glissez un point pour le déplacer."
                : "Cliquez sur la partie à garder visible quand la photo est recadrée (cercle jaune), souvent le visage ou le torse."}
            </p>
          </>
        ) : (
          <div className="grid aspect-[4/5] place-items-center rounded-xl border-2 border-dashed border-line text-center text-sm text-muted p-6">
            Choisissez une photo à droite.<br />Format portrait conseillé, 1000 px de large au moins.
          </div>
        )}
      </div>

      <div className="space-y-5">
        <div className="space-y-2">
          <p className="label">Photo</p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="btn btn-dark h-10! cursor-pointer">
              {busy ? "Envoi…" : look.src ? "Changer la photo" : "Choisir sur mon ordinateur"}
              <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            <select className="field h-10! w-auto!" value="" aria-label="Utiliser une photo de produit" onChange={(e) => e.target.value && choosePhoto(e.target.value)}>
              <option value="">Photo d&apos;un produit…</option>
              {photos.map((p) => <option key={p.image} value={p.image}>{p.name}</option>)}
            </select>
          </div>
          <input className="field" placeholder="ou collez l'adresse d'une image (https://…)" aria-label="Adresse de la photo"
            defaultValue={look.src.startsWith("http") ? look.src : ""}
            onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== look.src) choosePhoto(v); }} />
          {err && <p className="text-sm text-danger">{err}</p>}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor={`${id}-t`} className="label">Titre (en très grand)</label>
            <input id={`${id}-t`} className="field" maxLength={40} value={look.title} placeholder="Ex. Racing rouge" onChange={(e) => onChange({ title: e.target.value })} />
            <p className="mt-1 text-xs text-muted">2 ou 3 mots : il s&apos;affiche sur 2 lignes au plus.</p>
          </div>
          <div>
            <label htmlFor={`${id}-h`} className="label">Lien du bouton « Voir le look »</label>
            <select id={`${id}-h`} className="field" value={look.href} onChange={(e) => onChange({ href: e.target.value })}>
              <option value="/boutique">Toute la boutique</option>
              {categories.map((c) => <option key={c.slug} value={`/boutique/${c.slug}`}>Rayon {c.name}</option>)}
              <option value="/boutique?tri=nouveautes#produits">Nouveautés</option>
              <option value="/boutique?promo=1#produits">Promotions</option>
              {!["/boutique", "/boutique?tri=nouveautes#produits", "/boutique?promo=1#produits", ...categories.map((c) => `/boutique/${c.slug}`)].includes(look.href) && <option value={look.href}>{look.href}</option>}
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor={`${id}-c`} className="label">Phrase sous le titre</label>
            <input id={`${id}-c`} className="field" maxLength={200} value={look.caption} placeholder="Veste racing rouge, pantalon noir et sneakers rouges." onChange={(e) => onChange({ caption: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor={`${id}-a`} className="label">Description de la photo (pour les personnes aveugles et Google)</label>
            <input id={`${id}-a`} className="field" maxLength={200} value={look.alt} placeholder="Deux clients BOBSPORT devant le miroir de la boutique…" onChange={(e) => onChange({ alt: e.target.value })} />
          </div>
        </div>

        <div className="space-y-3">
          <p className="label">Pièces cliquables ({look.spots.length}/{MAX_SPOTS})</p>
          {!look.spots.length && <p className="text-sm text-muted">Aucune : cliquez sur la photo pour en poser une.</p>}
          {look.spots.map((s, k) => (
            <div key={k} className="grid items-end gap-2 rounded-xl bg-paper p-3 sm:grid-cols-[28px_1fr_1fr_auto]">
              <span className="grid h-7 w-7 place-items-center self-center rounded-full bg-ink text-xs font-black text-white">{k + 1}</span>
              <div>
                <label htmlFor={`${id}-s${k}l`} className="text-xs text-muted">Nom de la pièce</label>
                <input id={`${id}-s${k}l`} className="field h-10!" maxLength={40} value={s.label} placeholder="Chemise camouflage"
                  onChange={(e) => {
                    const label = e.target.value;
                    // le lien suit le nom tant qu'il n'a pas été choisi à la main
                    const auto = !s.href || s.href === searchLink(s.label);
                    setSpot(k, { label, ...(auto ? { href: label.trim() ? searchLink(label) : "" } : {}) });
                  }} />
              </div>
              <div>
                <label htmlFor={`${id}-s${k}h`} className="text-xs text-muted">Mène vers</label>
                <select id={`${id}-s${k}h`} className="field h-10!" value={s.href || ""} onChange={(e) => setSpot(k, { href: e.target.value })}>
                  {s.label.trim() && <option value={searchLink(s.label)}>Recherche « {s.label.trim().toLowerCase()} »</option>}
                  {categories.map((c) => <option key={c.slug} value={`/boutique/${c.slug}`}>Rayon {c.name}</option>)}
                  <option value="/boutique">Toute la boutique</option>
                  {s.href && !s.href.startsWith("/boutique?q=") && !categories.some((c) => s.href === `/boutique/${c.slug}`) && s.href !== "/boutique" && <option value={s.href}>{s.href}</option>}
                </select>
              </div>
              <button type="button" className="h-10 px-2 text-sm font-semibold text-danger underline" onClick={() => onChange({ spots: look.spots.filter((_, j) => j !== k) })}>Retirer</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
