"use strict";
/* ---------------- page Monde : codes, zones, raids, World Raid, Element Tower, défis, quêtes, cadeaux ----------------
   Données : JEU.zones, JEU.raids… (donnees/jeu.js, fait par donnees_monde.py). Les textes anglais du jeu passent par texteJeu(). */
function chance(c) { return dec(c) + signePct(); }
/* nom d'un objet avec sa petite image (si le Trello en a une) */
function nomObjetMonde(n) { var im = imageObjet(n, "ico-obj petit"); return im ? '<span class="avec-ico">' + im + "<span>" + esc(n) + "</span></span>" : esc(n); }
function lienUnite(n) { return PAR_NOM[n] ? '<button type="button" class="btn lien" data-fiche="' + esc(n) + '">' + esc(n) + "</button>" : "<b>" + esc(n) + "</b>"; }
/* une récompense : « Trait Shard ×3-9 », « Crimson (5 %) », « ¥10K »… */
function recompense(r) {
  var nom = r.type === "Unit" ? '<span class="avec-ico">' + imageNom(r.n, "ico petit") + lienUnite(r.n) + "</span>" : r.type === "Money" ? "" : nomObjetMonde(r.n);
  var q = r.type === "Money" ? "¥" + fmt(r.nb) : r.min != null ? "×" + nb(r.min) + (r.max != null && r.max !== r.min ? "–" + nb(r.max) : "") : r.nb > 1 ? "×" + nb(r.nb) : "";
  var et = r.etoiles ? " " + T("(1 à {n}★)", { n: r.etoiles }) : "";
  var c = r.chance != null ? ' <span class="aide">' + chance(r.chance) + "</span>" : "";
  return '<li>' + nom + (q ? " " + q : "") + et + c + "</li>";
}

function rendreCodes() {
  el("monde-codes").innerHTML = (JEU.codes || []).map(function (c) {
    var r = c.rec.map(function (x) {
      if (x.type === "Luck") return T("chance ×2 pendant {d}", { d: duree(x.s) });
      if (x.type === "Gold") return T("or ×2 pendant {d}", { d: duree(x.s) });
      if (x.type === "Unit") return esc(x.n) + (x.mut ? " (" + esc(x.mut) + ")" : "");
      return esc(x.n) + " ×" + nb(x.nb);
    }).join(", ");
    return '<div class="code"><code>' + esc(c.code) + "</code><span>" + r + "</span></div>";
  }).join("") || '<p class="aide">' + T("Aucun code actif pour l'instant.") + "</p>";
}

function ouvrirZone(z) {
  if (z.req) {
    if (z.req.prestige) return T("Prestige {p} ({n})", { p: "Diamond 1", n: z.req.prestige });
    return T("{k} kills sur {z}", { k: nb(z.req.kills), z: z.req.zone });
  }
  return z.prix > 0 ? "¥" + fmt(z.prix) : T("Gratuit");
}
function rendreZones() {
  el("monde-zones").innerHTML = (JEU.zones || []).map(function (z) {
    var regle = z.effet ? "<b>" + esc(texteJeu(z.effet)) + '</b><br><span class="aide">' + esc(texteJeu(z.banniere)) + "</span>" : '<span class="aide">' + T("Pas de règle spéciale.") + "</span>";
    var drops = "<ul class=\"liste-courte\">" + z.drops.map(function (d) { return "<li>" + nomObjetMonde(d[0]) + ' <span class="aide">' + chance(d[1]) + "</span></li>"; }).join("") + "</ul>";
    var tags = '<span class="chip">' + T("Monde {n}", { n: z.monde }) + "</span>" + (z.hl > 1 ? '<span class="chip">' + T("Hors ligne ×{n}", { n: z.hl }) + "</span>" : "");
    return "<tr><td>" + imageObjet(z.n, "img-zone") + "<b>" + esc(z.n) + '</b><br><span class="aide">' + T("Zone {n}", { n: z.num }) + '</span><div class="chips">' + tags + "</div></td><td>" + ouvrirZone(z) + "</td><td>" + regle + "</td><td>" + drops + '</td><td class="num">¥' + fmt(z.or) + "</td></tr>";
  }).join("");
}

function rendreRaids() {
  el("monde-raids").innerHTML = (JEU.raids || []).map(function (r) {
    var elem = Object.keys(r.elem || {}).map(function (e) { var v = r.elem[e]; return esc(e) + " " + (v > 0 ? "+" : "") + v + signePct(); }).join(" · ");
    var tete = '<div class="raid-tete">' + imageObjet(r.n, "img-raid") + "<h4>" + esc(r.n) + '</h4><div class="chips"><span class="chip">' + PL(r.joueurs, N("{n} joueur max"), N("{n} joueurs max")) + "</span>" +
      (r.ferme ? '<span class="chip plus">' + T("Fermé en ce moment") + "</span>" : "") + "</div></div>" +
      (elem ? '<p class="aide">' + T("Dégâts reçus par élément : {x}", { x: elem }) + "</p>" : "");
    var diffs = r.diffs.map(function (d) {
      return '<div class="raid-diff"><b>' + esc(d.n) + "</b>" + (d.cle ? ' <span class="aide">· ' + T("clé : {k}", { k: esc(d.cle) }) + "</span>" : "") +
        (d.desc ? '<p class="aide">' + esc(texteJeu(d.desc)) + "</p>" : "") +
        (d.rec.length ? '<ul class="liste-courte">' + d.rec.map(recompense).join("") + "</ul>" : '<p class="aide">' + T("Pas de butin.") + "</p>") + "</div>";
    }).join("");
    return '<div class="raid">' + tete + '<div class="raid-diffs">' + diffs + "</div></div>";
  }).join("");
  var types = { Unit: N("Perso"), Item: N("Objet"), Accessory: N("Accessoire"), Weapon: N("Épée") };
  el("monde-boutique").innerHTML = (JEU.boutique_raids || []).map(function (x) {
    return "<tr><td>" + (x.type === "Unit" ? lienUnite(x.n) : "<b>" + esc(x.n) + "</b>") + (x.etoiles ? ' <span class="aide">' + T("(1 à {n}★)", { n: x.etoiles }) + "</span>" : "") + "</td><td>" + T(types[x.type] || x.type) + '</td><td class="num">' + nb(x.prix) + " " + esc(x.devise) + '</td><td class="num">' + (x.infini ? "∞" : nb(x.stock)) + "</td></tr>";
  }).join("");
}

function rendreWorldRaid() {
  var w = JEU.world_raid; if (!w) return;
  el("monde-worldraid").innerHTML = "<ul class=\"etapes\">" +
    "<li>" + T("Toutes les {t}, le boss {b} arrive sur tous les serveurs. Tu as {e} pour rejoindre, puis {d} pour le battre.", { t: duree(w.toutes), b: esc(w.boss), e: duree(w.entree), d: duree(w.duree) }) + "</li>" +
    "<li>" + T("Il faut le rang {p} pour entrer.", { p: esc(w.prestige) }) + "</li>" +
    "<li>" + T("Il esquive {x} des attaques et prend {r} de dégâts en moins. Il a une faiblesse d'élément tirée au hasard : cet élément lui fait +{f}.", { x: pct(w.esquive), r: pct(w.resiste), f: pct(w.faiblesse) }) + "</li>" +
    "<li>" + T("Toutes les {s}, il tire des roquettes sur {n} de tes persos : ils sont étourdis {e}.", { s: secondes(w.roquettes[0]), n: w.roquettes[1], e: secondes(w.roquettes[2]) }) + "</li>" +
    "<li>" + T("Un seul coup ne peut pas lui enlever plus de {x} de ses PV.", { x: pct(w.coup_max * 100) }) + "</li>" +
    "</ul><h4>" + T("Butin") + '</h4><ul class="liste-courte">' + w.drops.map(recompense).join("") + "</ul>";
}

function rendreTour() {
  var t = JEU.tour_element; if (!t) return;
  el("monde-tour").innerHTML = "<p>" + T("Une tour de {n} étages où tu poses au plus {m} persos. Chaque étage gagné donne {r}.", { n: t.etages, m: t.max_persos, r: t.recompense.map(function (x) { return esc(x[0]) + " ×" + x[1]; }).join(" + ") }) + "</p>" +
    '<ul class="etapes">' +
    "<li>" + T("Étage normal : tiens {s} (un ennemi arrive toutes les {a}). Tous les {e} étages, un étage spécial : {sp} et un gros boss.", { s: duree(t.survie), a: secondes(t.apparition), e: t.special_tous, sp: duree(t.survie_speciale) }) + "</li>" +
    "<li>" + T("Un boss a {b} fois les PV d'un ennemi de son étage (tableau plus bas), un gros boss ×{g} de plus.", { b: t.boss_pv, g: dec(t.gros_boss_pv) }) + "</li>" +
    "<li>" + T("Après l'étage {n}, la tour recommence : les PV sont ×{x} à chaque nouveau tour.", { n: t.etages, x: dec(t.boucle_pv) }) + "</li>" +
    "<li>" + T("Caisses en plus : {c}.", { c: t.caisses.map(function (c) { return T("étage {n}", { n: c[0] }) + dp() + esc(c[1]); }).join(" · ") }) + "</li>" +
    "</ul>" +
    '<div class="tableau"><table><thead><tr><th>' + T("Étage") + "</th><th>" + T("PV d'un ennemi") + "</th></tr></thead><tbody>" +
    t.pv.map(function (x) { return '<tr><td class="num">' + x[0] + '</td><td class="num">' + fmt(x[1]) + "</td></tr>"; }).join("") + "</tbody></table></div>";
}

function rendreSaison() {
  var s = JEU.saison_tour; if (!s) return;
  el("monde-saison").innerHTML = "<p>" + T("Le classement de la Tour infinie dure {n} jours. Les meilleurs joueurs de chaque saison gagnent un perso Champion et des trophées, à dépenser dans la boutique des trophées de la tour.", { n: s.jours }) + "</p>" +
    '<p class="aide">' + T("Toutes les vagues, les évolutions dans la tour et la team à poser sont sur les pages Persos et Team.") + "</p>";
}

function rendreDefis() {
  var groupe = { Light: N("légers"), Medium: N("moyens"), Heavy: N("forts") };
  el("monde-defis").innerHTML = (JEU.defis || []).map(function (d) {
    var malus = (JEU.malus[d.groupe] || []).map(function (m) { return "<li><b>" + esc(m.n) + "</b>" + dp() + esc(texteJeu(m.txt)) + "</li>"; }).join("");
    var rec = d.rec.map(function (r) { return r.type === "Tier" ? "<li>" + T("{n} matériaux {r} au hasard", { n: r.nb, r: esc(r.n) }) + "</li>" : "<li>" + esc(r.n) + " ×" + nb(r.nb) + "</li>"; }).join("");
    return '<div class="defi"><h4>' + esc(d.n) + "</h4>" +
      "<p>" + T("Nouveau défi toutes les {r}. Tu as {d}. Zones {a} à {b}, {m} malus {g}.", { r: duree(d.reset), d: duree(d.duree), a: d.zones[0], b: d.zones[1], m: d.malus, g: T(groupe[d.groupe] || d.groupe) }) + "</p>" +
      "<h5>" + T("Récompenses") + '</h5><ul class="liste-courte">' + rec + "</ul><details><summary class=\"aide\">" + T("Les malus possibles") + "</summary><ul>" + malus + "</ul></details></div>";
  }).join("");
}

function rendreQuetes() {
  var quand = { Daily: N("Chaque jour"), Regular: N("Toujours"), Event: N("Événement") };
  el("monde-quetes").innerHTML = (JEU.quetes || []).map(function (q) {
    return "<tr><td>" + esc(texteJeu(q.txt)) + "</td><td>" + T(quand[q.tier] || q.tier) + '</td><td class="num">' + nb(q.rec) + "</td></tr>";
  }).join("") + '<tr><td colspan="3" class="aide">' + T("Les quêtes d'événement donnent la monnaie de l'événement (Slayer Coins).") + "</td></tr>";
}

function rendreQuotidien() {
  el("monde-quotidien").innerHTML = (JEU.quotidien || []).map(function (x) {
    var r = x.type === "Gold" ? "¥" + fmt(x.nb) : x.type === "Unit" ? lienUnite(x.n) : esc(x.n) + (x.nb ? " ×" + nb(x.nb) : "");
    return '<div class="jour"><span>' + T("Jour {n}", { n: x.jour }) + "</span><b>" + r + "</b></div>";
  }).join("");
}

/* Element Towers : la tour ouverte chaque jour (JEU.boutiques.element_jours, 0 = dimanche) */
var JOURS = [N("Dimanche"), N("Lundi"), N("Mardi"), N("Mercredi"), N("Jeudi"), N("Vendredi"), N("Samedi")];
function rendreJoursElement() {
  var j = (JEU.boutiques || {}).element_jours || [], auj = new Date().getUTCDay();
  el("monde-element-jours").innerHTML = [1, 2, 3, 4, 5, 6, 0].filter(function (d) { return j[d]; }).map(function (d) {
    return "<tr" + (d === auj ? ' class="aujourdhui"' : "") + "><td><b>" + esc(T(JOURS[d])) + "</b>" + (d === auj ? ' <span class="chip bon">' + T("aujourd'hui") + "</span>" : "") + '</td><td><div class="chips">' + j[d].map(function (e) { return elChip({ el: e }); }).join("") + "</div></td></tr>";
  }).join("");
}
/* Tour infinie : persos et objets selon l'étage (Trello) */
function rendreTourInfinie() {
  var t = (JEU.boutiques || {}).tour_infinie; if (!t) return;
  el("monde-tour-persos").innerHTML = t.persos.map(function (x) {
    return '<tr><td><span class="avec-ico">' + imageNom(x.u, "ico") + lienUnite(x.u) + "</span></td><td>" + esc(T("étages {a} à {b}", { a: x.de, b: x.a })) + "</td></tr>";
  }).join("");
  el("monde-tour-objets").innerHTML = t.objets.map(function (o) {
    var ch = dec(o.c) + signePct() + (o.monte ? " · " + T("monte à chaque étage") : o.monte10 ? " · " + T("monte tous les 10 étages (au plus {m})", { m: pct(o.max) }) : "");
    return "<tr><td>" + nomObjetMonde(o.o) + "</td><td>" + esc(ch) + "</td><td>" + (o.de ? esc(T("à partir de l'étage {n}", { n: o.de })) : esc(T("tous"))) + "</td></tr>";
  }).join("");
}

el("vue-monde").addEventListener("click", function (e) { var t = e.target.closest("[data-fiche]"); if (t) ouvrirFiche(t.getAttribute("data-fiche")); });

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreCodes(); rendreZones(); rendreRaids(); rendreWorldRaid(); rendreTour(); rendreSaison(); rendreDefis(); rendreQuetes(); rendreQuotidien(); rendreJoursElement(); rendreTourInfinie(); }
