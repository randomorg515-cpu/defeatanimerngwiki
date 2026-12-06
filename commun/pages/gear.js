"use strict";
/* ---------------- objets / mutations / traits ---------------- */
/* nom d'un objet avec son image (si le Trello en a une) */
function nomObjet(n, gras) { var t = gras ? "<b>" + esc(n) + "</b>" : esc(n), im = imageObjet(n, "ico-obj"); return im ? '<span class="avec-ico">' + im + "<span>" + t + "</span></span>" : t; }
function rendreObjets() {
  var lignes = [];
  [[N("Principale"), MAINS], [N("Secondaire"), SUBS]].forEach(function (g) {
    g[1].slice(1).forEach(function (m) { lignes.push("<tr><td><b>" + esc(T(m.nom)) + "</b><br><span class=\"aide\">" + esc(m.en) + "</span></td><td>" + T(g[0]) + "</td><td>5" + signePct() + "</td><td>10" + signePct() + "</td><td>15" + signePct() + "</td><td>" + esc(T(m.effet)) + "</td><td>" + (m.main ? '<span class="oui">' + T("Oui") + "</span>" : '<span class="non">' + T("Non") + "</span>") + "</td></tr>"); });
  });
  el("table-stats").innerHTML = lignes.join("");
  el("table-sets").innerHTML = SETS.map(function (s) { var oui = /^Oui/.test(s.compte); return "<tr><td><b>" + esc(s.nom) + "</b></td><td>" + nomObjet(s.haut) + "</td><td>" + nomObjet(s.bas) + "</td><td>" + esc(s.rar) + "</td><td>" + esc(T(s.fr)) + "</td><td>" + esc(T(s.ou)) + '</td><td class="' + (oui ? "oui" : "non") + '">' + esc(T(s.compte)) + "</td></tr>"; }).join("");
  var sp = [];
  Object.keys(SPECIAUX).forEach(function (k) { SPECIAUX[k].forEach(function (x) { sp.push('<tr><td><div class="avec-ico">' + imageObjet(x.nom, "ico-obj grand") + "<div><b>" + esc(x.nom) + "</b><br><span class=\"aide\">" + esc(x.rar) + " · " + esc(x.haut ? T("à la place du haut") : T("case Relic")) + '</span></div></div></td><td><button type="button" class="btn lien" data-fiche-objet="' + esc(x.pour) + '">' + esc(x.pour) + "</button></td><td>" + (x.v ? esc(T("+{v} % dégâts ({x})", { v: x.v, x: fois(1 + x.v / 100) })) : T("Aucun dégât")) + "</td><td>" + esc(T(x.effet)) + "</td><td>" + esc(T(x.ou)) + "</td></tr>"); }); });
  el("table-speciaux").innerHTML = sp.join("");
  el("table-epees").innerHTML = EPEES.map(function (e) { return "<tr><td>" + nomObjet(e[0], true) + "</td><td>" + esc(T(e[1])) + '</td><td class="num">' + esc(T(e[2])) + "</td><td>1</td><td>" + esc(T(e[3])) + "</td></tr>"; }).join("");
}
el("table-speciaux").addEventListener("click", function (e) { var t = e.target.closest("[data-fiche-objet]"); if (t) ouvrirFiche(t.getAttribute("data-fiche-objet")); });

/* ---------------- matériaux et objets (JEU.objets, JEU.craft) ---------------- */
var CATS = [["", N("Toutes")], ["Evolution", N("Évolution")], ["Essences", N("Essences")], ["Shards", N("Shards")], ["Keys", N("Clés")], ["Currencies", N("Monnaies")], ["Potions", N("Potions")], ["Crates", N("Caisses")], ["Passes", N("Passes")], ["Other", N("Autres")]];
function sourceObjet(s) {
  if (s.t === "zone") return T("Butin de {z}", { z: "<b>" + esc(s.n) + "</b>" }) + ' <span class="aide">' + dec(s.c) + signePct() + "</span>";
  if (s.t === "raid") return T("Raid {r} ({d})", { r: "<b>" + esc(s.n) + "</b>", d: esc(s.d) }) + (s.c != null ? ' <span class="aide">' + dec(s.c) + signePct() + "</span>" : s.min != null ? " ×" + nb(s.min) + (s.max !== s.min ? "–" + nb(s.max) : "") : "");
  if (s.t === "worldraid") return T("World Raid") + ' <span class="aide">' + dec(s.c) + signePct() + "</span>";
  if (s.t === "boutique") return T("Boutique {d}", { d: esc(s.n) }) + " · " + nb(s.prix);
  if (s.t === "defi") return T("Défis (matériau {r} au hasard)", { r: esc(s.n) });
  return "";
}
function usageObjet(u) {
  if (u.t === "craft") return T("Craft : {a}", { a: "<b>" + esc(u.n) + "</b>" }) + " ×" + u.nb;
  if (u.t === "evo") return T("Évolution : {a} → {b}", { a: lienFicheTexte(u.de), b: lienFicheTexte(u.en) }) + " ×" + u.nb;
  return "";
}
function lienFicheTexte(n) { return PAR_NOM[n] ? '<button type="button" class="btn lien" data-fiche-objet="' + esc(n) + '">' + esc(n) + "</button>" : esc(n); }
function rendreMateriaux() {
  var v = el("o-cat").value;
  el("o-cat").innerHTML = CATS.map(function (c) { return '<option value="' + c[0] + '">' + esc(T(c[1])) + "</option>"; }).join("");
  el("o-cat").value = v;
  var q = norm(el("o-texte").value.trim()), cat = el("o-cat").value;
  var l = (JEU.objets || []).filter(function (o) {
    if (cat && o.cat !== cat) return false;
    if (!q) return true;
    var t = o.n + " " + o.desc + " " + o.src.map(function (s) { return s.n; }).join(" ") + " " + o.usages.map(function (u) { return (u.n || "") + " " + (u.de || "") + " " + (u.en || ""); }).join(" ");
    return norm(t).indexOf(q) >= 0;
  });
  el("compte-objets").textContent = PL(l.length, N("{n} objet affiché"), N("{n} objets affichés"));
  el("table-objets").innerHTML = l.map(function (o) {
    var c = CATS.filter(function (x) { return x[0] === o.cat; })[0];
    return '<tr><td><div class="avec-ico">' + imageObjet(o.n, "ico-obj grand") + "<div><b>" + esc(o.n) + '</b><div class="chips">' + rarChip(o.rar) + (c ? '<span class="chip">' + esc(T(c[1])) + "</span>" : "") + "</div>" + (o.desc ? '<span class="aide">' + esc(texteJeu(o.desc)) + "</span>" : "") + "</div></div></td><td>" +
      (o.src.length ? '<ul class="liste-courte">' + o.src.map(function (s) { return "<li>" + sourceObjet(s) + "</li>"; }).join("") + "</ul>" : "—") + "</td><td>" +
      (o.usages.length ? '<ul class="liste-courte">' + o.usages.map(function (u) { return "<li>" + usageObjet(u) + "</li>"; }).join("") + "</ul>" : "—") + "</td></tr>";
  }).join("") || '<tr><td colspan="3"><div class="vide">' + T("Aucun objet ne correspond.") + "</div></td></tr>";
  el("table-craft").innerHTML = (JEU.craft || []).map(function (r) {
    return "<tr><td>" + nomObjet(r.n, true) + "</td><td>" + r.mat.map(function (m) { return nomObjet(m[0]) + " ×" + m[1]; }).join(" + ") + "</td></tr>";
  }).join("");
}
el("o-texte").addEventListener("input", rendreMateriaux);
el("o-cat").addEventListener("input", rendreMateriaux);
el("table-objets").addEventListener("click", function (e) { var t = e.target.closest("[data-fiche-objet]"); if (t) ouvrirFiche(t.getAttribute("data-fiche-objet")); });

/* ---------------- caisses et capsules (JEU.boutiques.caisses) ---------------- */
function rendreCaisses() {
  var B = JEU.boutiques || {}, inv = B.invocables || {};
  function perso(n) { return '<button type="button" class="chip" data-fiche-objet="' + esc(n) + '">' + imageNom(n, "ico mini") + esc(n) + "</button>"; }
  el("table-caisses").innerHTML = (B.caisses || []).map(function (c) {
    var tags = [], corps = "";
    if (c.echange === true) tags.push('<span class="chip bon">' + T("Échangeable") + "</span>");
    if (c.echange === false) tags.push('<span class="chip">' + T("Pas échangeable") + "</span>");
    if (c.fini) tags.push('<span class="chip plus">' + T("Plus obtenable") + "</span>");
    if (c.capsule && B.passe_express) {
      corps = '<ul class="liste-courte">' + B.passe_express.capsule.map(function (x) { return "<li>" + pct(x.poids) + dp() + (x.u ? x.u.map(esc).join(", ") : esc(x.o) + " ×" + x.nb) + "</li>"; }).join("") + "</ul>";
    } else {
      var l = c.persos || inv[c.rar] || [];
      corps = '<div class="chips">' + l.map(perso).join("") + "</div>" + (c.rar ? '<p class="aide">' + esc(PL(l.length, N("{n} perso possible"), N("{n} persos possibles"))) + "</p>" : "");
    }
    return '<div class="caisse"><div class="caisse-tete">' + imageObjet(c.n, "ico-obj grand") + "<div><b>" + esc(c.n) + '</b><div class="chips">' + tags.join("") + "</div></div></div>" + corps + "</div>";
  }).join("");
}
el("table-caisses").addEventListener("click", function (e) { var t = e.target.closest("[data-fiche-objet]"); if (t) ouvrirFiche(t.getAttribute("data-fiche-objet")); });

/* gear.html#objet=Nom (depuis la recherche du site) : le tableau des objets montre cet objet */
function objetDepuisAdresse() {
  var m = (location.hash || "").match(/^#objet=(.+)$/); if (!m) return;
  var n = ""; try { n = decodeURIComponent(m[1]); } catch (e) { return; }
  el("o-cat").value = ""; el("o-texte").value = n; rendreMateriaux();
  el("materiaux").scrollIntoView({ block: "start" });
}
window.addEventListener("hashchange", objetDepuisAdresse);

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreObjets(); rendreCaisses(); rendreMateriaux(); objetDepuisAdresse(); }
