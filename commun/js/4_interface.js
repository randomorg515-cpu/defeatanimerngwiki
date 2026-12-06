"use strict";
/* ---------------- format ---------------- */
function fmt(n) {
  if (!isFinite(n) || n <= 0) return "0";
  // même écriture que le jeu : 1 chiffre après la virgule, coupé (pas arrondi) : 5 598 000 -> 5.5M, 6 098 000 -> 6M
  var u = [[1e15, "Qa"], [1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]];
  for (var i = 0; i < u.length; i++) { if (n >= u[i][0]) { var v = Math.floor(n / u[i][0] * 10 + 1e-9) / 10; return (v === Math.floor(v) ? String(v) : v.toFixed(1)) + u[i][1]; } }
  return String(Math.floor(n));
}
function fois(x) { return "×" + dec(Math.round(x * 100) / 100); }
function pct(x) { return dec(Math.round(x * 10) / 10) + signePct(); }
function secondes(x) { return dec(x) + " s"; }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function el(id) { return document.getElementById(id); }
function rarChip(r) {
  if (!r) return "";
  var c = { Common: "--r-common", Uncommon: "--r-uncommon", Rare: "--r-rare", Epic: "--r-epic", Legendary: "--r-legendary", Mythic: "--r-mythic", Secret: "--r-secret", Divine: "--r-divine", Cosmic: "--r-cosmic", Limited: "--r-limited", Champion: "--r-champion", Exclusive: "--r-exclusive" }[r] || "--r-other";
  return '<span class="chip rar" style="--c: var(' + c + ')">' + esc(T(r)) + "</span>";
}
function typeChip(ca) { return ca === "P" ? '<span class="chip P">' + T("Physique") + "</span>" : ca === "M" ? '<span class="chip M">' + T("Magique") + "</span>" : '<span class="chip">' + T("Physique ou Magique") + "</span>"; }
function elChip(p) { return p.el ? '<span class="chip">' + esc(p.el) + "</span>" : ""; }
function sourceChip(p) { var t = T(SOURCES[p.so] || p.so || ""); return (t ? '<span class="chip">' + esc(t) + "</span>" : "") + (p.di === "plus" && p.so !== "plus" ? '<span class="chip plus">' + T("Plus obtenable") + "</span>" : ""); }
function condSyn(c) { var m = String(c || "").match(/^(\d+) persos (.+) différents$/); return m ? T("{n} persos {tag} différents", { n: m[1], tag: m[2] }) : T(c); }
/* textes du jeu (en anglais) traduits en français, ligne par ligne : seulement pour la version française */
var JEU_FR = window.JEU_FR || {};
function texteJeu(x) {
  if (LANGUE !== "fr" || !x) return x;
  return String(x).split("\n").map(function (l) { var t = l.trim(); return JEU_FR[t] ? l.replace(t, JEU_FR[t]) : l; }).join("\n");
}
var TAGS_KIT = { "CAPACITÉ": N("CAPACITÉ"), "PASSIF": N("PASSIF"), "PASSIF 3★": N("PASSIF 3★") };
function kitHtml(k) {
  if (!k) return '<p class="aide">' + T("Pas de capacité écrite dans le jeu.") + "</p>";
  return k.split(/\n\s*\n/).map(function (bloc) {
    var h = esc(texteJeu(bloc.trim())).replace(/\n/g, "<br>");
    h = h.replace(/^\[([^\]]{2,40})\]\s*-?\s*/, function (_, t) { return '<span class="tag' + (/★|star/i.test(t) ? " etoile" : "") + '">' + (TAGS_KIT[t] ? T(TAGS_KIT[t]) : t) + "</span> "; });
    h = h.replace(/\(recharge ([\d.]+) s\)/, function (_, v) { return T("(recharge {v} s)", { v: dec(v) }); });
    h = h.replace(/^((?:Synerg(?:y|ie)|Bond|Lien)[^|]*\|)/, '<span class="tag">$1</span> ');
    return h ? "<p>" + h + "</p>" : "";
  }).join("");
}

/* ---------------- classement (DPS max) ---------------- */
var cacheMax = null;
function dpsMax(p) { if (!cacheMax) { cacheMax = {}; PERSOS.forEach(function (q) { cacheMax[q.n] = calc(q, buildMax(q.n)).dps; }); } return cacheMax[p.n]; }
function rangPourBuild(p, b) {
  var mien = calc(p, b).dps, devant = 0, total = 0;
  PERSOS.forEach(function (q) {
    if (!(q.d > 0)) return;
    total++;
    if (q.n === p.n) return;
    var bq = normaliser(Object.assign({}, b, { perso: q.n, special: "", base: { dmg: "", spa: "" } }));
    if (calc(q, bq).dps > mien) devant++;
  });
  return { rang: devant + 1, total: total };
}



function conseilSet(p) { return p.se === "exclu" ? T("Son accessoire spécial") : p.se === "egg" ? T("Egg (pour évoluer)") : p.se === "type" ? T("Union ou Emperor selon son type") : (SET[p.se] ? SET[p.se].nom : ""); }
function pctChance(x) { return x ? dec(x) + signePct() : "—"; }
function effetsTrait(t) {
  var l = [];
  if (t.dmg) l.push(T("+{v} % dégâts", { v: t.dmg }));
  if (t.spd) l.push(T("−{v} % de temps entre 2 attaques", { v: Math.abs(t.spd) }));
  if (t.cc) l.push(T("+{v} % chance crit", { v: t.cc }));
  if (t.cd) l.push(T("+{v} % dégâts crit", { v: t.cd }));
  if (t.acd) l.push(T("−{v} % recharge de la capacité", { v: t.acd }));
  return l.join(" · ");
}
function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
var ORDRE_RARETES = ["Cosmic", "Divine", "Secret", "Mythic", "Legendary", "Epic", "Rare", "Uncommon", "Common", "Limited", "Champion", "Exclusive", N("Autres")];

/* ---------------- rôles : tier list meta et contrôles (CC) ----------------
   p.tl : lignes de la tier list « Update 13 » du Trello officiel ; p.ctl : [type, zone, source] lus dans les capacités ; p.cs : force du contrôle (1 à 10). */
var TIERS_META = [["dps", N("Meta DPS")], ["subdps", N("Sous-meta DPS")], ["tour", N("Meta Tour infinie")], ["raid", N("Meta Raids")], ["support", N("Meta Support")], ["cc", N("Meta CC")]];
var TIER_NOM = {}; TIERS_META.forEach(function (t) { TIER_NOM[t[0]] = t[1]; });
var CC_TYPE = { stun: N("Stun"), slow: N("Slow"), recul: N("Recul"), copie: N("Copie") };
var CC_ZONE = { carte: N("toute la carte"), zone: N("zone"), cible: N("1 cible") };
var CC_SOURCE = { cap: N("capacité"), att: N("attaques"), syn: N("synergie"), "3e": "3★" };
function ccTexte(e) { return [T(CC_TYPE[e[0]]), e[1] ? T(CC_ZONE[e[1]]) : "", T(CC_SOURCE[e[2]])].filter(Boolean).join(" · "); }
function chipsRoles(p) {
  return (p.tl || []).map(function (t) { return '<span class="chip meta">' + esc(T(TIER_NOM[t])) + "</span>"; }).join("") +
    (p.ctl || []).map(function (e) { return '<span class="chip cc ' + e[0] + '">' + esc(ccTexte(e)) + "</span>"; }).join("");
}
function aCC(p, t) { return (p.ctl || []).some(function (e) { return e[0] === t; }); }
function aTier(p, t) { return (p.tl || []).indexOf(t) >= 0; }

/* ---------------- aller au simulateur (depuis n'importe quelle page) ----------------
   Le build est gardé dans le navigateur (localStorage) : la page du simulateur le reprend. */
function allerAuSimulateur(b) {
  if (!b) return;
  etat.build = b; ecrire();
  if (typeof rendreTout === "function" && el("vue-simulateur")) { rendreTout(); window.scrollTo(0, 0); }
  else location.href = "index.html";
}
/* « Tester ce perso » : garde le build en cours (étoiles, mutation, trait, accessoires) et change seulement le perso */
function testerPerso(nom) {
  var p = PAR_NOM[nom]; if (!p) return;
  var b = normaliser(Object.assign({}, etat.build || buildVide(nom), { perso: nom, base: { dmg: "", spa: "" } }));
  if (!specialDe(p, b.special)) b.special = "";
  allerAuSimulateur(b);
}

/* nombres et durées écrits comme dans la langue de la page */
function nb(x) { return Number(x).toLocaleString(LOCALES[LANGUE]); }
function duree(s) {
  s = +s || 0;
  if (s >= 86400 && s % 86400 === 0) return PL(s / 86400, N("{n} jour"), N("{n} jours"));
  if (s >= 3600 && s % 3600 === 0) return T("{n} h", { n: s / 3600 });
  if (s >= 3600) return T("{n} h", { n: dec(Math.round(s / 360) / 10) });
  if (s >= 60) return T("{n} min", { n: dec(Math.round(s / 6) / 10) });
  return secondes(s);
}
