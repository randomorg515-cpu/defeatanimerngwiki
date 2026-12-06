"use strict";
/* ---------------- démarrage : chargé en dernier, après le fichier de la page ----------------
   Chaque page (pages/<nom>.js) donne sa fonction rendreCettePage(). */
function meilleurPerso() { var m = PERSOS[0]; PERSOS.forEach(function (p) { if (dpsMax(p) > dpsMax(m)) m = p; }); return m.n; }
etat.build = normaliser(sauve.build) || buildMax(meilleurPerso());

/* ---------------- langue : le menu ouvre la même page dans le dossier de l'autre langue ---------------- */
function pageCourante() { return location.pathname.split("/").pop() || "index.html"; }
function rendreLangues() {
  el("langue-code").textContent = LANGUE.toUpperCase();
  el("langue-menu").innerHTML = LANGUES.map(function (l) { return '<button type="button" data-langue="' + l[0] + '" lang="' + LOCALES[l[0]] + '" aria-pressed="' + (l[0] === LANGUE) + '"><span>' + l[2] + "</span><small>" + l[1] + "</small></button>"; }).join("");
}
function changerLangue(l) {
  l = langueValide(l); if (!l) return;
  try { localStorage.setItem(CLE_LANGUE, l); } catch (e) { /* stockage bloqué */ }
  if (l !== LANGUE) location.href = "../" + l + "/" + pageCourante() + location.hash;
}
function fermerLangue(focus) { el("langue").open = false; if (focus) el("langue").querySelector("summary").focus(); }
el("langue-menu").addEventListener("click", function (e) { var b = e.target.closest("[data-langue]"); if (!b) return; fermerLangue(true); changerLangue(b.getAttribute("data-langue")); });
document.addEventListener("click", function (e) { if (el("langue").open && !el("langue").contains(e.target)) fermerLangue(false); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && el("langue").open) fermerLangue(true); });

/* ---------------- menus déroulants de l'en-tête (Outils, Persos, Objets, Monde, Progression) ---------------- */
function fermerMenus(sauf) {
  document.querySelectorAll(".menu-groupe.ouvert").forEach(function (g) { if (g !== sauf) { g.classList.remove("ouvert"); g.querySelector(".menu-btn").setAttribute("aria-expanded", "false"); } });
}
document.querySelectorAll(".menu-groupe").forEach(function (g) {
  var b = g.querySelector(".menu-btn");
  b.addEventListener("click", function () {
    var ouvrir = !g.classList.contains("ouvert");
    fermerMenus(g); g.classList.toggle("ouvert", ouvrir); b.setAttribute("aria-expanded", String(ouvrir));
    if (ouvrir && el("langue").open) fermerLangue(false);
  });
  // à la souris : un seul menu ouvert à la fois
  g.addEventListener("mouseenter", function () { if (window.matchMedia("(hover: hover)").matches) fermerMenus(g); });
  // un lien vers la même page (#zones…) : on referme le menu
  g.querySelector(".menu-liste").addEventListener("click", function (e) { if (e.target.closest("a")) fermerMenus(null); });
});
document.addEventListener("click", function (e) { if (!e.target.closest(".menu-groupe")) fermerMenus(null); });
el("langue").addEventListener("toggle", function () { if (el("langue").open) fermerMenus(null); });
document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  var g = document.querySelector(".menu-groupe.ouvert"); if (!g) return;
  fermerMenus(null); g.querySelector(".menu-btn").focus();
});

/* une fiche de perso peut s'ouvrir par l'adresse : page.html#perso=Nom */
function ficheDepuisAdresse() {
  var m = (location.hash || "").match(/^#perso=(.+)$/);
  if (m) { var nom = decodeURIComponent(m[1]); if (PAR_NOM[nom]) ouvrirFiche(nom); }
}
window.addEventListener("hashchange", ficheDepuisAdresse);

/* ---------------- appli : le site s'installe sur l'écran d'accueil et s'ouvre sans internet (../sw.js) ---------------- */
var invitationInstall = null;
window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); invitationInstall = e; el("btn-installer").hidden = false; });
window.addEventListener("appinstalled", function () { invitationInstall = null; el("btn-installer").hidden = true; });
el("btn-installer").addEventListener("click", function () {
  if (!invitationInstall) return;
  invitationInstall.prompt();
  invitationInstall.userChoice.then(function () { invitationInstall = null; el("btn-installer").hidden = true; }, function () { /* refusé */ });
});
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("../sw.js").then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      // garde aussi les autres pages de cette langue, pour les ouvrir sans internet
      var dossier = location.href.split("#")[0].split("?")[0].replace(/[^/]*$/, "");
      var urls = Array.prototype.map.call(document.querySelectorAll(".onglets a"), function (a) { return dossier + a.getAttribute("href"); });
      urls.push(dossier + (LANGUE === "fr" ? "jeu_fr.js" : "textes.js"));
      if (reg.active) reg.active.postMessage({ type: "garder", urls: urls });
    }).catch(function () { /* pas d'appli : le site marche quand même */ });
  });
}

rendreLangues();
lireLienPartage(); // un lien de partage (#build=, #team=, #collection=) charge son contenu avant le rendu
if (typeof rendreCettePage === "function") rendreCettePage();
ficheDepuisAdresse();
window.__simDAR = Object.assign(window.__simDAR || {}, { T: T, langue: function () { return LANGUE; }, TRAD: TRAD, calc: calc, buildMax: buildMax, PAR_NOM: PAR_NOM, PERSOS: PERSOS, normaliser: normaliser, etat: etat, MUT: MUT, TR: TR, SET: SET, dpsNu: dpsNu, dpsMax: dpsMax, JEU: JEU, changerLangue: changerLangue });
