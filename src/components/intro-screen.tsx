"use client";
import { LogoImage } from "./logo";

import { useEffect, useRef, useState } from "react";
import { FluidType } from "@/components/ui/fluid-type";

/** Anneau du logo rond BOBSPORT, dessiné avant le mot (repère 100 × 100 centré sur 0). */
const BOBSPORT_RING = "M0 -48A48 48 0 1 1 0 48A48 48 0 1 1 0 -48ZM0 -31A31 31 0 1 0 0 31A31 31 0 1 0 0 -31Z";
const KEY = "bobsport-intro-vue";

/**
 * Écran d'entrée plein écran, affiché avant le site une fois par session de navigation.
 * Un petit script inline masque l'écran avant même le premier affichage si l'intro a déjà été vue,
 * pour éviter tout flash noir en rechargeant une page.
 */
export function IntroScreen({ buttonLabel = "Entrer dans la boutique" }: { buttonLabel?: string }) {
  const [state, setState] = useState<"open" | "leaving" | "closed">("open");
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; } catch {}
    if (seen) { setState("closed"); return; }
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => button.current?.focus({ preventScroll: true }), 1400);
    return () => { clearTimeout(t); document.body.style.overflow = ""; };
  }, []);

  function enter() {
    try { sessionStorage.setItem(KEY, "1"); } catch {}
    document.body.style.overflow = "";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { setState("closed"); return; }
    setState("leaving");
    setTimeout(() => setState("closed"), 750);
  }

  useEffect(() => {
    if (state !== "open") return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") enter(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state]);

  if (state === "closed") return null;

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(sessionStorage.getItem("${KEY}")==="1")document.documentElement.classList.add("intro-vue")}catch(e){}`,
        }}
      />
      <div
        id="bobsport-intro"
        role="dialog"
        aria-modal="true"
        aria-label="Bienvenue chez BOBSPORT"
        className={`fixed inset-0 z-[100] bg-ink text-white transition-[opacity,transform] duration-700 ease-[cubic-bezier(.7,0,.2,1)] ${
          state === "leaving" ? "opacity-0 scale-[1.06] pointer-events-none" : "opacity-100"
        }`}
      >
        <FluidType
          lines={["BOBSPORT"]}
          mark={{ paths: [BOBSPORT_RING] }}
          colors={["#1f3bff", "#22d3ee", "#e8321f", "#ffc400"]}
          aberration={50}
          spill={0.16}
          linger={1}
          swirl={1}
          className="font-black tracking-[-0.04em]"
        />

        {/* Logo officiel de la boutique */}
        <div className="intro-rise pointer-events-none absolute inset-x-0 top-[5svh] flex justify-center" style={{ animationDelay: ".3s" }}>
          <LogoImage size={128} className="h-24 w-24 ring-1 ring-white/20 md:h-32 md:w-32" />
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-[7svh] flex flex-col items-center gap-4 px-4">
          <p className="intro-rise text-sm text-white/50" style={{ animationDelay: ".6s" }} aria-hidden>
            Passez sur les lettres
          </p>
          <button
            ref={button}
            type="button"
            onClick={enter}
            className="intro-rise pointer-events-auto h-14 rounded-full bg-white px-8 text-lg font-bold text-ink transition-transform hover:scale-[1.04] active:scale-[0.98] focus-visible:outline-white"
            style={{ animationDelay: ".9s", fontStretch: "110%" }}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </>
  );
}
