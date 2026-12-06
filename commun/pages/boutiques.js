"use strict";
/* ---------------- boutiques et passes (JEU.boutiques, fait par donnees_boutiques.py) ---------------- */
var BQ = JEU.boutiques || {};
function yen(x) { return "¥" + fmt(x); }
/* un objet (avec sa petite image) ou un perso (avec son image et un lien vers sa fiche) */
function objetTxt(n, nbr) {
  var im = imageObjet(n, "ico-obj"), t = esc(n) + (nbr > 1 ? " ×" + nb(nbr) : "");
  return im ? '<span class="avec-ico">' + im + "<span>" + t + "</span></span>" : t;
}
function persoTxt(n, muts) {
  var lien = PAR_NOM[n] ? '<button type="button" class="btn lien" data-fiche="' + esc(n) + '">' + esc(n) + "</button>" : "<b>" + esc(n) + "</b>";
  return '<span class="avec-ico">' + imageNom(n, "ico") + "<span>" + lien + (muts && muts.length ? ' <span class="aide">' + esc(T("avec {m}", { m: muts.join(" / ") })) + "</span>" : "") + "</span></span>";
}
function recompenseTxt(r) { return r.u ? persoTxt(r.u, r.m) : objetTxt(r.o, r.nb); }

function rendreMarchand() {
  var m = BQ.marchand; if (!m) return;
  el("b-marchand").innerHTML = m.rangs.map(function (r) {
    return "<tr><td>" + rarChip(r.rar) + '</td><td class="num">' + yen(r.prix) + "</td><td>" +
      (r.objets.length ? '<div class="chips-objets">' + r.objets.map(function (o) { return objetTxt(o); }).join("") + "</div>" : '<span class="aide">' + T("Pas encore connus.") + "</span>") + "</td></tr>";
  }).join("");
}

function rendreGuilde() {
  var g = BQ.guilde; if (!g) return;
  el("b-guilde-regles").innerHTML = [
    T("Créer une guilde coûte {p} et demande le prestige {r}.", { p: yen(g.creer), r: esc(g.prestige) }),
    T("Au plus {n} membres, dont {o} officiers. Une guilde monte jusqu'au niveau {l}.", { n: g.membres, o: g.officiers, l: g.niveau_max }),
    T("Le chef peut demander un prestige minimum pour entrer : de {a} à {b}.", { a: esc(g.entree[1] ? g.entree[1].n : ""), b: esc(g.entree[g.entree.length - 1].n) }),
    T("Raid de guilde : {n} essais par jour. Ton meilleur passage de la semaine s'affiche dans la liste des membres.", { n: g.essais })
  ].map(function (x) { return "<li>" + x + "</li>"; }).join("");
  el("b-guilde-raid").innerHTML = g.raid.map(function (r) {
    return "<tr><td>" + esc(T("{d} ou plus", { d: fmt(r.degats) })) + '</td><td class="num">' + nb(r.min) + " – " + nb(r.max) + "</td></tr>";
  }).join("");
  el("b-guilde-classement").innerHTML = g.classement.map(function (c) {
    return "<tr><td>" + esc(c.pct >= 100 ? T("Toutes les autres") : T("Top {n} %", { n: c.pct })) + '</td><td class="num">' + nb(c.coins) + "</td></tr>";
  }).join("");
  el("b-guilde-boutique").innerHTML = g.boutique.map(function (s) {
    return "<tr><td>" + objetTxt(s.n, s.nb) + '</td><td class="num">' + nb(s.prix) + " Guild Coins</td><td>" + (s.semaine ? esc(PL(s.semaine, N("{n} par semaine"), N("{n} par semaine"))) : '<span class="aide">' + T("Aucune") + "</span>") + "</td></tr>";
  }).join("");
  el("b-guilde-rangs").innerHTML = g.rangs.map(function (r) {
    return "<tr><td><b>" + esc(r.n) + '</b></td><td class="num">' + nb(r.points) + "</td></tr>";
  }).join("");
}

function rendreTrophees() {
  var t = BQ.trophees; if (!t) return;
  el("b-trophees").innerHTML = t.objets.map(function (o) {
    return "<tr><td>" + objetTxt(o.n) + '</td><td class="num">' + nb(o.prix) + '</td><td class="num">' + nb(o.stock) + "</td></tr>";
  }).join("");
  el("b-trophees-persos").innerHTML = "<p>" + T("Il y a aussi des persos Champion, 1 exemplaire chacun : le perso de la saison en cours de la Tour infinie ({p} trophées) et {n} anciens persos de la tour tirés au hasard ({q} trophées chacun) parmi :", { p: nb(t.nouveau), n: t.anciens_nb, q: nb(t.ancien) }) + "</p>" +
    '<div class="chips-objets">' + t.pool.map(function (n) { return persoTxt(n); }).join("") + "</div>";
}

function rendreEvenement() {
  var e = BQ.evenement; if (!e) return;
  el("b-evenement-intro").innerHTML = "<p>" + T("Elle se paye en {m}, gagnées pendant l'événement Slayer. Les {t} servent à la roue de l'événement.", { m: "<b>" + esc(e.monnaie) + "</b>", t: esc(e.tickets) }) + "</p>";
  el("b-evenement").innerHTML = e.articles.map(function (a) {
    var quoi = a.u ? persoTxt(a.u) : a.lot ? a.lot.map(function (x) { return objetTxt(x.o, x.nb); }).join(" + ") : objetTxt(a.o, a.nb);
    return "<tr><td>" + quoi + '</td><td class="num">' + nb(a.prix) + " " + esc(e.monnaie) + "</td></tr>";
  }).join("");
}

function rendreAtomizer() {
  el("b-atomizer").innerHTML = (BQ.atomizer || []).map(function (a) {
    return "<tr><td>" + rarChip(a.rar) + "</td><td>" + objetTxt(a.essence, a.nb) + '</td><td class="num">' + (a.shards ? objetTxt("Star Shard", a.shards) : "—") + '</td><td class="num">' + duree(a.secondes) + "</td></tr>";
  }).join("");
  var f = BQ.forge; if (!f) return;
  el("b-forge").innerHTML = f.raretes.slice(0, -1).map(function (r, i) {
    return '<span class="chip">' + nb(f.par) + " " + esc(r) + " → 1 " + esc(f.raretes[i + 1]) + "</span>";
  }).join("");
}

var EFFETS_PASSES = {
  Luck: N("Chance d'invocation ×{x}. Les 3 passes de chance se cumulent."),
  Gold: N("Or ×2."),
  VIP: N("+{or} % d'or et +{xp} % d'XP, et le tag VIP."),
  OfflineRewards: N("Gains hors ligne ×2."),
  Drops: N("Chance de butin ×2."),
  Mutation: N("Chance de mutation ×2 (dans la Tour infinie : de 40 % à 60 %)."),
  AutoBuy: N("Plus de réglages pour l'Auto Roll : choisir quels persos acheter (sans mutation, toutes les mutations…). Il s'arrête quand tu ne peux plus payer."),
  AutoRoll: N("Invoque tout seul, et s'arrête sur les raretés que tu choisis."),
  GameSpeed: N("Vitesse ×2 dans la Tour infinie.")
};
function rendrePasses() {
  el("b-passes").innerHTML = (BQ.passes || []).map(function (p) {
    var eff = EFFETS_PASSES[p.kind] ? T(EFFETS_PASSES[p.kind], { x: p.x, or: p.or, xp: p.xp }) : "";
    var im = imageObjet(p.n + " Pass", "ico-obj"), nom = "<b>" + esc(p.n) + "</b>";
    return "<tr><td>" + (im ? '<span class="avec-ico">' + im + nom + "</span>" : nom) + "</td><td>" + esc(eff) + '</td><td class="num">' + (p.robux ? nb(p.robux) + " Robux" : '<span class="aide">' + T("Plus en vente") + "</span>") + "</td></tr>";
  }).join("");
}

function lignesPasse(paliers) {
  return paliers.map(function (x, i) {
    return '<tr><td class="num">' + (i + 1) + "</td><td>" + recompenseTxt(x.g) + "</td><td>" + recompenseTxt(x.p) + "</td></tr>";
  }).join("");
}
function rendrePasseCombat() {
  var b = BQ.passe_combat; if (!b) return;
  var total = 0; for (var i = 1; i <= b.niveaux; i++) total += b.base + b.pas * (i - 1);
  el("b-combat-regles").innerHTML = [
    T("Une saison dure {j} jours et a {n} paliers.", { j: b.jours, n: b.niveaux }),
    T("Tu gagnes {x} XP par minute de jeu. Le palier 1 coûte {a} XP, puis chaque palier coûte {p} XP de plus : {t} XP en tout, soit environ {h} h de jeu.", { x: b.xp_min, a: nb(b.base), p: b.pas, t: nb(total), h: Math.round(total / b.xp_min / 60) }),
    T("Le passe Premium s'achète en Robux. Il donne la colonne Premium en plus de la colonne gratuite. Tu peux aussi acheter des paliers (1 ou 10).")
  ].map(function (x) { return "<li>" + x + "</li>"; }).join("");
  el("b-combat").innerHTML = lignesPasse(b.paliers);
}
function rendrePasseExpress() {
  var e = BQ.passe_express; if (!e) return;
  var fin = new Date(e.fin + "T20:00:00Z").toLocaleDateString(LOCALES[LANGUE], { day: "numeric", month: "long", year: "numeric" });
  el("b-express-regles").innerHTML = [
    T("Il dure jusqu'au {d}, avec {n} paliers de {x} XP chacun. L'XP se gagne en jouant le mode Crossover Express.", { d: esc(fin), n: e.niveaux, x: e.xp_palier }),
    T("Gratuit : des Crossover Capsules à chaque palier. Premium : plus de capsules, et 4 persos de l'événement aux paliers 1, 14, 27 et 40, avec Seraph, Honored ou Genius.")
  ].map(function (x) { return "<li>" + x + "</li>"; }).join("");
  el("b-capsule").innerHTML = e.capsule.map(function (c) {
    return "<li>" + pct(c.poids) + dp() + (c.u ? T("un de ces persos : {l}", { l: c.u.map(function (n) { return persoTxt(n); }).join(" ") }) : objetTxt(c.o, c.nb)) + "</li>";
  }).join("");
  el("b-express").innerHTML = lignesPasse(e.paliers);
}

el("vue-boutiques").addEventListener("click", function (e) { var t = e.target.closest("[data-fiche]"); if (t) ouvrirFiche(t.getAttribute("data-fiche")); });

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreMarchand(); rendreGuilde(); rendreTrophees(); rendreEvenement(); rendreAtomizer(); rendrePasses(); rendrePasseCombat(); rendrePasseExpress(); }
