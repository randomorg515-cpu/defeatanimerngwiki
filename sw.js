/* Le site s'ouvre aussi sans internet (après une première visite).
   Toujours le réseau d'abord, pour avoir la dernière version ; le cache seulement quand le réseau ne répond pas.
   construire.py remplit VERSION (change à chaque nouvelle version du site) et BASE (fichiers gardés dès l'installation). */
"use strict";
var CACHE = "dar-431e3a67f147";
var BASE = ["./", "index.html", "manifest.webmanifest", "commun/icone-180.png", "commun/icone-192.png", "commun/icone-512.png", "commun/icone-maskable-512.png", "commun/style.css", "commun/js/1_langue.js", "commun/js/2_regles.js", "commun/js/3_calcul.js", "commun/js/4_interface.js", "commun/js/5_fiche.js", "commun/js/6_boosts.js", "commun/js/7_partage.js", "commun/js/8_recherche.js", "commun/js/8_team.js", "commun/js/9_demarrage.js", "commun/pages/boutiques.js", "commun/pages/collection.js", "commun/pages/gameplay.js", "commun/pages/gear.js", "commun/pages/index.js", "commun/pages/mutations.js", "commun/pages/news.js", "commun/pages/prestige.js", "commun/pages/team.js", "commun/pages/tierlist.js", "commun/pages/tiers.js", "commun/pages/traits.js", "commun/pages/tree.js", "commun/pages/units.js", "commun/pages/valeurs.js", "commun/pages/world.js", "donnees/jeu.js", "donnees/persos.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(BASE.map(function (u) { return c.add(u).catch(function () { /* fichier pas trouvé : on continue */ }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k.indexOf("dar-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* une page demande de garder les autres pages de sa langue (pour les ouvrir sans internet) */
self.addEventListener("message", function (e) {
  var d = e.data || {};
  if (d.type !== "garder" || !Array.isArray(d.urls)) return;
  var urls = d.urls.filter(function (u) { try { return new URL(u).origin === self.location.origin; } catch (x) { return false; } }).slice(0, 40);
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(urls.map(function (u) { return c.match(u, { ignoreSearch: true }).then(function (r) { return r || c.add(u).catch(function () { /* hors ligne */ }); }); }));
  }));
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(function (rep) {
    if (rep && rep.ok && rep.type === "basic") { var copie = rep.clone(); caches.open(CACHE).then(function (c) { return c.put(r, copie); }); }
    return rep;
  }).catch(function () {
    return caches.match(r, { ignoreSearch: true }).then(function (m) {
      if (m) return m;
      if (r.mode !== "navigate") return Response.error();
      // page jamais ouverte : la page d'accueil de la même langue si on l'a
      return caches.match(new URL("index.html", r.url).href, { ignoreSearch: true }).then(function (x) {
        return x || new Response("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><p style='font:16px system-ui;padding:24px'>Pas de connexion internet. / No internet connection.</p>", { headers: { "Content-Type": "text/html; charset=utf-8" } });
      });
    });
  }));
});
