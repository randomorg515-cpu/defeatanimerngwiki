"use strict";
/* ---------------- recherche dans tout le site (en haut de chaque page) ----------------
   Persos (ouvre leur fiche), pages, mutations, traits, sets, accessoires spéciaux, épées, objets, zones, raids,
   familles de synergies et cases de l'arbre. La touche « / » met le curseur dans la recherche. */
var indexRecherche = null;
function construireIndexRecherche() {
  var l = [];
  function ajoute(type, nom, extra, aller, petit) { l.push({ type: type, nom: nom, cle: norm(nom + " " + (extra || "")), nomN: norm(nom), aller: aller, petit: petit || "" }); }
  document.querySelectorAll(".onglets a").forEach(function (a) { ajoute("page", a.textContent.trim(), "", a.getAttribute("href")); });
  // parties de pages (les titres sont aussi dans les pages : déjà traduits)
  [["Marchand ambulant", "traveling merchant", "boutiques.html#marchand"], ["Guilde", "guild shop coins raid", "boutiques.html#guilde"], ["Boutique des trophées", "trophy shop", "boutiques.html#trophees"],
    ["Boutique de l'événement", "event shop slayer coins", "boutiques.html#evenement"], ["Atomizer", "atomize", "boutiques.html#atomizer"], ["Blacksmith", "forge essence convert", "boutiques.html#blacksmith"],
    ["Game passes", "gamepass robux luck", "boutiques.html#game-passes"], ["Passe de combat", "battlepass", "boutiques.html#passe-combat"], ["Passe Express de l'événement Crossover", "express pass", "boutiques.html#passe-express"],
    ["Caisses et capsules", "crate capsule", "gear.html#caisses"], ["La wishlist", "wishlist", "gameplay.html#invocations"]].forEach(function (x) { ajoute("page", T(x[0]), x[1], x[2]); });
  PERSOS.forEach(function (p) { ajoute("perso", p.n, [p.v, p.tg, p.al, (p.tags || []).join(" ")].join(" "), { fiche: p.n }, T(p.ra || "")); });
  MUTATIONS.forEach(function (m) { if (m.id !== "none") ajoute("mutation", T(m.nom), m.nom + " " + (m.fr || "") + " " + T(m.ou), "mutations.html", T(m.txt)); });
  TRAITS.forEach(function (t) { if (t.id !== "none") ajoute("trait", t.nom, "", "traits.html#shards=" + t.id, effetsTrait(t)); });
  SETS.forEach(function (s) { ajoute("set", s.nom, s.haut + " " + s.bas, "gear.html#table-sets", s.haut + " · " + s.bas); });
  Object.keys(SPECIAUX).forEach(function (k) { SPECIAUX[k].forEach(function (x) { ajoute("special", x.nom, x.pour, "gear.html#table-speciaux", x.pour); }); });
  EPEES.forEach(function (e) { ajoute("epee", e[0], "", "gear.html#table-epees", T(e[1])); });
  (JEU.objets || []).forEach(function (o) { ajoute("objet", o.n, o.id || "", "gear.html#objet=" + encodeURIComponent(o.n), T(o.rar || "")); });
  (JEU.zones || []).forEach(function (z) { ajoute("zone", z.n, z.id || "", "world.html#zones", T("Zone {n}", { n: z.num })); });
  (JEU.raids || []).forEach(function (r) { ajoute("raid", r.n, r.id || "", "world.html#raids", ""); });
  (JEU.familles || []).forEach(function (f) { ajoute("famille", f.tag, "", "tierlist.html#famille=" + encodeURIComponent(f.tag), PL((f.membres || []).length, N("{n} perso"), N("{n} persos"))); });
  (JEU.arbre || []).forEach(function (x) { ajoute("arbre", x.nom, x.id || "", "tree.html", ""); });
  return l;
}
var TYPES_RECHERCHE = { page: N("Page"), perso: N("Perso"), mutation: N("Mutation"), trait: N("Trait"), set: N("Set"), special: N("Accessoire spécial"), epee: N("Épée"), objet: N("Objet"), zone: N("Zone"), raid: N("Raid"), famille: N("Famille de synergie"), arbre: N("Arbre") };
var ORDRE_TYPES = ["page", "perso", "trait", "mutation", "set", "special", "epee", "famille", "raid", "zone", "objet", "arbre"];
function chercherDansSite(q) {
  q = norm(q.trim()); if (!q) return [];
  if (!indexRecherche) indexRecherche = construireIndexRecherche();
  var mots = q.split(/\s+/);
  return indexRecherche.map(function (x) {
    if (!mots.every(function (m) { return x.cle.indexOf(m) >= 0; })) return null;
    // d'abord le nom exact, puis le nom qui commence pareil, puis un mot du nom, puis le reste
    var s = x.nomN === q ? 0 : x.nomN.indexOf(q) === 0 ? 1 : (" " + x.nomN).indexOf(" " + q) >= 0 ? 2 : x.nomN.indexOf(q) >= 0 ? 3 : 4;
    return { x: x, s: s };
  }).filter(Boolean).sort(function (a, b) {
    return a.s - b.s || ORDRE_TYPES.indexOf(a.x.type) - ORDRE_TYPES.indexOf(b.x.type) || a.x.nom.length - b.x.nom.length || a.x.nom.localeCompare(b.x.nom);
  }).slice(0, 12).map(function (r) { return r.x; });
}
var rsResultats = [], rsActif = -1;
function rendreRechercheSite() {
  var champ = el("rs-champ"), liste = el("rs-liste");
  var q = champ.value;
  if (!q.trim()) { fermerRechercheSite(); return; }
  rsResultats = chercherDansSite(q); rsActif = rsResultats.length ? 0 : -1;
  liste.innerHTML = rsResultats.length ? rsResultats.map(function (x, i) {
    return '<button type="button" role="option" id="rs-o' + i + '" data-rs="' + i + '" class="' + (i === rsActif ? "actif" : "") + '" aria-selected="' + (i === rsActif) + '"><span><b>' + esc(x.nom) + "</b>" + (x.petit ? " <small>" + esc(x.petit) + "</small>" : "") + "</span><small>" + esc(T(TYPES_RECHERCHE[x.type])) + "</small></button>";
  }).join("") : '<div class="vide">' + esc(T("Rien trouvé. Essaie un autre mot.")) + "</div>";
  liste.hidden = false; champ.setAttribute("aria-expanded", "true");
  champ.setAttribute("aria-activedescendant", rsActif >= 0 ? "rs-o" + rsActif : "");
}
function fermerRechercheSite() { var l = el("rs-liste"); if (!l) return; l.hidden = true; el("rs-champ").setAttribute("aria-expanded", "false"); el("rs-champ").removeAttribute("aria-activedescendant"); }
function allerResultat(i) {
  var x = rsResultats[i]; if (!x) return;
  fermerRechercheSite(); el("rs-champ").value = ""; el("recherche-site").classList.remove("ouvert");
  if (x.aller && x.aller.fiche) { ouvrirFiche(x.aller.fiche); return; }
  var dest = x.aller, morceaux = dest.split("#");
  if (morceaux[0] !== pageCourante()) { location.href = dest; return; }
  if (!morceaux[1]) { window.scrollTo(0, 0); return; }
  var h = "#" + morceaux[1], cible = document.getElementById(morceaux[1]);
  if (location.hash === h) window.dispatchEvent(new Event("hashchange")); else location.hash = h;
  if (cible) cible.scrollIntoView({ block: "start" });
}
function bougerActif(d) {
  if (!rsResultats.length) return;
  rsActif = (rsActif + d + rsResultats.length) % rsResultats.length;
  el("rs-liste").querySelectorAll("[data-rs]").forEach(function (b, i) { b.classList.toggle("actif", i === rsActif); b.setAttribute("aria-selected", String(i === rsActif)); if (i === rsActif) b.scrollIntoView({ block: "nearest" }); });
  el("rs-champ").setAttribute("aria-activedescendant", "rs-o" + rsActif);
}
if (el("rs-champ")) {
  el("rs-champ").addEventListener("input", rendreRechercheSite);
  el("rs-champ").addEventListener("focus", function () { if (this.value.trim()) rendreRechercheSite(); });
  el("rs-champ").addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (el("rs-liste").hidden) rendreRechercheSite(); else bougerActif(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); bougerActif(-1); }
    else if (e.key === "Enter") { if (rsActif >= 0) { e.preventDefault(); allerResultat(rsActif); } }
    else if (e.key === "Escape") { if (!el("rs-liste").hidden) { e.stopPropagation(); fermerRechercheSite(); } else { this.value = ""; this.blur(); el("recherche-site").classList.remove("ouvert"); } }
  });
  el("rs-liste").addEventListener("mousedown", function (e) { e.preventDefault(); }); // garde le focus dans le champ
  el("rs-liste").addEventListener("click", function (e) { var b = e.target.closest("[data-rs]"); if (b) allerResultat(+b.getAttribute("data-rs")); });
  document.addEventListener("click", function (e) { if (!el("recherche-site").contains(e.target)) { fermerRechercheSite(); if (!el("rs-champ").value) el("recherche-site").classList.remove("ouvert"); } });
  // téléphone : la loupe ouvre le champ
  el("rs-bouton").addEventListener("click", function () { el("recherche-site").classList.add("ouvert"); el("rs-champ").focus(); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement, tag = a && a.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (a && a.isContentEditable) || !el("voile").hidden) return;
    e.preventDefault(); el("recherche-site").classList.add("ouvert"); el("rs-champ").focus();
  });
}
