"use strict";

const prefix = `times-ten:${self.registration.scope}:`;
const cacheName = prefix + "1";
const home = new URL("index.html", self.registration.scope).href;
const offlineAssets = ["manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"]
  .map((file) => new URL(file, self.registration.scope).href);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll([home, ...offlineAssets])));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((name) => name.startsWith(prefix) && name !== cacheName)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  if (request.mode === "navigate" &&
      (url.href === self.registration.scope || url.href === home)) {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(home)) ?? Response.error();
    }));
    return;
  }
  if (offlineAssets.includes(url.href)) {
    event.respondWith(caches.open(cacheName).then(async (cache) =>
      (await cache.match(url.href)) ?? fetch(request)));
  }
});
