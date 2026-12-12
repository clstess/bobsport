"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Group = { title: string; links: { href: string; label: string; hot?: boolean }[] };

/** Bouton « ☰ Tout » : panneau latéral avec tout le site. */
export function AllMenu({ groups }: { groups: Group[] }) {
  const [open, setOpen] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <button onClick={() => setOpen(true)} aria-expanded={open} className="flex h-12 shrink-0 items-center gap-2 text-[15px] font-semibold outline-none hover:text-sun focus-visible:text-sun">
        <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3 6h18M3 12h18M3 18h18" /></svg>
        Tout
      </button>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Tout le site">
          <button className="absolute inset-0 bg-black/40" aria-label="Fermer le menu" tabIndex={-1} onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(360px,88vw)] overflow-y-auto bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xl font-bold" style={{ fontStretch: "110%" }}>Tout BOBSPORT</span>
              <button ref={close} onClick={() => setOpen(false)} className="font-semibold underline underline-offset-4">Fermer</button>
            </div>
            {groups.map((g) => (
              <nav key={g.title} aria-label={g.title} className="mt-8">
                <h2 className="text-sm text-muted font-semibold">{g.title}</h2>
                <ul className="mt-2">
                  {g.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} onClick={() => setOpen(false)} className={`block py-2 text-lg font-semibold hover:underline underline-offset-4 ${l.hot ? "text-danger" : ""}`}>{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
