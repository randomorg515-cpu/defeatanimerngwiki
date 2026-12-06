"use strict";
/* ---------------- persos ---------------- */
function rendreFiltreRar() { var v = el("f-rar").value; el("f-rar").innerHTML = '<option value="">' + T("Toutes") + "</option>" + RARETES.map(function (r) { return '<option value="' + r + '">' + esc(T(r)) + "</option>"; }).join(""); el("f-rar").value = v; }
function rendreCartes() {
  var q = norm(el("f-texte").value.trim()), ty = el("f-type").value, ra = el("f-rar").value, di = el("f-dispo").value, mi = el("f-mien").value, tri = el("f-tri").value;
  var l = PERSOS.filter(function (p) {
    if (q && norm(p.n + " " + p.v + " " + p.tg + " " + (p.al || "")).indexOf(q) < 0) return false;
    if (ty && p.ca !== ty) return false;
    if (ra === "-" ? p.ra : (ra && p.ra !== ra)) return false;
    if (di === "oui" && p.di === "plus") return false;
    if (di === "plus" && p.di !== "plus") return false;
    if (mi === "oui" && !jeLAi(p.n)) return false;
    if (mi === "non" && jeLAi(p.n)) return false;
    return true;
  });
  var cle = { max: function (p) { return -dpsMax(p); }, base: function (p) { return -dpsNu(p); }, dmg: function (p) { return -p.d; }, nom: function (p) { return 0; } }[tri];
  l.sort(function (a, b) { return (cle(a) - cle(b)) || a.n.localeCompare(b.n); });
  el("compte-persos").textContent = PL(l.length, N("{n} perso affiché"), N("{n} persos affichés"));
  el("cartes-persos").innerHTML = l.map(function (p, i) {
    return '<button type="button" class="carte" data-fiche="' + esc(p.n) + '"><div class="carte-tete">' + imagePerso(p, "vignette") + '<div><h3>' + esc(p.n) + '</h3><span class="vrai">' + esc(p.v) + '</span></div></div><div class="chips">' + rarChip(p.ra) + typeChip(p.ca) + elChip(p) + sourceChip(p) + (jeLAi(p.n) ? '<span class="chip bon">✓ ' + T("Je l'ai") + "</span>" : "") + "</div>" +
      '<div class="chiffres"><div><span>' + T("Dégâts") + "</span><b>" + (p.d > 0 ? fmt(p.d) : "?") + "</b></div><div><span>" + T("Attaque") + "</span><b>" + (p.s > 0 ? secondes(p.s) : "?") + "</b></div><div><span>" + T("DPS nu") + "</span><b>" + fmt(dpsNu(p)) + "</b></div></div>" +
      '<div class="max"><span>' + (tri === "max" ? '<span class="pos">#' + (i + 1) + "</span> " : "") + T("DPS max") + "</span><b>" + fmt(dpsMax(p)) + "</b></div></button>";
  }).join("") || '<div class="vide">' + T("Aucun perso ne correspond. Enlève un filtre.") + "</div>";
}
["f-texte", "f-type", "f-rar", "f-dispo", "f-mien", "f-tri"].forEach(function (id) { el(id).addEventListener("input", rendreCartes); });
el("cartes-persos").addEventListener("click", function (e) { var t = e.target.closest("[data-fiche]"); if (t) ouvrirFiche(t.getAttribute("data-fiche")); });

/* la fiche a un bouton « Je l'ai » : on refait les cartes quand il change */
function surCollection() { rendreCartes(); }

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreFiltreRar(); rendreCartes(); }
