/*
 * Service worker BOBSPORT (application installable).
 * - Pages : toujours chargées depuis Internet (prix, stock et panier à jour). Sans connexion : page « Hors ligne ».
 *   Les pages ne sont jamais mises en cache, pour ne garder aucune donnée personnelle sur le téléphone.
 * - Fichiers du site (/_next/static) : en cache, ils ne changent jamais (leur nom change à chaque version).
 * - Images et logo : servis depuis le cache puis rafraîchis en arrière-plan (chargement rapide, moins de data).
 * - Admin, API, paiement : jamais touchés.
 * Changer VERSION force le nettoyage des anciens caches.
 */
const VERSION = "bobsport-v1";
const STATIC = `${VERSION}-static`;
const IMAGES = `${VERSION}-images`;
const OFFLINE = "/hors-ligne";
const PRECACHE = [OFFLINE, "/icons/icon-192.png", "/logo/bobsport-logo-256.png"];
const MAX_IMAGES = 120;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && /^\/(admin|api|paiement)(\/|$)/.test(url.pathname)) return;

  // Pages : réseau d'abord, page hors ligne en secours
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(async () => (await caches.match(OFFLINE)) || Response.error()));
    return;
  }

  // Fichiers du site, immuables
  if (sameOrigin && url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)); }
        return res;
      })),
    );
    return;
  }

  // Images (site, optimiseur Next et Cloudinary) : cache puis mise à jour en arrière-plan
  const isImage = req.destination === "image" &&
    (sameOrigin || url.hostname === "res.cloudinary.com");
  if (isImage) {
    event.respondWith(
      caches.open(IMAGES).then(async (cache) => {
        const hit = await cache.match(req);
        const network = fetch(req).then((res) => {
          if (res.ok || res.type === "opaque") { cache.put(req, res.clone()); trim(IMAGES, MAX_IMAGES); }
          return res;
        }).catch(() => hit);
        return hit || network;
      }),
    );
  }
});
