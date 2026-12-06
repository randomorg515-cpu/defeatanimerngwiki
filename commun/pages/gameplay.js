"use strict";
/* ---------------- page Gameplay : règles du jeu ----------------
   Données : JEU.gameplay (donnees_monde.py) + PERSOS (éléments, persos qui posent un effet). */
function chipsPersos(noms) {
  return '<div class="chips">' + noms.map(function (n) { return PAR_NOM[n] ? '<button type="button" class="chip" data-fiche="' + esc(n) + '">' + esc(n) + "</button>" : '<span class="chip">' + esc(n) + "</span>"; }).join("") + "</div>";
}
/* persos dont la capacité ou les passifs (texte du jeu) parlent d'un effet */
function persosQuiParlentDe(mot) {
  var re = new RegExp("\\b" + mot.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
  return PERSOS.filter(function (p) { return re.test(p.k || ""); }).map(function (p) { return p.n; }).sort();
}
function x(v) { return "×" + dec(v); }

function rendreInvocations() {
  var g = JEU.gameplay; if (!g) return;
  el("gp-chance").innerHTML = T("Boost de chance : tous les {n} tirages, ton tirage suivant a une chance ×{x}. La barre du point d'invocation montre combien il en reste.", { n: g.chance.tous, x: g.chance.x });
  el("gp-pitie").innerHTML = ["Legendary", "Mythic", "Secret"].map(function (r) {
    return '<div class="tuile">' + rarChip(r) + "<b>" + g.pitie[r] + "</b><span>" + T("tirages au plus") + "</span></div>";
  }).join("");
  // wishlist : les persos qu'on peut y mettre, par rareté
  var inv = (JEU.boutiques || {}).invocables || {};
  el("gp-wishlist").innerHTML = ["Secret", "Divine", "Cosmic"].filter(function (r) { return inv[r]; }).map(function (r) {
    return "<p>" + rarChip(r) + " " + esc(PL(inv[r].length, N("{n} perso possible"), N("{n} persos possibles"))) + "</p>" + chipsPersos(inv[r]);
  }).join("");
}

function rendreElements() {
  var e = JEU.gameplay && JEU.gameplay.elements; if (!e) return;
  el("gp-elements-txt").innerHTML = T("Un perso qui tape un ennemi de l'élément qu'il bat fait <b>+{b}</b> de dégâts. Fire bat Ice, Ice bat Wind, Wind bat Earth, Earth bat Fire. Light et Dark se battent l'un l'autre.", { b: pct(e.bonus) });
  el("gp-elements").innerHTML = e.ordre.map(function (nom) {
    var l = PERSOS.filter(function (p) { return p.el === nom; }).map(function (p) { return p.n; }).sort();
    return "<tr><td><b>" + esc(nom) + "</b></td><td>" + esc(e.bat[nom] || "—") + '</td><td><details><summary class="aide">' + PL(l.length, N("{n} perso"), N("{n} persos")) + "</summary>" + chipsPersos(l) + "</details></td></tr>";
  }).join("");
}

function rendreEffets() {
  var g = JEU.gameplay; if (!g) return;
  var GROUPES = [["Movement", N("Mouvement")], ["Dot", N("Dégâts dans le temps")], ["Amplifier", N("Amplificateurs")], ["Flag", N("Marques")]];
  var parNom = {};
  g.effets.forEach(function (e) { var k = e.type + "|" + e.n; (parNom[k] = parNom[k] || { n: e.n, type: e.type, vitesses: [] }); if (typeof e.vitesse === "number") parNom[k].vitesses.push(e.vitesse); });
  var liste = Object.keys(parNom).map(function (k) { return parNom[k]; });
  el("gp-effets").innerHTML = GROUPES.map(function (gr) {
    var l = liste.filter(function (e) { return e.type === gr[0]; });
    if (!l.length) return "";
    return "<h4>" + T(gr[1]) + '</h4><div class="tableau"><table><thead><tr><th>' + T("Effet") + "</th><th>" + T("Force") + "</th><th>" + T("Persos qui en parlent") + "</th></tr></thead><tbody>" + l.map(function (e) {
      var f = "—";
      if (e.vitesses.length) {
        var lents = e.vitesses.filter(function (s) { return s > 0 && s < 1; }).map(function (s) { return Math.round((1 - s) * 100); });
        var v = [];
        if (e.vitesses.some(function (s) { return s === 0; })) v.push(T("arrêté"));
        if (e.vitesses.some(function (s) { return s < 0; })) v.push(T("recule"));
        if (lents.length) {
          var a = Math.min.apply(null, lents), b = Math.max.apply(null, lents);
          v.push(a === b ? T("{x} plus lent", { x: pct(a) }) : T("de {a} à {b} plus lent", { a: dec(a), b: pct(b) }));
        }
        f = v.join(" · ") || "—";
      }
      var p = persosQuiParlentDe(e.n);
      return "<tr><td><b>" + esc(e.n) + "</b></td><td>" + f + "</td><td>" + (p.length ? '<details><summary class="aide">' + PL(p.length, N("{n} perso"), N("{n} persos")) + "</summary>" + chipsPersos(p) + "</details>" : "—") + "</td></tr>";
    }).join("") + "</tbody></table></div>";
  }).join("");
}

function rendreCC() {
  var c = JEU.gameplay && JEU.gameplay.cc; if (!c) return;
  function bloc(titre, temps, lignes, persos) {
    return '<div class="cc-groupe"><h4>' + titre + ' <span class="chip">' + temps + "</span></h4><ul>" + lignes.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>" +
      (persos.length ? '<details><summary class="aide">' + T("Persos qui l'utilisent") + " · " + persos.length + "</summary>" + chipsPersos(persos) + "</details>" : "") + "</div>";
  }
  el("gp-cc").innerHTML =
    bloc("Hard CC 1 · Time Stop", secondes(c.s1), [
      T("Après la fin d'un Time Stop, l'ennemi ne peut plus être arrêté dans le temps pendant {s}.", { s: secondes(c.s1) }),
      T("Hard CC 1 passe toujours en premier : il touche même un ennemi déjà sous d'autres effets, et il ignore la protection Hard CC 2 (un ennemi étourdi peut quand même être arrêté dans le temps)."),
      T("Un Time Stop encore en cours peut être rallongé : la protection commence seulement à la fin.")
    ], c.tempsArret) +
    bloc("Hard CC 2 · Stun, Freeze, Suspended, Walking Backwards", secondes(c.s2), [
      T("Après la fin de l'un d'eux, l'ennemi ne peut plus recevoir aucun des 4 pendant {s} : un Freeze juste après un Stun ne marche pas.", { s: secondes(c.s2) }),
      T("Un Time Stop ne l'empêche pas d'être étourdi après.")
    ], c.dur2) +
    bloc("Walking Backwards", secondes(c.s_recul), [
      T("Après avoir marché en arrière, un ennemi ne peut plus être renvoyé en arrière pendant {s}.", { s: secondes(c.s_recul) }),
      T("En plus, Walking Backwards lance aussi la protection Hard CC 2 de {s}, et il ne peut pas se poser pendant celle-ci.", { s: secondes(c.s2) })
    ], c.recul) +
    bloc("Soft CC", T("aucune"), [
      T("Tous les autres effets (ralentissements, dégâts dans le temps, marques…) sont du Soft CC : pas de protection, ils peuvent être posés aussi souvent que tu veux."),
      T("Le Soft CC ne lance pas, ne finit pas et n'est pas bloqué par les protections Hard CC.")
    ], []);
}

function rendreMeteo() {
  var g = JEU.gameplay; if (!g) return;
  var NOMS = { Luck: N("chance"), Gold: N("or"), RollSpeed: N("vitesse d'invocation") };
  el("gp-meteo").innerHTML = g.meteo.map(function (m) {
    var b = Object.keys(m.boosts).map(function (k) { return x(m.boosts[k]) + " " + T(NOMS[k] || k); }).join(", ");
    var mu = m.muts.map(function (u) { return pct(u.c) + dp() + u.n.map(esc).join(" " + T("ou") + " "); }).join("<br>");
    return "<tr><td><b>" + esc(m.n) + '</b><br><span class="aide">' + esc(texteJeu(m.about)) + "</span></td><td>" + (m.chance ? pct(m.chance) : T("Événement seulement")) + "</td><td>" + b + "</td><td>" + mu + "</td></tr>";
  }).join("");
}

function rendreHorsLigne() {
  var h = JEU.gameplay && JEU.gameplay.hors_ligne; if (!h) return;
  el("gp-hors-ligne").innerHTML = T("Quand tu n'es pas là, tu continues de gagner de l'or et de l'XP, pendant {a} h au début. Les améliorations Offline montent le gain et la limite, jusqu'à {b} h. Il faut être parti au moins {m}.", { a: dec(h.h0), b: dec(h.hmax), m: T("1 minute") }) +
    " " + T("Zones qui donnent plus hors ligne : {z}.", { z: h.zones.map(function (z) { return esc(z[0]) + " ×" + z[1]; }).join(", ") });
  var o = JEU.gameplay.classes_or || {};
  el("gp-or").innerHTML = T("Or par kill : un Elite donne ×{e} et un Boss ×{b} par rapport à un ennemi Basic.", { e: o.Elite, b: o.Boss });
}

el("vue-gameplay").addEventListener("click", function (e) { var t = e.target.closest("[data-fiche]"); if (t) ouvrirFiche(t.getAttribute("data-fiche")); });

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreInvocations(); rendreElements(); rendreEffets(); rendreCC(); rendreMeteo(); rendreHorsLigne(); }
