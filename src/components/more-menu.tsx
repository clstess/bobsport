"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/** Menu déroulant « Plus » de la barre des rayons. */
export function MoreMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", out);
    window.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", out); window.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={ref} className="relative shrink-0">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true" className="font-semibold hover:underline underline-offset-4">
        Plus <span aria-hidden className={`inline-block transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <ul className="absolute right-0 top-full z-50 mt-3 w-56 rounded-xl border border-line bg-card p-2 shadow-xl">
          {links.map((l) => (
            <li key={l.href}><Link href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 font-semibold hover:bg-paper">{l.label}</Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
