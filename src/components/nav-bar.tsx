"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { formatPrice } from "@/lib/format";

export type NavLink = { href: string; label: string; key: string };
export type NavRayon = NavLink & {
  description: string | null;
  products: { slug: string; name: string; price: number; compareAtPrice: number | null; image: string | null }[];
};

type Props = { quick: NavLink[]; rayons: NavRayon[]; discover: NavLink[]; all: React.ReactNode };

/**
 * Barre de navigation BOBSPORT : bande noire, repère jaune sous la page active (il glisse au survol),
 * et pour chaque rayon un grand menu déroulant (raccourcis + 4 derniers articles).
 */
export function NavBar(props: Props) {
  return (
    <Suspense fallback={<Bar {...props} active={null} />}>
      <WithParams {...props} />
    </Suspense>
  );
}

function WithParams(props: Props) {
  const path = usePathname();
  const q = useSearchParams();
  let active: string | null = null;
  if (path === "/") active = "accueil";
  else if (path.startsWith("/boutique/")) active = `rayon:${path.split("/")[2]}`;
  else if (path === "/boutique") active = q.get("promo") ? "promos" : q.get("tri") === "tendances" ? "tendances" : q.get("tri") === "nouveautes" ? "nouveautes" : null;
  else if (path.startsWith("/collection")) active = "collection";
  else if (path.startsWith("/magasins")) active = "boutiques";
  else if (path.startsWith("/conditions")) active = "aide";
  return <Bar {...props} active={active} />;
}

const icons: Record<string, React.ReactNode> = {
  boutiques: <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  aide: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.5-11.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01" />,
};

function Bar({ quick, rayons, discover, all, active }: Props & { active: string | null }) {
  const navRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const path = usePathname();

  // Repère jaune : sous le lien survolé, sinon sous la page active.
  const target = hover ?? active;
  const measure = useCallback(() => {
    const nav = navRef.current;
    const el = target ? nav?.querySelector<HTMLElement>(`[data-nav="${CSS.escape(target)}"]`) : null;
    if (!nav || !el) return setBar(null);
    const a = el.getBoundingClientRect(), b = nav.getBoundingClientRect();
    setBar({ x: a.left - b.left + nav.scrollLeft, w: a.width });
  }, [target]);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // Fermer le grand menu quand on change de page ou qu'on appuie sur Échap
  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      document.querySelector<HTMLElement>(`[data-nav="rayon:${CSS.escape(open)}"]`)?.focus();
      setOpen(null);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const wide = () => window.matchMedia("(min-width: 1024px) and (hover: hover)").matches;
  const later = (fn: () => void, ms: number) => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(fn, ms); };
  const enterRayon = (slug: string) => { if (wide()) later(() => setOpen(slug), open ? 0 : 140); };
  const leave = () => later(() => setOpen(null), 160);
  const stay = () => { if (timer.current) clearTimeout(timer.current); };

  const link = (l: NavLink, extra = "") => (
    <Link
      key={l.key}
      href={l.href}
      data-nav={l.key}
      aria-current={active === l.key ? "page" : undefined}
      onPointerEnter={() => { setHover(l.key); if (!l.key.startsWith("rayon:")) leave(); }}
      onFocus={() => setHover(l.key)}
      onBlur={() => setHover(null)}
      className={`relative flex h-12 shrink-0 items-center gap-1.5 text-[14px] xl:text-[15px] font-semibold tracking-[0.01em] outline-none transition-colors focus-visible:text-sun ${active === l.key ? "text-white" : "text-white/75 hover:text-white"} ${extra}`}
    >
      {l.key in icons && <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icons[l.key]}</svg>}
      {l.label}
      {l.key === "promos" && <span className="ml-0.5 rounded-sm bg-danger px-1 py-px text-[11px] font-bold leading-none text-white">−%</span>}
    </Link>
  );

  const current = rayons.find((r) => r.key === `rayon:${open}`);

  return (
    <div className="relative bg-ink text-white" onPointerLeave={() => { setHover(null); leave(); }}>
      <div className="mx-auto flex h-12 max-w-7xl items-center gap-4 px-4">
        <div className="shrink-0 text-white">{all}</div>
        <span aria-hidden className="h-5 w-px shrink-0 bg-white/20" />

        <nav aria-label="Navigation principale" className="relative min-w-0 flex-1">
          <div ref={navRef} className="relative flex items-center gap-4 xl:gap-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(90deg,#000_92%,transparent)] xl:[mask-image:none] lg:[justify-content:safe_center]">
            {quick.map((l) => link(l))}
            <span aria-hidden className="h-5 w-px shrink-0 bg-white/20" />
            {rayons.map((r) => (
              <div key={r.key} className="flex shrink-0 items-center" onPointerEnter={() => enterRayon(r.key.slice(6))}>
                {link(r)}
                <button
                  type="button"
                  aria-label={`Ouvrir le menu ${r.label}`}
                  aria-expanded={open === r.key.slice(6)}
                  aria-controls="nav-mega"
                  onClick={() => setOpen((o) => (o === r.key.slice(6) ? null : r.key.slice(6)))}
                  className="ml-0.5 hidden h-6 w-5 place-items-center rounded text-white/60 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sun lg:grid"
                >
                  <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" className={`transition-transform ${open === r.key.slice(6) ? "rotate-180" : ""}`}><path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
                </button>
              </div>
            ))}
            <span aria-hidden className="h-5 w-px shrink-0 bg-white/20" />
            {discover.map((l) => link(l))}
            {/* Repère jaune qui glisse */}
            <span
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 h-[3px] rounded-full bg-sun transition-[transform,width,opacity] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: bar?.w ?? 0, transform: `translateX(${bar?.x ?? 0}px)`, opacity: bar ? 1 : 0 }}
            />
          </div>
        </nav>
      </div>

      {/* Grand menu d'un rayon */}
      {current && (
        <div
          id="nav-mega"
          role="region"
          aria-label={`Rayon ${current.label}`}
          onPointerEnter={stay}
          onPointerLeave={leave}
          className="absolute inset-x-0 top-full z-50 border-b border-line bg-card text-ink shadow-[0_24px_48px_-24px_rgba(0,0,0,.35)] motion-safe:animate-[nav-drop_.18s_ease-out]"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-8 lg:grid-cols-[260px_1fr]">
            <div>
              <p className="display text-5xl">{current.label}</p>
              {current.description && <p className="mt-3 text-sm text-muted">{current.description}</p>}
              <ul className="mt-6 space-y-1">
                {[
                  [current.href + "#produits", `Tout le rayon ${current.label}`],
                  [`${current.href}?tri=nouveautes#produits`, "Nouveautés"],
                  [`${current.href}?promo=1#produits`, "En promotion"],
                  [`${current.href}?tri=prix-asc#produits`, "Petits prix d'abord"],
                ].map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} onClick={() => setOpen(null)} className="group flex items-center justify-between rounded-lg px-3 py-2 font-semibold hover:bg-paper">
                      {label}<span aria-hidden className="text-muted transition-transform group-hover:translate-x-1">›</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-4 text-sm font-semibold text-muted">Derniers arrivés</p>
              {current.products.length ? (
                <ul className="grid grid-cols-4 gap-5">
                  {current.products.map((p) => (
                    <li key={p.slug}>
                      <Link href={`/produit/${p.slug}`} onClick={() => setOpen(null)} className="group block">
                        <span className="relative block aspect-square overflow-hidden rounded-xl bg-paper">
                          {p.image && <Image src={p.image} alt="" fill sizes="200px" className="object-contain p-4 transition-transform duration-300 group-hover:scale-105" />}
                        </span>
                        <span className="mt-2 block text-sm font-semibold leading-snug line-clamp-2 group-hover:underline">{p.name}</span>
                        <span className="mt-0.5 block text-sm font-bold">
                          {formatPrice(p.price)}
                          {p.compareAtPrice && p.compareAtPrice > p.price && <span className="ml-2 font-semibold text-danger">−{Math.round(100 - (p.price / p.compareAtPrice) * 100)} %</span>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted">Les premiers articles arrivent bientôt.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
