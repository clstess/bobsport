"use client";
import Image from "next/image";
import Link from "next/link";
import { LogoImage } from "@/components/logo";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import type { LookData } from "@/lib/lookbook-data";

export type Look = LookData;

const DURATION = 6500;   // temps d'affichage d'un look
const STRIPS = 6;        // bandes de la transition
const STAGGER = 75;      // décalage entre deux bandes (ms)
const DROP = 760;        // durée de chute d'une bande (ms)

/**
 * Lookbook BOBSPORT.
 * Changement de look : la photo suivante tombe en bandes verticales, l'une après l'autre,
 * comme des vêtements qu'on accroche ; le titre monte lettre par lettre ; les pièces portées
 * apparaissent en points cliquables (« shop the look »).
 */
export function LookbookHero({ looks }: { looks: Look[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [base, setBase] = useState(0);              // photo posée
  const [incoming, setIncoming] = useState<number | null>(null); // photo en train de tomber
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [openSpot, setOpenSpot] = useState<number | null>(null);
  const touch = useRef<number | null>(null);
  const active = incoming ?? base;
  const look = looks[active];

  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const up = () => setReduced(m.matches);
    up(); m.addEventListener("change", up);
    return () => m.removeEventListener("change", up);
  }, []);

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const go = useCallback((i: number) => {
    const next = (i + looks.length) % looks.length;
    if (next === base || incoming !== null) return;
    setOpenSpot(null);
    if (reduced) { setBase(next); return; }
    setIncoming(next);
  }, [base, incoming, looks.length, reduced]);

  // Fin de la chute : la nouvelle photo devient la photo posée
  useEffect(() => {
    if (incoming === null) return;
    const t = setTimeout(() => { setBase(incoming); setIncoming(null); }, DROP + STAGGER * (STRIPS - 1) + 40);
    return () => clearTimeout(t);
  }, [incoming]);

  const running = !paused && !held && !reduced && looks.length > 1 && openSpot === null;
  useEffect(() => {
    if (!running || incoming !== null) return;
    const t = setTimeout(() => go(base + 1), DURATION);
    return () => clearTimeout(t);
  }, [running, base, incoming, go]);

  if (!look) return null;

  // Position d'un point de la photo d'origine dans le cadre (object-fit: cover + focus)
  const place = (l: Look, x: number, y: number) => {
    if (!size.w) return null;
    const s = Math.max(size.w / l.w, size.h / l.h);
    const [fx, fy] = l.focus;
    const ox = (size.w - l.w * s) * fx, oy = (size.h - l.h * s) * fy;
    const px = ox + x * l.w * s, py = oy + y * l.h * s;
    if (px < 24 || px > size.w - 24 || py < 24 || py > size.h - 24) return null;
    return { left: px, top: py, right: px > size.w * 0.62 };
  };
  const pos = (l: Look) => `${l.focus[0] * 100}% ${l.focus[1] * 100}%`;
  const stripW = size.w / STRIPS;
  const settled = incoming === null;

  return (
    <section aria-roledescription="lookbook" aria-label="Lookbook BOBSPORT" className="mx-auto max-w-7xl px-4 pt-6">
      <div
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight") go(active + 1); if (e.key === "ArrowLeft") go(active - 1); }}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current; touch.current = null;
          if (Math.abs(dx) > 45) go(active + (dx < 0 ? 1 : -1));
        }}
        className="lb-stage relative isolate overflow-hidden rounded-3xl bg-ink text-white outline-none focus-visible:ring-4 focus-visible:ring-sun lg:h-[max(600px,min(82svh,760px))]"
      >
        {/* Cadre photo : plein écran sur mobile, à droite sur ordinateur */}
        <div ref={stage} className="relative aspect-[4/5] overflow-hidden sm:aspect-[4/3] lg:absolute lg:inset-0 lg:left-[38%] lg:aspect-auto">
        {/* Photo posée, zoom lent */}
        <div key={`base-${base}`} className="absolute inset-0">
          <Image src={looks[base].src} alt={looks[base].alt} fill priority sizes="(min-width: 1280px) 1250px, 100vw"
            className="object-cover" style={{ objectPosition: pos(looks[base]), animation: reduced ? undefined : `lb-zoom ${DURATION + 2000}ms ease-out forwards` }} />
        </div>

        {/* Photo suivante, en bandes qui tombent */}
        {incoming !== null && size.w > 0 && Array.from({ length: STRIPS }, (_, i) => (
          <div key={`s-${incoming}-${i}`} aria-hidden className="absolute top-0 h-full overflow-hidden"
            style={{ left: i * stripW, width: Math.ceil(stripW) + 1, animation: `lb-drop ${DROP}ms cubic-bezier(.2,.9,.25,1.12) ${i * STAGGER}ms both` }}>
            <div className="absolute top-0 h-full" style={{ left: -i * stripW, width: size.w }}>
              <Image src={looks[incoming].src} alt="" fill sizes="(min-width: 1280px) 1250px, 100vw" className="object-cover" style={{ objectPosition: pos(looks[incoming]) }} />
            </div>
            <span className="absolute inset-y-0 right-0 w-px bg-black/25" />
          </div>
        ))}

        {/* Voile : bas sombre sur mobile ; fondu vers le noir à gauche sur ordinateur */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,.45),transparent_25%),linear-gradient(to_top,#000,transparent_18%)] lg:bg-[linear-gradient(to_right,#000,rgba(0,0,0,.35)_22%,transparent_45%),linear-gradient(to_top,rgba(0,0,0,.35),transparent_30%)]" />

        {/* Pièces du look, cliquables */}
        {settled && look.spots?.map((s, k) => {
          const p = place(look, s.x, s.y);
          if (!p) return null;
          const open = openSpot === k;
          return (
            <div key={`${active}-${k}`} className="absolute z-20" style={{ left: p.left, top: p.top, animation: reduced ? undefined : `lb-pop .45s cubic-bezier(.3,1.6,.5,1) ${200 + k * 120}ms both` }}>
              <button
                type="button"
                aria-expanded={open}
                aria-label={`${s.label} : voir`}
                onClick={() => setOpenSpot(open ? null : k)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOpenSpot(k)}
                className="lb-spot relative -ml-3.5 -mt-3.5 grid h-7 w-7 place-items-center rounded-full bg-white text-ink shadow-[0_4px_14px_rgba(0,0,0,.35)] outline-none focus-visible:ring-4 focus-visible:ring-sun"
              >
                <span aria-hidden className={`text-base font-black leading-none transition-transform ${open ? "rotate-45" : ""}`}>+</span>
              </button>
              {open && (
                <Link href={s.href}
                  className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-xl hover:bg-sun ${p.right ? "right-6" : "left-6"}`}>
                  {s.label} <span aria-hidden>→</span>
                </Link>
              )}
            </div>
          );
        })}

        </div>

        {/* Marque, en haut à gauche */}
        <div className="absolute left-5 top-5 z-10 md:left-8 md:top-7 lg:left-12 lg:top-10">
          <LogoImage size={72} className="h-14 w-14 ring-1 ring-white/25 md:h-[72px] md:w-[72px]" />
        </div>

        {/* Titre du look, lettres qui montent */}
        <div className="relative z-10 px-5 pb-7 pt-2 md:px-8 lg:absolute lg:bottom-12 lg:left-12 lg:right-auto lg:max-w-[52%] lg:p-0">
          <p key={`k-${active}`} className="text-sm font-semibold text-sun" style={{ animation: reduced ? undefined : "lb-fade .6s ease-out both" }}>
            Look {String(active + 1).padStart(2, "0")} / {String(looks.length).padStart(2, "0")}
          </p>
          <h1 key={`t-${active}`} aria-label={look.title} className="display mt-1 text-[clamp(3rem,9vw,8.5rem)] leading-[0.85] lg:text-[clamp(5rem,7.6vw,8rem)] lg:drop-shadow-[0_6px_30px_rgba(0,0,0,.35)]">
            {look.title.split(" ").map((word, wi, words) => (
              <span key={wi} className="inline-block overflow-hidden whitespace-nowrap pb-[0.06em] align-bottom">
                {[...word].map((ch, ci) => {
                  const n = words.slice(0, wi).join("").length + ci;
                  return (
                    <span key={ci} aria-hidden className="inline-block" style={{ animation: reduced ? undefined : `lb-rise .7s cubic-bezier(.2,.85,.25,1) ${120 + n * 32}ms both` }}>{ch}</span>
                  );
                })}
                {wi < words.length - 1 && <span aria-hidden>&nbsp;</span>}
              </span>
            ))}
          </h1>
          <p key={`c-${active}`} className="mt-3 max-w-lg text-sm text-white/80 md:text-base" style={{ animation: reduced ? undefined : "lb-fade .7s ease-out .45s both" }}>{look.caption}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={look.href} className="btn bg-white text-ink hover:bg-sun">Voir le look</Link>
            <Link href="/boutique" className="btn border border-white/40 text-white backdrop-blur-sm hover:bg-white/10">Toute la boutique</Link>
          </div>
        </div>

        {/* Pellicule des looks (ordinateur) */}
        <div className="absolute bottom-8 right-8 z-10 hidden flex-col items-end gap-3 lg:flex">
          {looks.map((l, i) => (
            <button key={l.src} type="button" onClick={() => go(i)} aria-label={`Look ${i + 1} : ${l.title}`} aria-current={i === active}
              className={`group relative h-[92px] w-[72px] overflow-hidden rounded-lg outline-none transition-all duration-500 focus-visible:ring-4 focus-visible:ring-sun ${i === active ? "w-[84px] ring-2 ring-white" : "opacity-60 hover:opacity-100"}`}>
              <Image src={l.src} alt="" fill sizes="90px" className="object-cover" style={{ objectPosition: pos(l) }} />
              <span className="absolute left-1.5 top-1 text-[11px] font-black drop-shadow">{String(i + 1).padStart(2, "0")}</span>
              {i === active && (
                <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/30">
                  <span key={`p-${base}-${running}`} className="block h-full origin-left bg-sun"
                    style={{ transform: running && incoming === null ? undefined : "scaleX(1)", animation: running && incoming === null ? `lb-progress ${DURATION}ms linear forwards` : undefined }} />
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Points de navigation (mobile) + pause */}
        <div className="absolute right-5 top-5 z-10 flex items-center gap-2 md:right-8 md:top-7">
          <div className="flex gap-1.5 lg:hidden">
            {looks.map((l, i) => (
              <button key={l.src} type="button" onClick={() => go(i)} aria-label={`Look ${i + 1}`} aria-current={i === active}
                className={`h-1.5 rounded-full transition-all ${i === active ? "w-6 bg-sun" : "w-1.5 bg-white/60"}`} />
            ))}
          </div>
          {looks.length > 1 && !reduced && (
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Relancer le défilement" : "Mettre en pause"}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/40 bg-black/20 backdrop-blur-sm hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sun">
              {paused
                ? <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M3 1.5v9l7.5-4.5z" fill="currentColor" /></svg>
                : <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M3 1.5h2v9H3zM7 1.5h2v9H7z" fill="currentColor" /></svg>}
            </button>
          )}
        </div>

      </div>
    </section>
  );
}
