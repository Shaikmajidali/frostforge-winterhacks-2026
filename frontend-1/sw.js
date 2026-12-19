/**
 * sw.js: service worker. Makes the app open instantly and show a friendly page when offline.
 * Only files from this site are cached. API calls and map embeds always go to the network.
 */
"use strict";

const VERSION = "gph-v9";
const SHELL = [
  "./", "index.html", "signin.html", "signup.html", "groups.html", "joined.html", "nomatch.html",
  "santa.html", "offline.html", "style.css", "common.js", "auth.js", "index.js", "groups.js", "joined.js",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => Promise.all(SHELL.map(url => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // API Gateway, maps and fonts: network only

  // Pages: try the network first so updates show up, fall back to the saved copy, then the offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(VERSION).then(cache => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request, {ignoreSearch: true}).then(hit => hit || caches.match("offline.html")))
    );
    return;
  }

  // Scripts, styles and icons: serve the saved copy fast and refresh it in the background.
  event.respondWith(
    caches.match(request, {ignoreSearch: true}).then(hit => {
      const refresh = fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => hit);
      return hit || refresh;
    })
  );
});
