"use client";
import { useId, useRef, useState } from "react";
import { uploadImage } from "@/lib/upload-client";

/**
 * Une photo : choisie sur l'ordinateur (bouton ou glisser-déposer), ou par son adresse.
 * La valeur part avec le formulaire dans un champ caché nommé `name`.
 */
export function ImageField({ name, defaultValue = "", label, hint, keepBackground = true }: {
  name: string; defaultValue?: string; label: string; hint?: string; keepBackground?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [showUrl, setShowUrl] = useState(false);

  async function send(file?: File | null) {
    if (!file) return;
    setBusy(true); setError(null);
    try { setValue(await uploadImage(file, { keepBackground })); }
    catch (e) { setError(e instanceof Error ? e.message : "Envoi impossible"); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={value} />
      <p className="label" id={`${id}-l`}>{label}</p>
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files?.[0]); }}
        className={`flex flex-wrap items-center gap-4 rounded-xl border-2 border-dashed p-3 transition-colors ${over ? "border-cobalt bg-cobalt/5" : "border-line bg-white"}`}
      >
        <span className="relative grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-lg bg-concrete text-xs text-muted">
          {value
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={value} alt="" className="h-full w-full object-cover" />
            : "Aucune photo"}
          {busy && <span className="absolute inset-0 grid place-items-center bg-white/70 text-xs font-semibold text-ink">Envoi…</span>}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <label className="btn btn-dark h-10! cursor-pointer">
              {value ? "Changer la photo" : "Choisir sur mon ordinateur"}
              <input ref={input} type="file" accept="image/*" className="sr-only" aria-labelledby={`${id}-l`} disabled={busy} onChange={(e) => send(e.target.files?.[0])} />
            </label>
            {value && <button type="button" className="text-sm font-semibold text-danger underline underline-offset-2" onClick={() => setValue("")}>Retirer</button>}
            <button type="button" className="text-sm underline underline-offset-2" onClick={() => setShowUrl((s) => !s)}>{showUrl ? "Masquer l'adresse" : "Coller une adresse"}</button>
          </div>
          <p className="text-xs text-muted">{hint ?? "Ou glissez une photo ici. JPG, PNG ou WebP ; elle est allégée automatiquement."}</p>
        </div>
      </div>
      {showUrl && (
        <input className="field h-10!" placeholder="https://…" aria-label={`${label} : adresse`} value={value} onChange={(e) => setValue(e.target.value.trim())} />
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
