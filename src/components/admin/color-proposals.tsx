"use client";
import { useEffect, useId, useRef, useState } from "react";
import { nearestColorName } from "@/lib/colors";
import { precisionLabel, recolor } from "@/lib/recolor";
import { removeBackground } from "@/lib/remove-background";

type Props = {
  image?: string;
  colors: Record<string, string>;
  precision: number;
  onChange: (colors: Record<string, string>) => void;
  onPrecision: (p: number) => void;
  /** Appelé quand une couleur est ajoutée ou retirée, pour mettre à jour le tableau des variantes. */
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
};

/**
 * Couleurs proposées : chaque couleur repeint la photo de l'article sur la fiche produit.
 * Idéal pour un article d'une seule couleur sur fond transparent.
 */
export function ColorProposals({ image, colors, precision, onChange, onPrecision, onAdd, onRemove }: Props) {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{ hex: string; name: string } | null>(null);
  const entries = Object.entries(colors);

  function confirm() {
    if (!draft) return;
    let name = draft.name.trim() || nearestColorName(draft.hex);
    // Nom déjà pris : on numérote
    if (colors[name]) { let k = 2; while (colors[`${name} ${k}`]) k++; name = `${name} ${k}`; }
    onChange({ ...colors, [name]: draft.hex.toLowerCase() });
    onAdd(name);
    setDraft(null);
  }

  function remove(name: string) {
    const next = { ...colors };
    delete next[name];
    onChange(next);
    onRemove(name);
  }

  return (
    <fieldset className="rounded-2xl border border-line bg-white p-6 space-y-4">
      <legend className="px-2 font-bold">Couleurs proposées ({entries.length})</legend>
      <p className="text-sm text-muted">
        Sur la fiche, chaque couleur repeint la photo de l&apos;article. Idéal pour un article d&apos;une seule couleur sur fond transparent.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {entries.map(([name, hex]) => (
          <button key={name} type="button" onClick={() => remove(name)} title={`Retirer ${name}`} aria-label={`Retirer la couleur ${name}`}
            className="group grid place-items-center gap-1 rounded-xl border border-line p-2 hover:border-danger focus-visible:border-danger">
            <span className="relative block h-9 w-12 rounded border border-black/10" style={{ background: hex }}>
              <span className="absolute inset-0 hidden place-items-center rounded bg-black/45 text-white group-hover:grid group-focus-visible:grid" aria-hidden>✕</span>
            </span>
            <span className="max-w-16 truncate text-[11px] leading-none">{name}</span>
          </button>
        ))}
        <button type="button" className="h-11 rounded-full border border-line px-4 font-semibold hover:bg-concrete" onClick={() => picker.current?.click()}>
          + Ajouter
        </button>
        <input ref={picker} type="color" className="sr-only" tabIndex={-1} aria-hidden
          defaultValue="#1f3bff"
          onChange={(e) => setDraft({ hex: e.target.value, name: nearestColorName(e.target.value) })} />
      </div>

      {draft && (
        <div className="flex flex-wrap items-end gap-2 rounded-xl bg-concrete/60 p-3">
          <span className="h-10 w-12 rounded border border-black/10" style={{ background: draft.hex }} aria-hidden />
          <div className="flex-1 min-w-40">
            <label htmlFor={`${id}-name`} className="label">Nom affiché aux clients</label>
            <input id={`${id}-name`} className="field h-10!" value={draft.name} autoFocus
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirm(); } if (e.key === "Escape") setDraft(null); }} />
          </div>
          <button type="button" className="btn btn-ghost h-10!" onClick={() => picker.current?.click()}>Changer la teinte</button>
          <button type="button" className="btn btn-dark h-10!" onClick={confirm}>Ajouter la couleur</button>
          <button type="button" className="h-10 px-2 text-sm underline" onClick={() => setDraft(null)}>Annuler</button>
        </div>
      )}

      <div>
        <label htmlFor={`${id}-precision`} className="text-sm text-muted">Précision : {precisionLabel(precision)} ({precision})</label>
        <input id={`${id}-precision`} type="range" min={0} max={100} step={5} value={precision}
          onChange={(e) => onPrecision(Number(e.target.value))} className="mt-2 w-full accent-ink" />
      </div>
      <p className="text-sm text-muted">
        Clique une pastille pour la retirer. Monte la précision si des zones gardent l&apos;ancienne couleur, baisse-la si la semelle ou le logo changent aussi.
      </p>

      {entries.length > 0 && <Previews image={image} colors={entries} precision={precision} />}
    </fieldset>
  );
}

/** Aperçu de la photo repeinte dans chaque couleur, mis à jour en direct avec la précision. */
function Previews({ image, colors, precision }: { image?: string; colors: [string, string][]; precision: number }) {
  const [base, setBase] = useState<string | null>(null);
  const [out, setOut] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    setBase(null);
    if (image) removeBackground(image, 38, 900).then((s) => alive && setBase(s));
    return () => { alive = false; };
  }, [image]);
  useEffect(() => {
    if (!base) return;
    let alive = true;
    // Petite attente : on ne recalcule pas à chaque cran du curseur
    const t = setTimeout(() => {
      Promise.all(colors.map(([n, hex]) => recolor(base, hex, precision, 700).then((u) => [n, u] as const)))
        .then((list) => alive && setOut(Object.fromEntries(list)));
    }, 150);
    return () => { alive = false; clearTimeout(t); };
  }, [base, colors, precision]);

  if (!image) return <p className="text-sm text-muted">Ajoutez une photo pour voir l&apos;aperçu des couleurs.</p>;
  return (
    <div>
      <p className="text-sm font-semibold mb-2">Aperçu sur la fiche</p>
      <ul className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {base && (
          <li className="rounded-xl border border-line p-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={base} alt="Photo d'origine" className="aspect-[4/3] w-full object-contain" />
            <span className="text-[11px] text-muted">Origine</span>
          </li>
        )}
        {colors.map(([name]) => (
          <li key={name} className="rounded-xl border border-line p-2 text-center">
            {out[name]
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={out[name]} alt={`Aperçu en ${name}`} className="aspect-[4/3] w-full object-contain" />
              : <div className="aspect-[4/3] w-full animate-pulse rounded bg-concrete" aria-busy="true" />}
            <span className="text-[11px]">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
