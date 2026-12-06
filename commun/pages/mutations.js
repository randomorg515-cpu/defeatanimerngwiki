"use strict";
function rendreTableMutations() {
  var faux = persoTest(), d0 = calc(faux, buildVide("")).dps;
  el("table-mutations").innerHTML = MUTATIONS.slice(1).map(function (m) {
    var b = buildVide(""); b.mut = m.id;
    var gain = calc(faux, b).dps / d0;
    return "<tr><td><b>" + esc(m.nom) + "</b>" + (m.fr && LANGUE === "fr" ? '<br><span class="aide">' + esc(m.fr) + "</span>" : "") + '</td><td class="num">' + fois(m.dmg) + "</td><td>" + esc(T(m.txt)) + "</td><td>" + esc(T(m.ou)) + "</td><td>" + esc(T(m.pour)) + '</td><td class="num">' + fois(gain) + "</td></tr>";
  }).join("");
}
function rendreMutationsPage() {
  rendreTableMutations();
  el("mut-mode").innerHTML = selectModeMut();
  el("tier-mutations").innerHTML = ["G", "S", "H"].map(function (g) {
    var l = PERSOS.filter(function (p) { var c = (p.mc || {})[etat.modeMut]; return c && c.o[0] === g; });
    return '<div class="tier-ligne"><b>' + esc(MUT[LETTRES_MUT[g]].nom) + ' <span class="aide">· ' + PL(l.length, N("{n} perso"), N("{n} persos")) + '</span></b><div class="chips">' + l.map(function (p) { return '<button type="button" class="chip" data-tester="' + esc(p.n) + '">' + esc(p.n) + "</button>"; }).join("") + "</div></div>";
  }).join("");
}
el("tier-mutations").addEventListener("click", function (e) {
  var t = e.target.closest("[data-tester]"); if (!t) return;
  testerPerso(t.getAttribute("data-tester"));
});

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreMutationsPage(); }
function surModeMut() { rendreMutationsPage(); }
