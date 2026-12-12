"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";

/** Rond aux initiales du client, avec un petit menu (compte, commandes, favoris, paramètres, déconnexion). */
export function AccountMenu({ initials, name, email, isAdmin }: { initials: string; name: string; email: string; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    document.addEventListener("mousedown", out);
    window.addEventListener("keydown", esc);
    ref.current?.querySelector<HTMLElement>("[data-first]")?.focus();
    return () => { document.removeEventListener("mousedown", out); window.removeEventListener("keydown", esc); };
  }, [open]);

  const links: [string, string][] = [
    ["/compte", "Mon compte"],
    ["/commandes", "Mes commandes"],
    ["/favoris", "Mes favoris"],
    ["/compte/parametres", "Paramètres"],
    ...(isAdmin ? [["/admin", "Administration"] as [string, string]] : []),
  ];

  return (
    <div ref={ref} className="relative shrink-0">
      <button ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Mon compte : ${name}`}
        onClick={() => setOpen((o) => !o)}
        className={`grid h-10 w-10 place-items-center rounded-full bg-ink text-sm font-black tracking-wide text-white outline-none transition-shadow hover:shadow-[0_0_0_3px_var(--color-sun)] focus-visible:shadow-[0_0_0_3px_var(--color-sun)] ${open ? "shadow-[0_0_0_3px_var(--color-sun)]" : ""}`}>
        {initials}
      </button>
      {open && (
        <div role="menu" aria-label="Mon compte" className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-2xl border border-line bg-card shadow-[0_20px_40px_-12px_rgba(0,0,0,.3)]">
          <div className="flex items-center gap-3 border-b border-line p-4">
            <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-sm font-black text-white">{initials}</span>
            <div className="min-w-0">
              <p className="truncate font-bold">{name}</p>
              <p className="truncate text-xs text-muted">{email}</p>
            </div>
          </div>
          <ul className="p-2">
            {links.map(([href, label], i) => (
              <li key={href}>
                <Link href={href} role="menuitem" data-first={i === 0 ? "" : undefined}
                  className="block rounded-lg px-3 py-2 font-semibold outline-none hover:bg-paper focus-visible:bg-paper">{label}</Link>
              </li>
            ))}
          </ul>
          <form action={logout} className="border-t border-line p-2">
            <button role="menuitem" className="w-full rounded-lg px-3 py-2 text-left font-semibold text-danger outline-none hover:bg-paper focus-visible:bg-paper">Se déconnecter</button>
          </form>
        </div>
      )}
    </div>
  );
}
