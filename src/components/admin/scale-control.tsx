"use client";
import { useEffect, useId, useState } from "react";
import { removeBackground } from "@/lib/remove-background";
import { SCALE_DEFAULT, SCALE_MAX, SCALE_MIN, SCALE_STEP, clampScale, scaledFrame } from "@/lib/display-scale";

/**
 * Aperçu d'un article tel qu'il apparaît dans la boutique (fond retiré, même cadre que la carte produit)
 * avec un curseur pour régler sa taille d'affichage.
 */
export function ScaleControl({
  image, name, value, onChange, onCommit, compact = false,
}: {
  image?: string;
  name: string;
  value: number;
  onChange: (v: number) => void;
  /** Appelé quand on relâche le curseur (pour enregistrer). */
  onCommit?: (v: number) => void;
  compact?: boolean;
}) {
  const id = useId();
  const [src, setSrc] = useState<string | undefined>(image);
  useEffect(() => {
    let alive = true;
    setSrc(image);
    if (image) removeBackground(image, 38, 1200).then((s) => alive && setSrc(s));
    return () => { alive = false; };
  }, [image]);

  const set = (v: number) => onChange(clampScale(v));
  const commit = (v: number) => onCommit?.(clampScale(v));

  return (
    <div className="space-y-3">
      <div className={`relative rounded-xl bg-white border border-line px-4 pb-4 pt-[34%] ${compact ? "" : "max-w-sm"}`}>
      <div className="relative aspect-[4/3] border-b border-dashed border-line">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`Aperçu : ${name}`} className="object-contain object-bottom" style={{ ...scaledFrame(value) }} />
        ) : (
          <p className="absolute inset-0 grid place-items-center text-sm text-muted">Ajoutez une photo pour voir l&apos;aperçu</p>
        )}
      </div>
        <span className="absolute right-2 top-2 rounded bg-ink px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">{value} %</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className="btn btn-ghost h-9! w-9! p-0!" aria-label="Réduire" onClick={() => { set(value - SCALE_STEP); commit(value - SCALE_STEP); }}>−</button>
        <label htmlFor={id} className="sr-only">Taille d&apos;affichage de {name}</label>
        <input
          id={id} type="range" min={SCALE_MIN} max={SCALE_MAX} step={SCALE_STEP} value={value}
          onChange={(e) => set(Number(e.target.value))}
          onPointerUp={(e) => commit(Number((e.target as HTMLInputElement).value))}
          onKeyUp={(e) => commit(Number((e.target as HTMLInputElement).value))}
          className="flex-1 accent-ink"
        />
        <button type="button" className="btn btn-ghost h-9! w-9! p-0!" aria-label="Agrandir" onClick={() => { set(value + SCALE_STEP); commit(value + SCALE_STEP); }}>+</button>
        {value !== SCALE_DEFAULT && (
          <button type="button" className="text-sm underline underline-offset-2 whitespace-nowrap" onClick={() => { set(SCALE_DEFAULT); commit(SCALE_DEFAULT); }}>
            100 %
          </button>
        )}
      </div>
    </div>
  );
}
