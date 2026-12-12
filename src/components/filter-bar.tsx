"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

type Opt = Record<string, { label: string }>;

/** Recherche (raccourci « / »), budget et tri. Met à jour l'URL, la page se recharge côté serveur. */
export function FilterBar({ budgets, sorts }: { budgets: Opt; sorts: Opt }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    next.delete("page");
    const s = next.toString();
    router.push(s ? `${pathname}?${s}#produits` : `${pathname}#produits`, { scroll: false });
  };

  return (
    <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
      <form role="search" onSubmit={(e) => { e.preventDefault(); set({ q: input.current?.value.trim() ?? "" }); }} className="relative">
        <label htmlFor="recherche" className="sr-only">Rechercher un produit</label>
        <input ref={input} id="recherche" name="q" defaultValue={params.get("q") ?? ""} placeholder="Rechercher" className="field h-12! pr-12 rounded-full! bg-card" />
        <kbd className="absolute right-4 top-1/2 -translate-y-1/2 rounded border border-line px-1.5 text-xs text-muted" aria-hidden>/</kbd>
      </form>
      <label className="sr-only" htmlFor="budget">Budget</label>
      <select id="budget" value={params.get("budget") ?? ""} onChange={(e) => set({ budget: e.target.value })} className="field h-12! rounded-full! bg-card">
        <option value="">Tous les prix</option>
        {Object.entries(budgets).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
      <label className="sr-only" htmlFor="tri">Trier</label>
      <select id="tri" value={params.get("tri") ?? "defaut"} onChange={(e) => set({ tri: e.target.value === "defaut" ? "" : e.target.value })} className="field h-12! rounded-full! bg-card">
        {Object.entries(sorts).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
    </div>
  );
}
