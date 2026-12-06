"use strict";
/* ---------------- prestiges ---------------- */
var COULEURS_RANG = { Unranked: "#8a8fa8", Bronze: "#b0703c", Silver: "#8f9bb0", Gold: "#d4a017", Platinum: "#22a39a", Diamond: "#4f8ff7", Master: "#a855f7", Grandmaster: "#ef4444", Challenger: "#f59e0b" };
function rangChip(r) { var t = r.split(" ")[0]; return '<span class="rang-chip" style="--c:' + (COULEURS_RANG[t] || "#8a8fa8") + '">' + esc(r) + "</span>"; }
function rendrePrestiges() {
  el("table-prestiges").innerHTML = JEU.prestiges.map(function (x) {
    return '<tr><td class="num"><b>' + x.p + "</b></td><td>" + rangChip(x.rang) + '</td><td class="num">' + x.niveau + '</td><td class="num">+' + x.or + signePct() + '</td><td class="num">+' + x.chance + signePct() + '</td><td class="num">+' + x.points + '</td><td class="num">' + x.total + "</td></tr>";
  }).join("");
}

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendrePrestiges(); }
