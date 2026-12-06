"use strict";
/* ---------------- index ---------------- */
/* « Seulement mes persos » (le même réglage que dans le créateur de team) */
function rendreCaseMien() {
  var n = nbMesPersos();
  el("i-mien").checked = filtreMesPersos(); el("i-mien").disabled = !n;
  el("i-mien-aide").innerHTML = n ? esc(PL(n, N("({n} perso coché)"), N("({n} persos cochés)"))) : '(<a href="collection.html">' + esc(T("coche-les d'abord dans Mes persos")) + "</a>)";
}
function chipMien(p) { return '<button type="button" class="chip' + (jeLAi(p.n) ? " bon" : "") + '" data-fiche="' + esc(p.n) + '">' + imagePerso(p, "ico mini") + (jeLAi(p.n) ? "✓ " : "") + esc(p.n) + (p.acc ? " ★" : "") + "</button>"; }
function rendreTierIndex() {
  rendreCaseMien();
  el("index-tier").innerHTML = TIERS_META.map(function (t) {
    var l = PERSOS.filter(function (p) { return aTier(p, t[0]) && (!filtreMesPersos() || jeLAi(p.n)); });
    return '<div class="tier-ligne"><b>' + esc(T(t[1])) + ' <span class="aide">· ' + PL(l.length, N("{n} perso"), N("{n} persos")) + '</span></b><div class="chips">' + (l.length ? l.map(chipMien).join("") : '<span class="aide">' + T("Aucun de tes persos dans cette ligne.") + "</span>") + "</div></div>";
  }).join("") + '<p class="aide">' + T("★ : meta avec son accessoire spécial.") + "</p>";
}
function rendreIndex() {
  rendreTierIndex();
  var q = norm(el("i-texte").value.trim());
  function garde(p) { if (filtreMesPersos() && !jeLAi(p.n)) return false; return !q || norm(p.n + " " + p.v + " " + (p.tags || []).join(" ") + " " + (p.al || "")).indexOf(q) >= 0; }
  var groupes = {};
  PERSOS.forEach(function (p) { if (garde(p)) (groupes[p.ra || "Autres"] = groupes[p.ra || "Autres"] || []).push(p); });
  var ordre = ORDRE_RARETES;
  el("index-rarete").innerHTML = ordre.filter(function (r) { return groupes[r]; }).map(function (r) {
    var l = groupes[r].sort(function (a, b) { return a.n.localeCompare(b.n); });
    return '<div class="rar-groupe"><h3>' + rarChip(r) + ' <span class="aide">' + PL(l.length, N("{n} perso"), N("{n} persos")) + '</span></h3><div class="mini-cartes">' + l.map(function (p) {
      return '<button type="button" class="mini-carte avec-image" data-fiche="' + esc(p.n) + '">' + imagePerso(p, "vignette petite") + '<span class="mini-texte"><b>' + esc(p.n) + '</b><span class="vrai">' + esc(p.v) + '</span><span class="chips">' + typeChip(p.ca) + elChip(p) + (p.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</span></span></button>";
    }).join("") + "</div></div>";
  }).join("") || '<div class="vide">' + T("Aucun perso trouvé.") + "</div>";
  el("index-familles").innerHTML = JEU.familles.filter(function (f) { return !q || norm(f.tag + " " + f.serie + " " + f.membres.join(" ")).indexOf(q) >= 0; }).map(function (f) {
    return '<div class="famille"><span class="serie">' + esc(f.serie || T("Autres")) + "</span><h3>" + esc(f.tag) + ' <span class="aide">· ' + PL(f.membres.length, N("{n} perso"), N("{n} persos")) + '</span></h3><div class="chips">' + f.membres.map(function (m) { return '<button type="button" class="chip" data-fiche="' + esc(m) + '">' + imageNom(m, "ico mini") + esc(m) + "</button>"; }).join("") + "</div>" +
      (f.effets.length ? "<ul>" + f.effets.map(function (e) { return "<li><b>" + esc(e.perso) + "</b> " + esc(T("({n} persos)", { n: e.nb })) + dp() + esc(texteJeu(e.txt)).replace(/\n+/g, " ") + "</li>"; }).join("") + "</ul>" : '<p class="aide">' + T("Pas de synergie pour cette famille.") + "</p>") + "</div>";
  }).join("");
}
el("i-texte").addEventListener("input", rendreIndex);
el("i-mien").addEventListener("change", function () { etat.mesPersos = this.checked; ecrire(); rendreIndex(); });
function surCollection() { rendreIndex(); }
el("vue-index").addEventListener("click", function (e) { var t = e.target.closest("[data-fiche]"); if (t) ouvrirFiche(t.getAttribute("data-fiche")); });

/* ---------------- évolutions (JEU.evolutions) ---------------- */
function rendreEvolutions() {
  function lien(n) { return PAR_NOM[n] ? '<span class="avec-ico">' + imageNom(n, "ico") + '<button type="button" class="btn lien" data-fiche="' + esc(n) + '">' + esc(n) + "</button></span>" : "<b>" + esc(n) + "</b>"; }
  el("index-evolutions").innerHTML = (JEU.evolutions || []).map(function (e) {
    var il = (e.copies ? [PL(e.copies, N("{n} copie"), N("{n} copies"))] : []).concat(e.objets.map(function (o) { return esc(o[0]) + " ×" + o[1]; }));
    return "<tr><td>" + lien(e.de) + "</td><td>" + lien(e.en) + (e.autres.length ? ' <span class="aide">' + T("ou {x}", { x: e.autres.map(esc).join(", ") }) + "</span>" : "") + "</td><td>" + (il.join(" + ") || "—") + '</td><td class="num">' + (e.duree ? duree(e.duree) : "—") + "</td></tr>";
  }).join("");
}

/* tierlist.html#famille=Tag (depuis la recherche du site) : on cherche cette famille */
function familleDepuisAdresse() {
  var m = (location.hash || "").match(/^#famille=(.+)$/); if (!m) return;
  var n = ""; try { n = decodeURIComponent(m[1]); } catch (e) { return; }
  el("i-texte").value = n; rendreIndex();
  el("index-familles").scrollIntoView({ block: "start" });
}
window.addEventListener("hashchange", familleDepuisAdresse);

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreIndex(); rendreEvolutions(); familleDepuisAdresse(); }
