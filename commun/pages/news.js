"use strict";
/* ---------------- nouveautés : le texte est dans la page ; ici, la liste des nouveaux persos de chaque update (avec leur fiche) ---------------- */
var NOUVEAUX_PERSOS = {
  "nouv-persos-15": ["4A", "Uhato", "Love", "Phantom", "Vincent", "Daniel"],
  "nouv-persos": ["Boar", "Snake", "Snake (Marked)", "Blaze", "Wind", "Wind (Marked)", "Insect", "Tonjira", "Tonjira (Water)", "Tonjira (Sun)", "Tonjira (Marked)", "Sound", "Thunder"]
};
function rendreNouveaux() {
  Object.keys(NOUVEAUX_PERSOS).forEach(function (id) {
    var boite = el(id); if (!boite) return;
    boite.innerHTML = NOUVEAUX_PERSOS[id].filter(function (n) { return PAR_NOM[n]; }).map(function (n) {
      var p = PAR_NOM[n];
      return '<span class="nouv-perso"><button type="button" class="btn lien" data-fiche="' + esc(n) + '">' + esc(n) + "</button>" + rarChip(p.ra) + "</span>";
    }).join("");
  });
}
document.querySelectorAll(".nouv-persos").forEach(function (b) {
  b.addEventListener("click", function (e) { var t = e.target.closest("[data-fiche]"); if (t) ouvrirFiche(t.getAttribute("data-fiche")); });
});

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreNouveaux(); }
