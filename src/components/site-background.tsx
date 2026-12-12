"use client";
import { useEffect, useRef } from "react";
import { TopographyBackground } from "@/components/ui/backgrounds-topography";

/**
 * Fond du site : courbes de niveau animées, fixées derrière tout le contenu.
 * Le fond est sous les pages, donc il ne reçoit pas la souris directement :
 * on lui relaie les mouvements de la fenêtre pour que la « colline » suive le curseur.
 */
export function SiteBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia("(pointer: fine)").matches) return;
    // React déduit « onPointerLeave » d'un événement pointerout sans cible d'arrivée.
    const relay = (type: "pointermove" | "pointerout") => (e: PointerEvent | MouseEvent) => {
      if (!e.isTrusted) return; // ne pas relayer nos propres événements
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: e.clientX, clientY: e.clientY, relatedTarget: null }));
    };
    const move = relay("pointermove");
    const leave = relay("pointerout");
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("mouseleave", leave);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <TopographyBackground
        ref={ref}
        levels={14}
        speed={0.8}
        scale={1.2}
        peak={0.8}
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#f8f9fb_0%,#eceef2_100%)] text-[#b9bfca]"
      />
    </div>
  );
}
