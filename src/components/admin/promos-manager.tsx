"use client";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState, useTransition } from "react";
import { deletePromo, reorderPromos, savePromo, saveSiteSettings } from "@/app/actions/admin";
import { AnnouncementBar } from "@/components/announcement-bar";
import { PromoBand } from "@/components/promo-band";
import { Ticker } from "@/components/ticker";
import { PLACEMENTS, type Placement, type PromoData, type SiteSettings } from "@/lib/site-settings";
import type { LookData } from "@/lib/lookbook-data";
import { LookbookEditor } from "./lookbook-editor";
import { uploadImage } from "@/lib/upload-client";

type Tab = Placement | "reglages";
type Draft = PromoData & { key: string; dirty?: boolean; error?: string; saving?: boolean };

const SWATCHES = [
  ["#000000", "Noir"], ["#1f3bff", "Bleu BOBSPORT"], ["#ffc400", "Jaune"], ["#e7e9ee", "Gris clair"],
  ["#c8102e", "Rouge"], ["#137a3f", "Vert"], ["#ffffff", "Blanc"],
] as const;

/** Texte blanc conseillé sur un fond foncé. */
const isDarkBg = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.55;
};

const today = () => new Date().toISOString().slice(0, 10);
function status(p: PromoData) {
  if (!p.id) return { label: "Pas encore enregistrée", tone: "bg-sun/40" };
  if (!p.active) return { label: "Masquée", tone: "bg-concrete text-muted" };
  if (p.startsAt && p.startsAt > today()) return { label: `Dès le ${p.startsAt.split("-").reverse().join("/")}`, tone: "bg-sun/40" };
  if (p.endsAt && p.endsAt < today()) return { label: "Terminée", tone: "bg-concrete text-muted" };
  return { label: "En ligne", tone: "bg-ok/15 text-ok" };
}

let seq = 0;
const blank = (placement: Placement): Draft => ({
  key: `new-${++seq}`, dirty: true, placement, kicker: "", title: "", text: "", ctaLabel: placement === "annonce" ? "" : "J'en profite",
  href: "/boutique", image: "", bg: placement === "annonce" ? "#1f3bff" : "#000000", dark: true, active: true, startsAt: "", endsAt: "",
});

export function PromosManager({ promos, settings, photos, cloudinary, lookbook, categories }: {
  promos: PromoData[]; settings: SiteSettings; photos: { name: string; image: string }[]; cloudinary: boolean;
  lookbook: { looks: LookData[]; custom: boolean }; categories: { name: string; slug: string }[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("hero"); // le lookbook d'accueil s'ouvre en premier
  const [items, setItems] = useState<Draft[]>(() => promos.map((p) => ({ ...p, key: p.id! })));
  const [open, setOpen] = useState<string | null>(null);
  const [, start] = useTransition();

  const list = items.filter((p) => p.placement === tab);
  const visible = list.filter((p) => p.active && p.title.trim());

  const update = (key: string, patch: Partial<Draft>) =>
    setItems((all) => all.map((p) => (p.key === key ? { ...p, ...patch, dirty: true, error: undefined } : p)));

  function add() {
    if (tab === "reglages") return;
    const d = blank(tab);
    setItems((all) => [...all, d]);
    setOpen(d.key);
  }

  async function save(p: Draft) {
    setItems((all) => all.map((x) => (x.key === p.key ? { ...x, saving: true } : x)));
    const { key, dirty, error, saving, ...data } = p;
    void key; void dirty; void error; void saving;
    const r = await savePromo(data);
    setItems((all) => all.map((x) => (x.key === p.key ? { ...x, saving: false, error: r.error, dirty: !!r.error, id: r.id ?? x.id } : x)));
    if (!r.error) start(() => router.refresh());
  }

  async function remove(p: Draft) {
    if (!confirm(`Supprimer « ${p.title || "cette pub"} » ?`)) return;
    if (p.id) await deletePromo(p.id);
    setItems((all) => all.filter((x) => x.key !== p.key));
    start(() => router.refresh());
  }

  function move(p: Draft, dir: -1 | 1) {
    const idx = list.findIndex((x) => x.key === p.key);
    const j = idx + dir;
    if (j < 0 || j >= list.length) return;
    const order = [...list];
    [order[idx], order[j]] = [order[j], order[idx]];
    setItems((all) => [...all.filter((x) => x.placement !== tab), ...order]);
    const ids = order.map((x) => x.id).filter((x): x is string => !!x);
    if (ids.length) reorderPromos(ids).then(() => start(() => router.refresh()));
  }

  const tabs: [Tab, string, number?][] = [
    ...(Object.keys(PLACEMENTS) as Placement[]).map((k) => [k, PLACEMENTS[k].label, k === "hero" ? lookbook.looks.length : items.filter((p) => p.placement === k).length] as [Tab, string, number]),
    ["reglages", "Bandes défilantes & intro"],
  ];

  return (
    <div className="space-y-6">
      <div role="tablist" aria-label="Emplacements" className="flex flex-wrap gap-2">
        {tabs.map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setOpen(null); }}
            className={`rounded-full border px-4 py-2 text-sm font-semibold ${tab === k ? "bg-ink text-white border-ink" : "bg-white border-line hover:border-ink"}`}>
            {label}{typeof n === "number" ? ` (${n})` : ""}
          </button>
        ))}
      </div>

      {tab === "reglages" ? (
        <SettingsPanel initial={settings} onSaved={() => start(() => router.refresh())} />
      ) : tab === "hero" ? (
        <LookbookEditor initial={lookbook.looks} custom={lookbook.custom} photos={photos} cloudinary={cloudinary} categories={categories} />
      ) : (
        <>
          <p className="text-muted">{PLACEMENTS[tab].hint}</p>

          {/* Aperçu en direct */}
          <section aria-label="Aperçu" className="rounded-2xl border border-dashed border-line bg-paper p-3 md:p-5">
            <p className="mb-3 text-xs font-semibold text-muted">Aperçu (pubs actives, dans l&apos;ordre)</p>
            {visible.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                Rien n&apos;est affiché à cet emplacement pour l&apos;instant.
              </p>
            ) : tab === "annonce" ? (
              <div className="overflow-hidden rounded-lg"><AnnouncementBar preview items={visible.map((p) => ({ id: p.key, title: p.title, href: p.href, ctaLabel: p.ctaLabel, bg: p.bg, dark: p.dark }))} /></div>
            ) : (
              <div className={`grid gap-4 ${visible.length > 1 ? "lg:grid-cols-2" : ""}`}>{visible.map((p) => <PromoBand key={p.key} preview promo={p} />)}</div>
            )}
          </section>

          <ul className="space-y-3">
            {list.map((p, idx) => {
              const st = status(p);
              const isOpen = open === p.key;
              return (
                <li key={p.key} className="rounded-2xl border border-line bg-white">
                  <div className="flex flex-wrap items-center gap-3 p-4">
                    <span className="h-9 w-9 shrink-0 rounded-lg border border-black/10" style={{ background: p.bg }} aria-hidden />
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(isOpen ? null : p.key)} aria-expanded={isOpen}>
                      <span className="block truncate font-semibold">{p.title || "Sans titre"}</span>
                      <span className="text-xs text-muted">{isOpen ? "Replier" : "Modifier"}{p.dirty ? " · modifications non enregistrées" : ""}</span>
                    </button>
                    <span className={`rounded px-2 py-1 text-xs font-semibold ${st.tone}`}>{st.label}</span>
                    <div className="flex gap-1">
                      <button type="button" className="grid h-8 w-8 place-items-center rounded-full border border-line disabled:opacity-30" disabled={idx === 0} onClick={() => move(p, -1)} aria-label="Monter">↑</button>
                      <button type="button" className="grid h-8 w-8 place-items-center rounded-full border border-line disabled:opacity-30" disabled={idx === list.length - 1} onClick={() => move(p, 1)} aria-label="Descendre">↓</button>
                    </div>
                  </div>
                  {isOpen && (
                    <PromoEditor p={p} photos={photos} cloudinary={cloudinary}
                      onChange={(patch) => update(p.key, patch)} onSave={() => save(p)} onDelete={() => remove(p)} />
                  )}
                </li>
              );
            })}
          </ul>

          <button type="button" className="btn btn-dark" onClick={add}>
            + Ajouter {tab === "annonce" ? "une annonce" : "un encart"}
          </button>
        </>
      )}
    </div>
  );
}


function PromoEditor({ p, photos, cloudinary, onChange, onSave, onDelete }: {
  p: Draft; photos: { name: string; image: string }[]; cloudinary: boolean;
  onChange: (patch: Partial<Draft>) => void; onSave: () => void; onDelete: () => void;
}) {
  const id = useId();
  const [uploading, setUploading] = useState(false);
  const [upErr, setUpErr] = useState<string | null>(null);
  const line = p.placement === "annonce";

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true); setUpErr(null);
    try { onChange({ image: await uploadImage(file, { keepBackground: true }) }); }
    catch (e) { setUpErr(e instanceof Error ? e.message : "Envoi impossible"); }
    finally { setUploading(false); }
  }


  const field = (name: keyof Draft, label: string, opts: { placeholder?: string; hint?: string; area?: boolean; max?: number } = {}) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="label">{label}</label>
      {opts.area ? (
        <textarea id={`${id}-${name}`} rows={2} maxLength={opts.max} className="field h-auto! py-2" value={String(p[name] ?? "")} placeholder={opts.placeholder}
          onChange={(e) => onChange({ [name]: e.target.value } as Partial<Draft>)} />
      ) : (
        <input id={`${id}-${name}`} className="field" maxLength={opts.max} value={String(p[name] ?? "")} placeholder={opts.placeholder}
          onChange={(e) => onChange({ [name]: e.target.value } as Partial<Draft>)} />
      )}
      {opts.hint && <p className="mt-1 text-xs text-muted">{opts.hint}</p>}
    </div>
  );

  return (
    <div className="border-t border-line p-4 md:p-6 space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        {!line && field("kicker", "Petit texte au-dessus", { placeholder: "Ex. Jusqu'à −30 %", max: 80 })}
        {field("title", line ? "Texte de l'annonce" : "Titre", { placeholder: line ? "Ex. Nouvelle collection en boutique" : "Ex. Les soldes BOBSPORT", max: 140 })}
        {!line && <div className="md:col-span-2">{field("text", "Texte", { area: true, max: 400, placeholder: "Une ou deux phrases." })}</div>}
        {field("ctaLabel", line ? "Texte du lien" : "Texte du bouton", { placeholder: line ? "En savoir plus" : "J'en profite", max: 40 })}
        {field("href", "Lien", { placeholder: "/boutique?promo=1", hint: "Une page du site (commence par /) ou une adresse https://", max: 300 })}
      </div>

      {!line && (
        <div className="space-y-2">
          <p className="label">Visuel</p>
          <div className="flex flex-wrap items-center gap-3">
            {p.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.image} alt="" className="h-20 w-28 rounded-lg border border-line object-cover bg-concrete" />
            )}
            <label className="btn btn-dark h-10! cursor-pointer">
              {uploading ? "Envoi…" : "Choisir sur mon ordinateur"}
              <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            <select className="field h-10! w-auto!" value="" onChange={(e) => e.target.value && onChange({ image: e.target.value })} aria-label="Utiliser la photo d'un produit">
              <option value="">Photo d&apos;un produit…</option>
              {photos.map((ph) => <option key={ph.name} value={ph.image}>{ph.name}</option>)}
            </select>
            {p.image && <button type="button" className="text-sm underline" onClick={() => onChange({ image: "" })}>Retirer le visuel</button>}
          </div>
          <input className="field" value={p.image} placeholder="ou collez l'adresse d'une image (https://…)" aria-label="Adresse de l'image" onChange={(e) => onChange({ image: e.target.value })} />
          {upErr && <p className="text-sm text-danger">{upErr}</p>}
        </div>
      )}

      <div className="space-y-2">
        <p className="label">Couleur de fond</p>
        <div className="flex flex-wrap items-center gap-2">
          {SWATCHES.map(([hex, name]) => (
            <button key={hex} type="button" title={name} aria-label={name} aria-pressed={p.bg.toLowerCase() === hex}
              onClick={() => onChange({ bg: hex, dark: isDarkBg(hex) })}
              className={`h-9 w-9 rounded-full border ${p.bg.toLowerCase() === hex ? "ring-2 ring-offset-2 ring-ink" : "border-black/15"}`} style={{ background: hex }} />
          ))}
          <label className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm">
            Autre
            <input type="color" value={p.bg} onChange={(e) => onChange({ bg: e.target.value, dark: isDarkBg(e.target.value) })} className="h-6 w-8 cursor-pointer" />
          </label>
          <label className="ml-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={p.dark} onChange={(e) => onChange({ dark: e.target.checked })} className="h-4 w-4" /> Texte blanc
          </label>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 items-end">
        <div>
          <label htmlFor={`${id}-from`} className="label">Afficher à partir du</label>
          <input id={`${id}-from`} type="date" className="field" value={p.startsAt} onChange={(e) => onChange({ startsAt: e.target.value })} />
        </div>
        <div>
          <label htmlFor={`${id}-to`} className="label">Jusqu&apos;au (inclus)</label>
          <input id={`${id}-to`} type="date" className="field" value={p.endsAt} onChange={(e) => onChange({ endsAt: e.target.value })} />
        </div>
        <label className="flex items-center gap-3 pb-3"><input type="checkbox" checked={p.active} onChange={(e) => onChange({ active: e.target.checked })} className="h-5 w-5" /> Afficher sur le site</label>
      </div>
      <p className="text-xs text-muted -mt-3">Laissez les dates vides pour afficher la pub sans limite.</p>

      {p.error && <p role="alert" className="rounded-lg border-2 border-danger p-3 text-sm font-semibold text-danger">{p.error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={p.saving || !p.dirty} onClick={onSave}>
          {p.saving ? "Enregistrement…" : p.dirty ? "Enregistrer" : "Enregistré"}
        </button>
        <button type="button" className="text-sm font-semibold text-danger underline underline-offset-2" onClick={onDelete}>Supprimer</button>
      </div>
    </div>
  );
}

function SettingsPanel({ initial, onSaved }: { initial: SiteSettings; onSaved: () => void }) {
  const id = useId();
  const [s, setS] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "dirty">("idle");
  const set = (patch: Partial<SiteSettings>) => { setS((x) => ({ ...x, ...patch })); setState("dirty"); };
  const lines = (v: string) => v.split("\n");
  const clean = useMemo(() => ({ ...s, tickerAccueil: s.tickerAccueil.map((t) => t.trim()).filter(Boolean), tickerConfiance: s.tickerConfiance.map((t) => t.trim()).filter(Boolean) }), [s]);

  async function save() {
    setState("saving");
    await saveSiteSettings(clean);
    setState("saved");
    onSaved();
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-white p-6 space-y-3">
        <h2 className="font-bold">Grande bande défilante de l&apos;accueil</h2>
        <label htmlFor={`${id}-ta`} className="text-sm text-muted">Un message par ligne. Laissez vide pour afficher les rayons et « C&apos;est la qualité ».</label>
        <textarea id={`${id}-ta`} rows={4} className="field h-auto! py-2" value={s.tickerAccueil.join("\n")} onChange={(e) => set({ tickerAccueil: lines(e.target.value) })} />
        {clean.tickerAccueil.length > 0 && <div className="overflow-hidden rounded-xl"><Ticker big light items={clean.tickerAccueil} /></div>}
      </section>

      <section className="rounded-2xl border border-line bg-white p-6 space-y-3">
        <h2 className="font-bold">Bande des engagements</h2>
        <label htmlFor={`${id}-tc`} className="text-sm text-muted">En bas de l&apos;accueil, de la boutique et de la collection. Un message par ligne.</label>
        <textarea id={`${id}-tc`} rows={5} className="field h-auto! py-2" value={s.tickerConfiance.join("\n")} onChange={(e) => set({ tickerConfiance: lines(e.target.value) })} />
        {clean.tickerConfiance.length > 0 && <div className="overflow-hidden rounded-xl"><Ticker items={clean.tickerConfiance} /></div>}
      </section>

      <section className="rounded-2xl border border-line bg-white p-6 space-y-3">
        <h2 className="font-bold">Écran d&apos;entrée BOBSPORT</h2>
        <label className="flex items-center gap-3"><input type="checkbox" checked={s.introActive} onChange={(e) => set({ introActive: e.target.checked })} className="h-5 w-5" /> Afficher l&apos;animation BOBSPORT avant le site (une fois par visite)</label>
        <div className="max-w-sm">
          <label htmlFor={`${id}-ib`} className="label">Texte du bouton</label>
          <input id={`${id}-ib`} className="field" maxLength={40} value={s.introBouton} onChange={(e) => set({ introBouton: e.target.value })} />
        </div>
      </section>

      <button type="button" className="btn btn-primary" disabled={state === "saving" || state === "idle" || state === "saved"} onClick={save}>
        {state === "saving" ? "Enregistrement…" : state === "saved" ? "Enregistré" : "Enregistrer les réglages"}
      </button>
    </div>
  );
}
