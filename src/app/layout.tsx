import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { Analytics } from "@/components/analytics";
import { CookieBanner } from "@/components/cookie-banner";
import { InstallBanner, PwaRegister } from "@/components/pwa";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "BOBSPORT — C'est la qualité", template: "%s | BOBSPORT" },
  description: "Vêtements, chaussures, bijoux et sacs. Livraison à Abidjan, paiement Mobile Money, 3 boutiques : Angré, Zone 4 et Valon.",
  openGraph: { siteName: "BOBSPORT", locale: "fr_CI", type: "website" },
  applicationName: "BOBSPORT",
  // Application installée sur iPhone : plein écran, barre d'état sur fond noir
  appleWebApp: { capable: true, title: "BOBSPORT", statusBarStyle: "black" },
  formatDetection: { telephone: false },
};

/** Affichage identique sur téléphone, tablette et ordinateur ; couleur de la barre du navigateur. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="min-h-dvh flex flex-col">{children}<CookieBanner /><InstallBanner /><PwaRegister /><Analytics /></body>
    </html>
  );
}
