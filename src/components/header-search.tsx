"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BorderBeam } from "@/components/ui/border-beam-search";

const KEY = "bobsport-recherche-intelligente";

/** Grande barre de recherche avec l'interrupteur « Recherche intelligente ». */
export function HeaderSearch() {
  const router = useRouter();
  const params = useSearchParams();
  const [smart, setSmart] = useState(true);
  const [q, setQ] = useState(params.get("q") ?? "");

  const [calm, setCalm] = useState(false);
  useEffect(() => {
    try { const v = localStorage.getItem(KEY); if (v !== null) setSmart(v === "1"); } catch {}
    setCalm(matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => setQ(params.get("q") ?? ""), [params]);

  const toggle = () => {
    const next = !smart;
    setSmart(next);
    try { localStorage.setItem(KEY, next ? "1" : "0"); } catch {}
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = q.trim();
    if (!text) return router.push("/boutique");
    const p = new URLSearchParams({ q: text });
    if (smart) p.set("smart", "1");
    router.push(`/boutique?${p.toString()}#produits`);
  }

  return (
    // Faisceau lumineux qui fait le tour de la barre quand la recherche intelligente est active.
    <BorderBeam size="md" theme="light" colorVariant="ocean" duration={3.1} borderRadius={12}
      active={smart && !calm} className="w-full">
    <form role="search" onSubmit={submit} className="relative flex h-11 w-full items-center rounded-xl border border-line bg-card focus-within:border-ink">
      <svg className="ml-3.5 shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
      </svg>
      <label htmlFor="recherche-site" className="sr-only">Rechercher sur BOBSPORT</label>
      <input
        id="recherche-site"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={smart ? "Produit, couleur, taille, budget…" : "Rechercher une marque, une couleur…"}
        className="h-full min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted"
        enterKeyHint="search"
      />
      <button
        type="button"
        role="switch"
        aria-checked={smart}
        onClick={toggle}
        title="La recherche intelligente comprend les rayons, le genre, les tailles, les prix et les promos dans votre phrase."
        className="mr-2 flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-paper"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={smart ? "#1f3bff" : "currentColor"} strokeWidth="1.8" aria-hidden>
          <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8zM5 15l.6 1.4L7 17l-1.4.6L5 19l-.6-1.4L3 17l1.4-.6z" />
        </svg>
        <span className={`hidden lg:inline text-sm font-semibold ${smart ? "text-cobalt" : "text-muted"}`}>Recherche intelligente</span>
        <span className="sr-only lg:hidden">Recherche intelligente</span>
        <span className={`relative h-5 w-9 rounded-full transition-colors ${smart ? "bg-cobalt" : "bg-line"}`} aria-hidden>
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${smart ? "left-[18px]" : "left-0.5"}`} />
        </span>
      </button>
    </form>
    </BorderBeam>
  );
}
