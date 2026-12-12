"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { readConsent } from "@/lib/consent";

/* ─── État partagé « installation de l'application » ─── */

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let deferred: PromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
/** iPhone / iPad dans Safari : pas d'installation automatique, il faut passer par « Partager ». */
const isIos = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);

type InstallMode = "none" | "prompt" | "ios";
function snapshot(): InstallMode {
  if (installed || isStandalone()) return "none";
  if (deferred) return "prompt";
  if (isIos()) return "ios";
  return "none";
}
function useInstallMode(): InstallMode {
  return useSyncExternalStore(subscribe, snapshot, () => "none");
}

async function promptInstall() {
  if (!deferred) return;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  if (outcome === "accepted") installed = true;
  emit();
}

/* ─── Enregistrement du service worker (une fois, dans la mise en page racine) ─── */

export function PwaRegister() {
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); deferred = e as PromptEvent; emit(); };
    const onInstalled = () => { installed = true; deferred = null; emit(); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // En développement le service worker gênerait les mises à jour du code : uniquement en production.
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
      if (document.readyState === "complete") register();
      else window.addEventListener("load", register, { once: true });
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

/* ─── Explications iPhone ─── */

function IosSteps({ onClose }: { onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="ios-install-t" className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-3 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 id="ios-install-t" className="text-lg font-bold">Installer BOBSPORT sur l&apos;iPhone</h2>
        <ol className="mt-4 space-y-3 text-sm">
          <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">1</span>
            <span>Dans Safari, touchez le bouton <strong>Partager</strong>
              <svg aria-label="(icône Partager)" className="mx-1 inline -mt-1" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M8 7l4-4 4 4" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
              en bas de l&apos;écran.</span></li>
          <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">2</span>
            <span>Choisissez <strong>Sur l&apos;écran d&apos;accueil</strong>.</span></li>
          <li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">3</span>
            <span>Touchez <strong>Ajouter</strong> : l&apos;icône BOBSPORT apparaît avec vos applications.</span></li>
        </ol>
        <button type="button" className="btn btn-dark mt-6 w-full" onClick={onClose}>J&apos;ai compris</button>
      </div>
    </div>
  );
}

/* ─── Bouton « Installer l'application » (pied de page, menu…) ─── */

export function InstallAppButton({ className = "" }: { className?: string }) {
  const mode = useInstallMode();
  const [ios, setIos] = useState(false);
  if (mode === "none") return null;
  return (
    <>
      <button type="button" className={className} onClick={() => (mode === "ios" ? setIos(true) : promptInstall())}>
        Installer l&apos;application
      </button>
      {ios && <IosSteps onClose={() => setIos(false)} />}
    </>
  );
}

/* ─── Proposition d'installation sur téléphone (une fois ; « Plus tard » = 30 jours de silence) ─── */

const LATER_KEY = "bobsport-installer-plus-tard";

export function InstallBanner() {
  const mode = useInstallMode();
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (mode === "none") { setShow(false); return; }
    let later = 0;
    try { later = Number(localStorage.getItem(LATER_KEY) ?? 0); } catch {}
    const mobile = window.matchMedia("(max-width: 900px) and (pointer: coarse)").matches;
    if (!mobile || Date.now() < later) return;
    // Après le choix des cookies, pour ne pas empiler deux messages, et après quelques secondes de visite
    const t = window.setInterval(() => { if (readConsent()) { setShow(true); window.clearInterval(t); } }, 1500);
    return () => window.clearInterval(t);
  }, [mode]);

  const later = () => {
    try { localStorage.setItem(LATER_KEY, String(Date.now() + 30 * 24 * 3600 * 1000)); } catch {}
    setShow(false);
  };

  if (!show) return ios ? <IosSteps onClose={() => { setIos(false); later(); }} /> : null;
  return (
    <>
      <div role="region" aria-label="Installer l'application" className="fixed inset-x-3 bottom-3 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink p-3 pr-4 text-white shadow-2xl [padding-bottom:max(.75rem,env(safe-area-inset-bottom))]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">L&apos;application BOBSPORT</p>
          <p className="text-xs text-white/70">Sur votre écran d&apos;accueil, en un geste.</p>
        </div>
        <button type="button" onClick={later} className="shrink-0 text-sm text-white/70 underline-offset-4 hover:underline">Plus tard</button>
        <button
          type="button"
          className="shrink-0 rounded-full bg-sun px-4 py-2 text-sm font-bold text-ink"
          onClick={async () => { if (mode === "ios") { setShow(false); setIos(true); } else { await promptInstall(); setShow(false); } }}
        >
          Installer
        </button>
      </div>
      {ios && <IosSteps onClose={() => { setIos(false); later(); }} />}
    </>
  );
}

/* ─── Page hors ligne ─── */

export function RetryButton() {
  return <button type="button" className="btn btn-dark" onClick={() => location.reload()}>Réessayer</button>;
}
