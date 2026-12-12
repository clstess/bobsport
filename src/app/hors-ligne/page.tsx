import type { Metadata } from "next";
import { LogoImage } from "@/components/logo";
import { RetryButton } from "@/components/pwa";

export const metadata: Metadata = { title: "Hors ligne", robots: { index: false } };
export const dynamic = "force-static";

/** Affichée par l'application quand le téléphone n'a pas de connexion. */
export default function Offline() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <LogoImage size={96} />
      <h1 className="display text-5xl sm:text-6xl">Pas de connexion</h1>
      <p className="max-w-sm text-muted">Vérifiez la data mobile ou le Wi-Fi, puis réessayez. Votre panier est gardé sur ce téléphone.</p>
      <RetryButton />
    </main>
  );
}
