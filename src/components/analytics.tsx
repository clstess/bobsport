"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
import { CONSENT_EVENT, readConsent } from "@/lib/consent";

/**
 * Statistiques de visites (Google Analytics 4) : chargées seulement si NEXT_PUBLIC_GA_ID est rempli
 * ET si le visiteur a accepté les cookies de mesure d'audience. Adresse IP non conservée par GA4.
 */
export function Analytics() {
  const id = process.env.NEXT_PUBLIC_GA_ID;
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setOk(readConsent() === "accepted");
    const on = (e: Event) => {
      const v = (e as CustomEvent).detail;
      setOk(v === "accepted");
      const w = window as unknown as { gtag?: (...a: unknown[]) => void };
      if (v === "refused") w.gtag?.("consent", "update", { analytics_storage: "denied" });
    };
    window.addEventListener(CONSENT_EVENT, on);
    return () => window.removeEventListener(CONSENT_EVENT, on);
  }, []);
  if (!id || !/^G-[A-Z0-9]+$/.test(id) || !ok) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});gtag('config','${id}');`}
      </Script>
    </>
  );
}
