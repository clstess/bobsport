"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { deleteStore, saveStore } from "@/app/actions/admin";

type S = { id?: string; name: string; area: string; address: string; phone: string; whatsapp: string; hours: string; mapsUrl: string; active: boolean; position: number; orders?: number };
type Row = S & { key: string; dirty?: boolean; error?: string; saving?: boolean; saved?: boolean };

const todo = (v: string) => /compléter|00 00 00 0\d/i.test(v);
let n = 0;

export function StoresManager({ stores }: { stores: S[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() => stores.map((s) => ({ ...s, key: s.id! })));
  const set = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch, dirty: true, saved: false, error: undefined } : x)));

  async function save(r: Row) {
    setRows((all) => all.map((x) => (x.key === r.key ? { ...x, saving: true } : x)));
    const { key, dirty, error, saving, saved, orders, ...data } = r;
    void key; void dirty; void error; void saving; void saved; void orders;
    const res = await saveStore(data);
    setRows((all) => all.map((x) => (x.key === r.key ? { ...x, saving: false, error: res.error, dirty: !!res.error, saved: !res.error, id: res.id ?? x.id } : x)));
    if (!res.error) router.refresh();
  }
  async function remove(r: Row) {
    if (!confirm(`Retirer ${r.name} ?`)) return;
    if (r.id) {
      const res = await deleteStore(r.id);
      if (res.hidden) { setRows((all) => all.map((x) => (x.key === r.key ? { ...x, active: false } : x))); alert("Cette boutique a déjà des commandes : elle est masquée (plus proposée), pas supprimée."); return; }
    }
    setRows((all) => all.filter((x) => x.key !== r.key));
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {rows.map((r) => <StoreCard key={r.key} r={r} onChange={(p) => set(r.key, p)} onSave={() => save(r)} onDelete={() => remove(r)} />)}
      <button type="button" className="btn btn-dark" onClick={() => setRows((all) => [...all, {
        key: `new-${++n}`, dirty: true, name: "BOBSPORT ", area: "", address: "", phone: "", whatsapp: "", hours: "Lun–Sam 9h–20h · Dim 10h–18h", mapsUrl: "", active: true, position: all.length,
      }])}>+ Ajouter une boutique</button>
    </div>
  );
}

function StoreCard({ r, onChange, onSave, onDelete }: { r: Row; onChange: (p: Partial<Row>) => void; onSave: () => void; onDelete: () => void }) {
  const id = useId();
  const f = (k: keyof S, label: string, opts: { placeholder?: string; hint?: string; type?: string; wide?: boolean } = {}) => (
    <div className={opts.wide ? "md:col-span-2" : ""}>
      <label htmlFor={`${id}-${k}`} className="label">{label}</label>
      <input id={`${id}-${k}`} type={opts.type ?? "text"} className={`field ${todo(String(r[k] ?? "")) ? "border-sun! bg-sun/10" : ""}`} value={String(r[k] ?? "")} placeholder={opts.placeholder}
        onChange={(e) => onChange({ [k]: e.target.value } as Partial<Row>)} />
      {opts.hint && <p className="mt-1 text-xs text-muted">{opts.hint}</p>}
    </div>
  );
  const incomplete = todo(r.address) || todo(r.phone);
  return (
    <section className="rounded-2xl border border-line bg-white p-6 space-y-4" aria-label={r.name}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{r.name || "Nouvelle boutique"}</h2>
        <div className="flex items-center gap-2 text-sm">
          {incomplete && <span className="rounded bg-sun/40 px-2 py-1 font-semibold">À compléter</span>}
          {!r.active && <span className="rounded bg-concrete px-2 py-1 text-muted">Masquée</span>}
          {!!r.orders && <span className="text-muted">{r.orders} commande(s) en retrait</span>}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {f("name", "Nom affiché", { placeholder: "BOBSPORT Angré" })}
        {f("area", "Quartier, commune", { placeholder: "Angré, 2 Plateaux" })}
        {f("address", "Adresse avec un repère", { placeholder: "Carrefour Las Palmas, à côté de la pharmacie…", wide: true, hint: "À Abidjan, un repère connu aide plus qu'un nom de rue." })}
        {f("phone", "Téléphone", { type: "tel", placeholder: "07 00 00 00 00" })}
        {f("whatsapp", "WhatsApp (facultatif)", { type: "tel", placeholder: "Si différent du téléphone" })}
        {f("hours", "Horaires", { placeholder: "Lun–Sam 9h–20h · Dim 10h–18h" })}
        {f("mapsUrl", "Lien Google Maps (facultatif)", { placeholder: "https://maps.app.goo.gl/…", hint: "Dans Google Maps : Partager → Copier le lien." })}
      </div>
      <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={r.active} onChange={(e) => onChange({ active: e.target.checked })} /> Proposer cette boutique (page « Nos boutiques » et retrait des commandes)</label>
      {r.error && <p role="alert" className="rounded-lg border-2 border-danger p-3 text-sm font-semibold text-danger">{r.error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={r.saving || !r.dirty} onClick={onSave}>{r.saving ? "Enregistrement…" : r.dirty ? "Enregistrer" : "Enregistré"}</button>
        <button type="button" className="text-sm font-semibold text-danger underline underline-offset-2" onClick={onDelete}>Retirer</button>
      </div>
    </section>
  );
}
