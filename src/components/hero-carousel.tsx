"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type Slide = {
  id: string;
  kicker: string;
  title: string;
  text: string;
  cta?: { label: string; href: string };
  image?: string;
  bg: string;    // couleur de fond
  dark: boolean; // texte blanc si vrai
};

const DELAY = 6000;

/**
 * Bannière tournante : défilement automatique toutes les 6 s, flèches, points, glisser au doigt,
 * clavier (← →). Pause au survol, au focus, quand l'onglet est caché, ou via le bouton pause.
 * Sans défilement automatique si l'utilisateur a demandé moins d'animations.
 */
export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touch = useRef<number | null>(null);
  const n = slides.length;

  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches), []);

  useEffect(() => {
    if (paused || hover || reduced || n < 2) return;
    const t = setTimeout(() => { if (!document.hidden) go(i + 1); }, DELAY);
    return () => clearTimeout(t);
  }, [i, paused, hover, reduced, n, go]);

  if (n === 0) return null;
  const running = !paused && !hover && !reduced && n > 1;

  return (
    <section
      aria-roledescription="carrousel"
      aria-label="À la une"
      className="mx-auto max-w-7xl px-4 pt-6"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocusCapture={() => setHover(true)}
      onBlurCapture={() => setHover(false)}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(i - 1); if (e.key === "ArrowRight") go(i + 1); }}
    >
      <div
        className="relative overflow-hidden rounded-3xl"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? i + 1 : i - 1);
          touch.current = null;
        }}
      >
        <div className="flex transition-transform duration-700 ease-[cubic-bezier(.65,0,.35,1)]" style={{ transform: `translateX(-${i * 100}%)` }} aria-live={running ? "off" : "polite"}>
          {slides.map((s, k) => (
            <div
              key={s.id}
              role="group"
              aria-roledescription="diapositive"
              aria-label={`${k + 1} sur ${n} : ${s.title}`}
              aria-hidden={k !== i}
              inert={k !== i}
              className={`relative w-full shrink-0 grid md:grid-cols-[1.1fr_1fr] min-h-[440px] md:min-h-[420px] ${s.dark ? "text-white" : "text-ink"}`}
              style={{ background: s.bg }}
            >
              <div className="relative z-10 flex flex-col justify-center p-7 md:p-12 order-2 md:order-1">
                <p className={`text-sm font-semibold ${s.dark ? "text-white/70" : "text-ink/60"}`}>{s.kicker}</p>
                <h2 className="display text-5xl sm:text-6xl lg:text-7xl mt-2">{s.title}</h2>
                <p className={`mt-3 max-w-md ${s.dark ? "text-white/85" : "text-ink/75"}`}>{s.text}</p>
                {s.cta && <Link href={s.cta.href} className={`btn mt-6 self-start ${s.dark ? "bg-white text-ink hover:bg-white/85" : "btn-dark"}`}>{s.cta.label}</Link>}
              </div>
              <div className="relative h-48 md:h-auto order-1 md:order-2">
                {s.image && <Image src={s.image} alt="" fill priority={k === 0} sizes="(min-width: 768px) 45vw, 100vw" className="object-contain md:object-cover p-4 md:p-0" />}
              </div>
            </div>
          ))}
        </div>

        {n > 1 && (
          <>
            <div className="hidden md:flex absolute right-5 bottom-5 gap-2">
              <button onClick={() => go(i - 1)} aria-label="Bannière précédente" className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink shadow hover:bg-white">←</button>
              <button onClick={() => go(i + 1)} aria-label="Bannière suivante" className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink shadow hover:bg-white">→</button>
            </div>
          </>
        )}
      </div>

      {n > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <div className="flex gap-2" role="tablist" aria-label="Choisir une bannière">
            {slides.map((s, k) => (
              <button key={s.id} role="tab" aria-selected={k === i} aria-label={`Bannière ${k + 1} : ${s.title}`} onClick={() => go(k)}
                className="relative h-1.5 w-10 overflow-hidden rounded-full bg-line">
                {k === i && (
                  <span
                    key={`${i}-${running}`}
                    className="absolute inset-y-0 left-0 bg-ink rounded-full"
                    style={running ? { animation: `hero-progress ${DELAY}ms linear forwards` } : { width: "100%" }}
                  />
                )}
              </button>
            ))}
          </div>
          {!reduced && (
            <button onClick={() => setPaused((p) => !p)} className="text-sm font-semibold underline underline-offset-4" aria-label={paused ? "Relancer le défilement" : "Mettre le défilement en pause"}>
              {paused ? "Lecture" : "Pause"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
