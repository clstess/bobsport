"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Props = { nav: { href: string; label: string }[]; isAdmin: boolean };

export function MobileMenu({ nav, isAdmin }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <div className="md:hidden">
      <button onClick={() => setOpen(true)} aria-label="Ouvrir le menu" aria-expanded={open} className="p-1">
        <svg width="26" height="26" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M3 7h18M3 12h18M3 17h18" /></svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-ink text-white p-6 flex flex-col" role="dialog" aria-modal="true" aria-label="Menu">
          <button onClick={close} className="self-end text-lg font-semibold" aria-label="Fermer le menu">Fermer</button>
          <nav className="mt-10 flex flex-col gap-2 display text-7xl">
            {nav.map((n) => <Link key={n.href} href={n.href} onClick={close}>{n.label}</Link>)}
          </nav>
          <div className="mt-auto flex flex-col gap-3 text-lg font-semibold">
            <Link href="/favoris" onClick={close}>Mes favoris</Link>
            <Link href="/panier" onClick={close}>Panier</Link>
            <Link href="/commandes" onClick={close}>Mes commandes</Link>
            <Link href="/magasins" onClick={close}>Nos boutiques</Link>
            {isAdmin && <Link href="/admin" onClick={close}>Admin</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
