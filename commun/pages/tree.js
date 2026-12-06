"use strict";
/* ---------------- arbre de compétences ---------------- */
var GROUPES_ARBRE = [["Arbre", N("Arbre principal"), N("Payé en or (¥).")], ["Loot", "Loot", N("S'ouvre avec « Loot » dans l'arbre principal. Payé en or.")], ["Player", "Player", N("S'ouvre avec « Player » dans l'arbre principal. Payé en or.")], ["Prestige", N("Arbre de prestige"), N("S'ouvre avec « Timers » dans l'arbre principal. Payé en points de prestige.")]];
var NOEUDS_DPS = { UnitDamageLv: N("compte dans le DPS"), UnitCritChanceLv: N("compte dans le DPS"), PlacementSlotLv: N("taille de la team normale") };
function valArbre(x) {
  var m, t = String(x == null ? "" : x);
  if (t === "Gratuit") return T("Gratuit");
  if ((m = t.match(/^Niveau (\d+)$/))) return T("Niveau {n}", { n: m[1] });
  if ((m = t.match(/^(\d+) points$/))) return T("{n} points", { n: m[1] });
  return decTexte(t);
}
function rendreArbre() {
  el("arbre-groupes").innerHTML = GROUPES_ARBRE.map(function (g) {
    var noeuds = JEU.arbre.filter(function (x) { return x.groupe === g[0]; });
    return '<div class="section"><h3>' + esc(T(g[1])) + ' <span class="aide">· ' + PL(noeuds.length, N("{n} amélioration"), N("{n} améliorations")) + "</span></h3><p>" + esc(T(g[2])) + '</p><div class="tableau"><table><thead><tr><th>' + T("Amélioration") + "</th><th>" + T("Ce que ça fait") + "</th><th>" + T("Niveaux") + "</th><th>" + T("Au départ → au max") + "</th><th>" + T("Coût total") + "</th></tr></thead><tbody>" +
      noeuds.map(function (x) {
        var niv = x.infini ? "∞" : String(x.max);
        var vals = x.infini ? esc(T(x.detail)) + '<br><span class="aide">' + esc(T("Il faut : {x}", { x: T(x.requis) })) + "</span>" : esc(valArbre(x.depart)) + " → <b>" + esc(valArbre(x.niveaux[x.niveaux.length - 1].v)) + "</b>";
        var detail = x.infini ? "" : '<details class="noeud-niveaux"><summary class="aide">' + T("Voir chaque niveau") + "</summary><table><tbody>" + x.niveaux.map(function (l) { return "<tr><td>" + T("Niv. {n}", { n: l.n }) + "</td><td>" + esc(valArbre(l.v)) + "</td><td>" + esc(valArbre(l.p)) + "</td></tr>"; }).join("") + "</tbody></table>" + (x.detail ? '<p class="aide">' + esc(T(x.detail)) + "</p>" : "") + "</details>";
        return "<tr><td><b>" + esc(x.nom) + "</b>" + (NOEUDS_DPS[x.id] ? '<br><span class="noeud-dps">' + T(NOEUDS_DPS[x.id]) + "</span>" : "") + "</td><td>" + esc(T(x.effet)) + detail + '</td><td class="num">' + niv + "</td><td>" + vals + '</td><td class="num">' + (x.infini ? "—" : esc(valArbre(x.total))) + "</td></tr>";
      }).join("") + "</tbody></table></div></div>";
  }).join("");
}
function rendreNiveauxArbre() {
  [["arbre-dmg", etat.nivDmg], ["arbre-cc", etat.nivCc], ["arbre-slot", etat.nivSlot]].forEach(function (x) { if (document.activeElement !== el(x[0])) el(x[0]).value = x[1]; });
}
function majNiveaux() {
  etat.nivDmg = niveau(el("arbre-dmg").value, 10, etat.nivDmg);
  etat.nivCc = niveau(el("arbre-cc").value, 5, etat.nivCc);
  etat.nivSlot = Math.max(2, niveau(el("arbre-slot").value, 10, etat.nivSlot));
  cacheMax = null; cacheClasse = {};
  ecrire();
}
["arbre-dmg", "arbre-cc", "arbre-slot"].forEach(function (id) {
  el(id).addEventListener("input", majNiveaux);
  el(id).addEventListener("change", rendreNiveauxArbre);
});

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreArbre(); rendreNiveauxArbre(); }
