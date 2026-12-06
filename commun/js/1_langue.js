"use strict";
/* ---------------- langues ----------------
   Chaque langue a son dossier (fr/, en/, es/, br/, pt/, de/, ru/). Le texte fixe des pages y est déjà traduit.
   Le fichier textes.js du dossier donne TRAD = { "texte français": "traduction" } pour les textes faits par le code.
   T() traduit un texte (avec des {trous} à remplir), N() marque un texte de données à traduire. */
var LANGUES = [["fr", "FR", "Français"], ["en", "EN", "English"], ["es", "ES", "Español"], ["br", "BR", "Português (Brasil)"], ["pt", "PT", "Português (Portugal)"], ["de", "DE", "Deutsch"], ["ru", "RU", "Русский"]];
var LOCALES = { fr: "fr-FR", en: "en-US", es: "es-ES", br: "pt-BR", pt: "pt-PT", de: "de-DE", ru: "ru-RU" };
var CLE_LANGUE = "dar-langue";
var TRAD = window.TRAD || {};
function langueValide(l) { l = String(l || "").slice(0, 2).toLowerCase(); return LANGUES.some(function (x) { return x[0] === l; }) ? l : ""; }
var LANGUE = langueValide(document.documentElement.getAttribute("data-langue")) || "fr";
function blanc(x) { return String(x).replace(/\s+/g, " ").trim(); }
function N(x) { return x; }
function T(x, v) {
  var r = x == null ? "" : String(x);
  if (LANGUE !== "fr" && r) { var t = TRAD[blanc(r)]; if (t) r = t; }
  if (v) r = r.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(v, k) ? v[k] : m; });
  return r;
}
/* pluriel : le russe a 3 formes, écrites « un|deux à quatre|cinq et plus » dans sa traduction */
function PL(n, un, plusieurs) {
  var r = T((LANGUE === "fr" ? n <= 1 : n === 1) ? un : plusieurs, { n: n });
  if (r.indexOf("|") < 0) return r;
  var f = r.split("|"), k;
  if (LANGUE === "ru") k = n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2;
  else k = n === 1 ? 0 : f.length - 1;
  return f[Math.min(k, f.length - 1)];
}
function dec(x) { return LANGUE === "en" ? String(x) : String(x).replace(".", ","); }
function decTexte(x) { return LANGUE === "en" ? String(x).replace(/(\d),(\d)/g, "$1.$2") : String(x); }
function signePct() { return /^(fr|es|de|ru)$/.test(LANGUE) ? " %" : "%"; }
function dp() { return LANGUE === "fr" ? " : " : ": "; }
function ordinal(n) {
  if (LANGUE === "fr") return n === 1 ? "1er" : n + "e";
  if (LANGUE === "en") { var d = n % 100; return n + (d >= 11 && d <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] || "th")); }
  if (LANGUE === "de") return String(n);
  if (LANGUE === "ru") return n + "-е";
  if (LANGUE === "br") return n + "º";
  return n + ".º";
}
