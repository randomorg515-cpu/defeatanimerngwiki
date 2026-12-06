"use strict";
/* ---------------- liens de partage + « Mes persos » sur toutes les pages ----------------
   Un build, une team ou une collection tient dans l'adresse de la page (après #), écrit en base64.
   Ouvrir le lien charge ce qu'il contient ; un bandeau permet de revenir à ce qu'on avait avant. */

function b64Encoder(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64Decoder(s) { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); }

/* build -> tableau court (seulement ce qui compte) ; tableau -> build vérifié par normaliser() */
function compacterBuild(b) {
  if (!b) return 0;
  var a = [b.perso, b.etoiles, b.mut, b.trait, [b.haut.set, b.haut.et, b.haut.main, b.haut.sub], [b.bas.set, b.bas.et, b.bas.main, b.bas.sub], b.special || ""];
  var o = b.opts && Object.keys(b.opts).length ? b.opts : 0;
  var l = b.libre || {}, ba = b.base || {};
  var cr = l.dmg || l.spd || l.cc || l.cd || ba.dmg || ba.spa ? [l.dmg || 0, l.spd || 0, l.cc || 0, l.cd || 0, ba.dmg || "", ba.spa || ""] : 0;
  var so = b.soutiens && Object.keys(b.soutiens).length ? b.soutiens : 0;
  if (o || cr || so) a.push(o, cr, so);
  return a;
}
function deplierBuild(a) {
  if (!Array.isArray(a) || typeof a[0] !== "string") return null;
  var h = a[4] || [], s = a[5] || [], cr = a[8] || [];
  return normaliser({
    perso: a[0], etoiles: a[1], mut: a[2], trait: a[3],
    haut: { set: h[0], et: h[1], main: h[2], sub: h[3] }, bas: { set: s[0], et: s[1], main: s[2], sub: s[3] },
    special: a[6], opts: a[7] || {}, libre: { dmg: cr[0], spd: cr[1], cc: cr[2], cd: cr[3] }, base: { dmg: cr[4] || "", spa: cr[5] || "" }, soutiens: a[9] || {}
  });
}
/* collection -> « Nom~étoiles mutation trait » (un caractère chacun, en base 36 : 10★ = « a » ; mutation et trait : leur place
   dans la liste du site). Un perso qu'on a plusieurs fois revient plusieurs fois. */
function compacterCollection(c) {
  var ids = function (l) { return l.map(function (x) { return x.id; }); }, mu = ids(MUTATIONS), tr = ids(TRAITS);
  return Object.keys(c).sort().map(function (n) {
    return [c[n]].concat(c[n].x || []).map(function (x) {
      return n + "~" + (x.e | 0).toString(36) + Math.max(0, mu.indexOf(x.m)).toString(36) + Math.max(0, tr.indexOf(x.t)).toString(36);
    }).join("|");
  }).join("|");
}
/* ajoute un exemplaire à une collection (le premier, ou un de plus) */
function ajouterExemplaire(c, nom, x) {
  if (!c[nom]) { c[nom] = x; return; }
  c[nom].x = c[nom].x || [];
  if (c[nom].x.length < MAX_EXEMPLAIRES - 1) c[nom].x.push(x);
}
/* une mutation ou un trait écrit par son nom du jeu (« Genius », « Instinct ») ou son id -> l'id du site */
function idDepuisNom(liste, v) {
  v = String(v || "").trim().toLowerCase(); if (!v) return "none";
  var x = liste.filter(function (o) { return o.id === v || String(o.nom).toLowerCase() === v; })[0];
  return x ? x.id : "none";
}
/* deux écritures : la courte du site (« Nom~e m t|… »), ou du JSON { v: 2, u: [[nom du jeu, étoiles, mutation, trait], …] }
   avec les noms du jeu (une liste faite ailleurs que sur le site). Renvoie { c: collection, inconnus: persos pas sur le site }. */
function deplierCollection(s) {
  var c = {}, inconnus = 0;
  s = String(s || "");
  if (s.charAt(0) === "{") {
    var j = null; try { j = JSON.parse(s); } catch (e) { j = null; }
    ((j && Array.isArray(j.u)) ? j.u : []).forEach(function (u) {
      if (!Array.isArray(u)) return;
      var nom = PAR_NOM[u[0]] ? u[0] : ANCIENS_NOMS[u[0]];
      if (!nom || !PAR_NOM[nom]) { inconnus++; return; }
      ajouterExemplaire(c, nom, { e: +u[1] || 0, m: idDepuisNom(MUTATIONS, u[2]), t: idDepuisNom(TRAITS, u[3]) });
    });
  } else {
    s.split("|").forEach(function (x) {
      var m = x.match(/^(.+)~([0-9a-z])([0-9a-z])([0-9a-z])$/); if (!m) return;
      var mu = MUTATIONS[parseInt(m[3], 36)], tr = TRAITS[parseInt(m[4], 36)];
      ajouterExemplaire(c, m[1], { e: parseInt(m[2], 36), m: mu ? mu.id : "none", t: tr ? tr.id : "none" });
    });
  }
  return { c: collectionValide(c), inconnus: inconnus };
}

function adressePartage(fichier, cle, valeur) { return location.href.split("#")[0].replace(/[^/]*$/, "") + fichier + "#" + cle + "=" + valeur; }
function lienBuild(b) { return adressePartage("index.html", "build", b64Encoder(JSON.stringify(compacterBuild(b)))); }
function lienTeam(mode, team) { return adressePartage("team.html", "team", b64Encoder(JSON.stringify({ m: mode, t: team.map(compacterBuild) }))); }
function lienCollection() { return adressePartage("collection.html", "collection", b64Encoder(compacterCollection(etat.collection))); }

/* copie le lien ; si le navigateur refuse, on l'affiche pour une copie à la main */
function copierLien(url, bouton) {
  function fait() {
    if (!bouton) return;
    if (!bouton.getAttribute("data-texte")) bouton.setAttribute("data-texte", bouton.textContent);
    bouton.textContent = T("Lien copié !");
    clearTimeout(bouton._minuteur);
    bouton._minuteur = setTimeout(function () { bouton.textContent = bouton.getAttribute("data-texte"); }, 1800);
  }
  function aLaMain() { window.prompt(T("Copie ce lien :"), url); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(fait, aLaMain); else aLaMain();
}

/* bandeau en haut de la page : texte + boutons [texte, action] */
function montrerBandeau(texte, boutons) {
  var vieux = el("bandeau-lien"); if (vieux) vieux.remove();
  var d = document.createElement("div");
  d.className = "bandeau"; d.id = "bandeau-lien"; d.setAttribute("role", "status");
  d.innerHTML = "<p>" + texte + '</p><div class="ligne-btn">' + boutons.map(function (b, i) { return '<button type="button" class="btn petit' + (i === 0 ? " prim" : "") + '" data-bandeau="' + i + '">' + esc(b[0]) + "</button>"; }).join("") + "</div>";
  d.addEventListener("click", function (e) {
    var b = e.target.closest("[data-bandeau]"); if (!b) return;
    var f = boutons[+b.getAttribute("data-bandeau")][1];
    d.remove();
    if (f) f();
  });
  var main = document.querySelector("main"); main.insertBefore(d, main.firstChild);
}
function rafraichirPage() { if (typeof rendreCettePage === "function") rendreCettePage(); }

/* lit l'adresse au chargement (appelé par 9_demarrage.js avant le rendu de la page) */
function lireLienPartage() {
  var m = (location.hash || "").match(/^#(build|team|collection)=([A-Za-z0-9_-]+)$/);
  if (!m) return;
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* adresse gardée */ }
  appliquerLien(m[1], m[2]);
}
/* « Importer un lien » : un lien du site collé à la main (liste, team ou build). Renvoie false si ce n'en est pas un. */
function importerLien(texte) {
  var m = String(texte || "").trim().match(/#(build|team|collection)=([A-Za-z0-9_-]+)/);
  if (!m) return false;
  appliquerLien(m[1], m[2], true);
  rafraichirPage();
  window.scrollTo({ top: 0, behavior: "smooth" });
  return true;
}
/* charge ce que contient un lien ; importe : collé dans « Importer un lien » (la page est déjà affichée) */
function appliquerLien(type, code, importe) {
  var brut;
  try { brut = b64Decoder(code); } catch (e) { montrerBandeau(esc(T("Ce lien est abîmé : il manque un morceau. Demande-le à nouveau.")), [[T("OK")]]); return; }
  if (type === "build") {
    var b = null; try { b = deplierBuild(JSON.parse(brut)); } catch (e) { b = null; }
    if (!b) { montrerBandeau(esc(T("Ce lien est abîmé : il manque un morceau. Demande-le à nouveau.")), [[T("OK")]]); return; }
    var avant = etat.build;
    etat.build = b; ecrire();
    var boutonsBuild = [[T("OK")], [T("Remettre mon build"), function () { etat.build = avant; ecrire(); rafraichirPage(); }]];
    if (importe && !/index\.html$|\/$/.test(location.pathname)) boutonsBuild.unshift([T("Ouvrir le simulateur"), function () { location.href = "index.html"; }]);
    montrerBandeau(esc(T("Build reçu par lien : {nom}.", { nom: b.perso })), boutonsBuild);
  } else if (type === "team") {
    var x = null; try { x = JSON.parse(brut); } catch (e) { x = null; }
    if (!x || !MODE[x.m] || !Array.isArray(x.t)) { montrerBandeau(esc(T("Ce lien est abîmé : il manque un morceau. Demande-le à nouveau.")), [[T("OK")]]); return; }
    var ancienne = (etat.teams[x.m] || []).slice(), modeAvant = etat.modeTeam;
    etat.teams[x.m] = x.t.slice(0, 10).map(function (a) { return a ? deplierBuild(a) : null; });
    etat.modeTeam = x.m; ecrire();
    var nb = etat.teams[x.m].filter(Boolean).length;
    var boutonsTeam = [[T("OK")], [T("Remettre ma team"), function () { etat.teams[x.m] = ancienne; etat.modeTeam = modeAvant; ecrire(); rafraichirPage(); }]];
    if (importe && !/team\.html$/.test(location.pathname)) boutonsTeam.unshift([T("Ouvrir le créateur de team"), function () { location.href = "team.html"; }]);
    montrerBandeau(esc(T("Team reçue par lien ({mode}, {n} persos). Elle remplace ta team de ce mode.", { mode: T(MODE[x.m].nom), n: nb })), boutonsTeam);
  } else {
    var d = deplierCollection(brut), c = d.c, n = Object.keys(c).length;
    if (!n) { montrerBandeau(esc(T("Ce lien est abîmé : il manque un morceau. Demande-le à nouveau.")), [[T("OK")]]); return; }
    var nbEx = Object.keys(c).reduce(function (s, k) { return s + 1 + (c[k].x || []).length; }, 0);
    var txt = T("Ce lien contient une liste de {n} persos. Elle remplacera ta liste ({m} persos).", { n: n, m: nbMesPersos() });
    if (nbEx > n) txt += " " + T("Avec les doubles : {n} exemplaires.", { n: nbEx });
    if (d.inconnus) txt += " " + PL(d.inconnus, N("{n} perso du lien n'est pas sur le site : il est ignoré."), N("{n} persos du lien ne sont pas sur le site : ils sont ignorés."));
    montrerBandeau(esc(txt), [
      [T("Prendre cette liste"), function () { etat.collection = c; ecrire(); rafraichirPage(); }],
      [T("Non merci")]
    ]);
  }
}

/* « Je l'ai » depuis la fiche d'un perso : ajoute ou enlève le perso de Mes persos */
function basculerJeLAi(nom) {
  if (!PAR_NOM[nom]) return;
  if (etat.collection[nom]) delete etat.collection[nom];
  else etat.collection[nom] = { e: 0, m: "none", t: "none" };
  ecrire();
  if (typeof surCollection === "function") surCollection();
}
