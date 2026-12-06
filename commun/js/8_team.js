"use strict";
/* ---------------- teams : calcul partagé par le créateur de team et « Mes persos » ----------------
   Places de chaque mode, boosts entre persos, DPS d'une team, team conseillée et jauge de contrôle. */
function placesMode(m) { return m === "normal" ? etat.nivSlot : MODE[m].places; }
function teamStockee(m) {
  var t = Array.isArray(etat.teams[m]) ? etat.teams[m] : [];
  var max = m === "normal" ? 10 : MODE[m].places;
  t = t.slice(0, max).map(function (b) { return b ? normaliser(b) : null; });
  while (t.length < max) t.push(null);
  etat.teams[m] = t;
  return t;
}
function teamVisible() { return teamStockee(etat.modeTeam).slice(0, placesMode(etat.modeTeam)); }

/* Boosts entre persos comptés dans le DPS : seulement les effets toujours actifs (passifs, voisins, synergies).
   Les effets de capacité, ou qui demandent des kills, un boss, un saignement… ne sont pas comptés. */
var SYN_MIN = 3;
var REGLES_BOOSTS = [
  { de: "Apa", fn: function (c, i) { var v = c.syn("Adventurer's Party") ? 10 : 5; c.tous(function (j) { c.donne(i, j, "spa", v, T("Apa : −{v} % de temps entre 2 attaques", { v: v })); }); } },
  { de: "Kazuma", fn: function (c, i) { var v = c.syn("Adventurer's Party") ? 10 : 5; c.tous(function (j) { c.donne(i, j, "cc", v, T("Kazuma : +{v} % de chance de crit", { v: v })); }); } },
  { de: "Explosion", fn: function (c, i) { var v = c.syn("Adventurer's Party") ? 20 : 10; c.tous(function (j) { if (c.p(j).ca === "M") c.donne(i, j, "dmg", v, T("Explosion : +{v} % de dégâts (persos Magiques)", { v: v })); }); } },
  { de: "Meeku", unique: true, fn: function (c, i) { var v = 10 + 2 * (c.b(i).etoiles || 0); c.allies(i, function (j) { c.donne(i, j, "dmg", v, T("Meeku : +{v} % de dégâts", { v: v })); }); } },
  { de: "Tote", unique: true, fn: function (c, i) { c.allies(i, function (j) { c.donne(i, j, "dmg", 15, T("Tote : +15 % de dégâts")); c.donne(i, j, "vit", 10, T("Tote : +10 % de vitesse d'attaque")); }); } },
  { de: "Griffon (Light)", fn: function (c, i) { c.voisins(i).forEach(function (j) { c.donne(i, j, "cd", 35, T("Griffon (Light), voisin : +35 % de dégâts crit")); c.donne(i, j, "cc", 5, T("Griffon (Light), voisin : +5 % de chance de crit")); }); } },
  { de: "Atomic", fn: function (c, i) { var v = c.voisins(i); if (v.length === 2 && v.every(function (j) { return c.p(j).ca === "M"; })) c.donne(i, i, "dmg", 15, T("Atomic : ses 2 voisins sont Magiques, +15 % de dégâts")); } },
  { de: "Run", fn: function (c, i) {
    var v = c.voisins(i);
    if (v.length === 2 && v.every(function (j) { return c.aTag(j, "Egoist"); })) { c.donne(i, i, "dmg", 20, T("Run : 2 voisins Egoist, +20 % de dégâts")); c.donne(i, i, "cd", 10, T("Run : 2 voisins Egoist, +10 % de dégâts crit")); }
    if (c.syn("Egoist")) { var n = c.nb("Egoist"); c.donne(i, i, "dmg", 5 * n, T("Run, synergie : +{v} % de dégâts ({n} Egoist)", { v: 5 * n, n: n })); c.donne(i, i, "cd", 10 * n, T("Run, synergie : +{v} % de dégâts crit", { v: 10 * n })); }
  } },
  { de: "Isel", fn: function (c, i) { if (c.syn("Leveling")) c.donne(i, i, "spa", 15, T("Isel, synergie : −15 % de temps entre 2 attaques")); } },
  { de: "Ibiko (Chains)", fn: function (c, i) { if (c.syn("Soul Reaper")) { c.donne(i, i, "dmg", 25, T("Ibiko (Chains), synergie : +25 % de dégâts")); c.donne(i, i, "spa", 10, T("Ibiko (Chains), synergie : −10 % de temps entre 2 attaques")); } } },
  { de: "Sensei", fn: function (c, i) { if (c.syn("Team 7")) c.donne(i, i, "spa", 20, T("Sensei, synergie : −20 % de temps entre 2 attaques")); } },
  { de: "Maturo", fn: function (c, i) { if (c.syn("Team 7")) c.donne(i, i, "vit", 5, T("Maturo, synergie : +5 % de vitesse d'attaque")); } },
  { de: "Karusa", fn: function (c, i) {
    if (!c.syn("Team 7")) return;
    c.donne(i, i, "dmg", 2.5, T("Karusa, synergie : +2,5 % de dégâts")); c.donne(i, i, "vit", 2.5, T("Karusa, synergie : +2,5 % de vitesse d'attaque"));
    c.tous(function (j) { if (c.aTag(j, "Team 7")) c.donne(i, j, "cd", 25, T("Karusa, synergie : +25 % de dégâts crit (Team 7)")); });
  } },
  { de: "Tasuke", fn: function (c, i) { if (c.syn("Team 7")) c.donne(i, i, "dmg", 5, T("Tasuke, synergie : +5 % de dégâts")); } },
  { de: "Tasuke (Susan)", fn: function (c, i) { if (c.syn("Team 7")) c.donne(i, i, "cc", 10, T("Tasuke (Susan), synergie : +10 % de chance de crit")); } },
  { de: "Speed", fn: function (c, i) { if (c.syn("Villain Association")) c.donne(i, i, "cc", 20, T("Speed, synergie : +20 % de chance de crit")); } },
  { de: "UwU", fn: function (c, i) {
    if (!c.syn("Quincy Blood")) return;
    c.donne(i, i, "vit", 5, T("UwU, synergie : +5 % de vitesse d'attaque"));
    c.allies(i, function (j) { if (c.aTag(j, "Quincy Blood")) c.donne(i, j, "vit", 10, T("UwU, synergie : +10 % de vitesse d'attaque (Quincy Blood)")); });
  } }
];
var IMMUNISES = { "Crusher": true }; // Full Borg : aucun buff d'allié
var COMPTEES = {}; REGLES_BOOSTS.concat(REGLES_CAPA).forEach(function (r) { COMPTEES[r.de] = true; });

/* ordre dans la base : Griffon (Light) entre les 2 meilleurs DPS (il boost ses voisins), Hunter (Cosmic) juste à gauche
   du meilleur perso à capacité de contrôle (il copie la capacité du perso à sa droite) */
/* l : candidats { p: perso, b: build } (le même perso peut y être plusieurs fois : ses exemplaires) */
function ordonnerCands(l) {
  var reste = l.slice(), out = [];
  function sortir(c) { var i = reste.indexOf(c); if (i >= 0) reste.splice(i, 1); return c; }
  var hc = reste.filter(function (c) { return c.p.n === "Hunter (Cosmic)"; })[0], gl = reste.filter(function (c) { return c.p.n === "Griffon (Light)"; })[0];
  var dps = reste.filter(function (c) { return c !== hc && c !== gl && !(c.p.cs >= 5); }).sort(function (a, b) { return dpsMax(b.p) - dpsMax(a.p); });
  if (gl && dps.length >= 2) out.push(sortir(dps[0]), sortir(gl), sortir(dps[1]));
  if (hc) {
    var cible = reste.filter(function (c) { return c !== hc && (c.p.ctl || []).some(function (e) { return e[2] === "cap" && e[0] !== "copie"; }); }).sort(function (a, b) { return b.p.cs - a.p.cs; })[0];
    out.push(sortir(hc)); if (cible) out.push(sortir(cible));
  }
  return out.concat(reste);
}
function ordonnerTeam(l) { return ordonnerCands(l.map(function (p) { return { p: p }; })).map(function (c) { return c.p; }); }
/* avec « Seulement mes persos » : seulement les persos cochés, avec leurs étoiles, leur mutation et leur trait */
function buildChoisi(nom) { return filtreMesPersos() && jeLAi(nom) ? buildMien(nom, meilleurExemplaire(nom)) : buildMax(nom); }
/* quand tu as un perso plusieurs fois : l'exemplaire qui fait le plus de dégâts (un seul peut être posé) */
function meilleurExemplaire(nom) {
  var ex = exemplaires(nom); if (ex.length < 2) return 0;
  var p = PAR_NOM[nom], best = 0, bestV = -1;
  ex.forEach(function (x, k) { var v = calc(p, buildMien(nom, k), { equipe: true }).dps; if (v > bestV) { bestV = v; best = k; } });
  return best;
}
/* les persos posés en double dans une team (dans le jeu, chaque perso ne peut être posé qu'une fois) */
function doublesDe(team) {
  var vus = {}, d = [];
  team.forEach(function (b) { if (!b) return; if (vus[b.perso] && d.indexOf(b.perso) < 0) d.push(b.perso); vus[b.perso] = 1; });
  return d;
}
function persosDispo() { return PERSOS.filter(function (p) { return p.d > 0 && (!filtreMesPersos() || jeLAi(p.n)); }); }

/* ---------------- note de team : les calculs de la tier list ----------------
   Pour chaque mode (Tour infinie, Zones, Raids, Raid de guilde et World Raid), chaque perso a dans p.mc[mode]
   (fait par mutations_conseil.js à partir de tout son texte de jeu) : d = ses dégâts dans ce mode (même échelle que la note
   de la tier list : 1000 = le meilleur perso du mode), c = la part du temps où il tient les ennemis (stun, recul, ralenti),
   s = ses boosts d'équipe [stat, % moyen dans le temps, à qui, condition, % sans la condition].
   Note de la team = dégâts de chacun × (1 + boosts reçus des AUTRES persos posés) + contrôles additionnés (max 100 %) × k du mode.
   Ici les conditions sont vérifiées pour de vrai : famille (3 persos de la même famille), perso lié posé, Physique / Magique,
   élément, voisins. Un ennemi ne garde qu'un amplificateur (Vulnerable, Broken, Exposed…) : seul le plus fort compte. */
var OBJECTIF_DEFAUT = { raid: "raid", tour: "tour", normal: "zones" };
var POIDS_BOOST = { dmg: 1, vit: 1, spa: 1, cc: 1.2, cd: 0.5, ampli: 1, boss: 1 };
var PORTEE_VOISINS = { "Joe (Act 2)": 2, "Joe (Act 3)": 3 }; // les autres « voisins » : la place juste à gauche et juste à droite
var RANGS_TIER = [["S+", 0.05], ["S", 0.10], ["A", 0.17], ["B", 0.23], ["C", 0.25], ["D", 0.20]]; // part des persos classés, du haut vers le bas
function tierDe(p, M) { return p && p.mc && p.mc[M] && typeof p.mc[M].d === "number" ? p.mc[M] : null; }
function mutConseillee(p, M) { var c = tierDe(p, M); return c ? LETTRES_MUT[c.o[0]] : ""; }
/* rang de chaque perso dans la tier list d'un mode (tous les persos classés, comme la page Tier list sans filtre) */
var cacheRangs = {};
function rangsTier(M) {
  if (cacheRangs[M]) return cacheRangs[M];
  var l = PERSOS.filter(function (p) { return p.mc && p.mc[M] && typeof p.mc[M].t === "number" && p.so !== "forme"; }).sort(function (a, b) { return b.mc[M].t - a.mc[M].t; });
  var r = {}, debut = 0, cumul = 0;
  RANGS_TIER.forEach(function (x, i) {
    cumul += x[1];
    var fin = i === RANGS_TIER.length - 1 ? l.length : Math.max(i === 0 ? 1 : debut, Math.round(cumul * l.length));
    l.slice(debut, fin).forEach(function (p, j) { r[p.n] = { rang: x[0], place: debut + j + 1, total: l.length }; });
    debut = fin;
  });
  return (cacheRangs[M] = r);
}
/* build de la team conseillée : tes persos (avec « Seulement mes persos ») gardent leur mutation, sinon la meilleure du mode */
function buildConseil(nom, M) {
  var b = buildChoisi(nom);
  if (!(filtreMesPersos() && jeLAi(nom))) { var m = mutConseillee(PAR_NOM[nom], M); if (m) b.mut = m; }
  return b;
}
/* ses dégâts avec ce build ÷ ses dégâts avec le build max du mode (moins d'étoiles, autre trait… = moins de dégâts) */
var cacheRatio = {};
function ratioBuild(p, b, M) {
  var sans = function (x) { return Object.assign({}, x, { opts: optionsDefaut(p.n), soutiens: {} }); };
  var cle = M + "|" + JSON.stringify(sans(b));
  if (cacheRatio[cle] === undefined) {
    var ref = buildMax(p.n), m = mutConseillee(p, M); if (m) ref.mut = m;
    var d0 = calc(p, sans(ref), { equipe: true }).dps, d1 = calc(p, sans(b), { equipe: true }).dps;
    cacheRatio[cle] = d0 > 0 ? d1 / d0 : 1;
  }
  return cacheRatio[cle];
}
/* team : builds dans l'ordre de la base (null = place vide). approx : pendant le choix de la team conseillée, les places
   ne sont pas encore faites, donc un boost « voisins » va aux 2 persos qui font le plus de dégâts. */
function noteTeam(team, M, approx) {
  var K = JEU.tierK && JEU.tierK[M] ? JEU.tierK[M].k : 0, fam = famillesDe(team), poses = {};
  team.forEach(function (b) { if (b) poses[b.perso] = 1; });
  var L = team.map(function (b, i) {
    if (!b || !PAR_NOM[b.perso]) return null;
    var p = PAR_NOM[b.perso], c = tierDe(p, M);
    return { i: i, p: p, b: b, c: c, d: c ? c.d * ratioBuild(p, b, M) : 0, boost: 0, ampli: 0 };
  });
  var tous = L.filter(Boolean);
  function cibles(x, portee) {
    var autres = tous.filter(function (y) { return y !== x; });
    if (portee === "equipe") return autres;
    if (portee === "physiques") return autres.filter(function (y) { return y.p.ca === "P" || y.p.ca === "X"; });
    if (portee === "magiques") return autres.filter(function (y) { return y.p.ca === "M" || y.p.ca === "X"; });
    if (portee.indexOf("tag:") === 0) return autres.filter(function (y) { return (y.p.tags || []).indexOf(portee.slice(4)) >= 0; });
    if (portee.indexOf("el:") === 0) return autres.filter(function (y) { return y.p.el === portee.slice(3); });
    if (portee.indexOf("perso:") === 0) return autres.filter(function (y) { return y.p.n === portee.slice(6); });
    if (portee === "voisins") {
      if (approx) return autres.slice().sort(function (a, b) { return b.d - a.d; }).slice(0, 2);
      var k = PORTEE_VOISINS[x.p.n] || 1;
      return autres.filter(function (y) { return Math.abs(y.i - x.i) <= k; });
    }
    return [];
  }
  var vus = {};
  tous.forEach(function (x) {
    if (!x.c || !x.c.s || vus[x.p.n]) return; vus[x.p.n] = 1; // 2 fois le même perso : ses boosts ne comptent qu'une fois
    x.c.s.forEach(function (e) {
      var v = e[1];
      if (e[3]) {
        var ok = e[3].indexOf("syn:") === 0 ? (fam[e[3].slice(4)] || 0) >= SYN_MIN : !!poses[e[3].slice(6)];
        if (!ok) v = e[4] || 0;
      }
      if (x.p.n === "Meeku" && e[0] === "dmg") v = 10 + 2 * (x.b.etoiles || 0); // +2 % par étoile de Meeku
      if (!v) return;
      cibles(x, e[2]).forEach(function (y) {
        if (IMMUNISES[y.p.n]) return;
        if (e[0] === "ampli") y.ampli = Math.max(y.ampli, v); else y.boost += v * (POIDS_BOOST[e[0]] || 0.5);
      });
    });
  });
  // contrôle : additionné comme dans la tier list (le CC Lockout est déjà compté perso par perso), au plus 100 % du temps
  var degats = 0, boosts = 0, ctl = 0;
  tous.forEach(function (x) {
    x.gain = x.d * (x.boost + x.ampli) / 100;
    degats += x.d; boosts += x.gain;
    if (x.c) ctl += x.c.c || 0;
  });
  ctl = Math.min(1, ctl);
  var controle = K * ctl;
  return { total: degats + boosts + controle, degats: degats, boosts: boosts, controle: controle, ctl: ctl, lignes: L };
}
/* Team conseillée : on ajoute un par un le perso qui fait monter le plus la note de la team (calculs de la tier list du mode
   choisi), puis on range la base (Griffon (Light) entre 2 gros DPS, Hunter (Cosmic) à gauche d'une capacité de contrôle)
   et on essaie d'échanger les places tant que la note monte (boosts entre voisins). */
function teamConseillee(mode, n, M) {
  M = M || OBJECTIF_DEFAUT[mode] || "raid";
  // un candidat par perso : dans le jeu, on ne peut pas poser 2 fois le même perso.
  // Avec « Seulement mes persos », c'est ton meilleur exemplaire de ce perso (buildChoisi).
  var cands = [];
  persosDispo().forEach(function (p) {
    if (!tierDe(p, M) || p.so === "forme") return;
    cands.push({ p: p, b: buildConseil(p.n, M) });
  });
  var choisis = [];
  while (choisis.length < n) {
    var base = choisis.map(function (c) { return c.b; }), best = null, bestV = -Infinity;
    cands.forEach(function (c) {
      if (choisis.indexOf(c) >= 0) return;
      var v = noteTeam(base.concat([c.b]), M, true).total;
      if (v > bestV) { bestV = v; best = c; }
    });
    if (!best) break;
    choisis.push(best);
  }
  var l = ordonnerCands(choisis), hc = -1;
  l.forEach(function (c, i) { if (c.p.n === "Hunter (Cosmic)" && hc < 0) hc = i; });
  var fixes = hc >= 0 ? [hc, hc + 1] : [];
  function note(x) { return noteTeam(x.map(function (c) { return c.b; }), M, false).total; }
  var v0 = note(l);
  for (var passe = 0, mieux = true; mieux && passe < 4; passe++) {
    mieux = false;
    for (var a = 0; a < l.length; a++) for (var b = a + 1; b < l.length; b++) {
      if (fixes.indexOf(a) >= 0 || fixes.indexOf(b) >= 0) continue;
      var t = l.slice(), z = t[a]; t[a] = t[b]; t[b] = z;
      var v = note(t);
      if (v > v0 + 1e-9) { l = t; v0 = v; mieux = true; }
    }
  }
  // la liste des persos (comme avant), avec leurs builds à côté : .builds[i] = le build de la place i
  var persos = l.map(function (c) { return c.p; });
  persos.builds = l.map(function (c) { return c.b; });
  return persos;
}
/* ---------------- jauge de contrôle ----------------
   Seulement les capacités qui contrôlent toute la carte (texte du jeu), avec la recharge du build dans la team.
   Groupes du CC Lockout (Update 14, voir l'onglet Gameplay) :
   ts = Time Stop (Hard CC 1 : protégé 15 s après), stun = Stun / Freeze / Suspended (Hard CC 2 : 6 s partagés),
   recul = Walking Backwards (Hard CC 2, et 20 s à lui), prise = prise de Griffon (Light) (une seule fois par ennemi,
   ensuite il ralentit), slow = ralenti (Soft CC : pas de protection). */
var CC_CARTE = {
  "Control": [["stun", 3]],
  "Gowo (Awakened)": [["stun", 5]],
  "Levitate": [["stun", 2]],
  "Cyborg (Tanktop)": [["stun", 0.5]],
  "White Reaper": [["stun", 5]],
  "Ipachi": [["recul", 5]],
  "Aiben": [["recul", 3]],
  "Totako (The World)": [["ts", 2.5]],
  "Rio (Heaven)": [["ts", 3.6], ["slow", 36]],
  "Griffon (Light)": [["prise", 7.5]],
  "Mirumu": [["slow", 10]]
};
function sourcesControle(team, res) {
  var l = [];
  team.forEach(function (b, i) {
    if (!b) return;
    var li = res.lignes[i], cd = li && li.avec.capa ? li.avec.capa.eff : 0;
    if (CC_CARTE[b.perso] && cd > 0) l.push({ nom: b.perso, effets: CC_CARTE[b.perso], cd: cd });
    else if (b.perso === "Hunter (Cosmic)") {
      // il copie la capacité du perso à sa droite : même recharge + 20 s
      var d = team[i + 1], ld = res.lignes[i + 1];
      if (d && CC_CARTE[d.perso] && ld && ld.avec.capa && ld.avec.capa.eff > 0) l.push({ nom: "Hunter (Cosmic) → " + d.perso, effets: CC_CARTE[d.perso], cd: ld.avec.capa.eff + 20 });
    } else if (b.perso === "Rio" && b.etoiles >= 3 && cd > 0) l.push({ nom: "Rio", rio: true, cd: cd }); // 3★ : Za Warudo rallonge le Time Stop de 5 s
  });
  return l;
}
/* Un ennemi qui reste « duree » secondes sur la carte. Les capacités partent dès qu'elles sont prêtes ; leur 1er lancement
   tombe au hasard. Moyenne sur ESSAIS essais (toujours les mêmes, pour que le chiffre ne bouge pas tout seul). */
var cacheJauge = {};
function simControle(sources, duree) {
  var cle = JSON.stringify([sources, duree]);
  if (cacheJauge[cle]) return cacheJauge[cle];
  var PAS = 0.1, ESSAIS = 120, n = Math.round(duree / PAS), graine = 20261124;
  function hasard() { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; }
  var tot = { ts: 0, stun: 0, recul: 0, prise: 0, slow: 0 };
  var rates = sources.map(function () { return 0; }), lances = sources.map(function () { return 0; });
  for (var e = 0; e < ESSAIS; e++) {
    var prochain = sources.map(function (s) { return hasard() * s.cd; });
    var fin = { ts: -1, stun: -1, recul: -1, prise: -1, slow: -1, hc2: -1 }, bloque = { ts: -1, hc2: -1, recul: -1 }, pris = false;
    for (var k = 0; k < n; k++) {
      var t = k * PAS;
      for (var j = 0; j < sources.length; j++) {
        var s = sources[j];
        if (t < prochain[j]) continue;
        if (s.rio) { if (t < fin.ts) { prochain[j] = t + s.cd; lances[j]++; fin.ts += 5; bloque.ts = fin.ts + 15; } continue; }
        prochain[j] = t + s.cd; lances[j]++;
        var perdu = false;
        for (var x = 0; x < s.effets.length; x++) {
          var g = s.effets[x][0], d = s.effets[x][1];
          if (g === "ts") {
            if (t >= bloque.ts || t < fin.ts) { fin.ts = Math.max(fin.ts, t + d); bloque.ts = fin.ts + 15; } else perdu = true;
          } else if (g === "stun" || g === "recul") {
            var libre = t >= bloque.hc2 || t < fin.hc2;
            if (libre && (g === "stun" || t >= bloque.recul)) {
              fin[g] = Math.max(fin[g], t + d);
              if (g === "recul") bloque.recul = fin.recul + 20;
              fin.hc2 = Math.max(fin.hc2, t + d); bloque.hc2 = fin.hc2 + 6;
            } else perdu = true;
          } else if (g === "prise") {
            if (!pris) { pris = true; fin.prise = t + d; } else fin.slow = Math.max(fin.slow, t + d);
          } else fin.slow = Math.max(fin.slow, t + d);
        }
        if (perdu) rates[j]++;
      }
      if (t < fin.ts) tot.ts++; else if (t < fin.stun) tot.stun++; else if (t < fin.recul) tot.recul++; else if (t < fin.prise) tot.prise++; else if (t < fin.slow) tot.slow++;
    }
  }
  var div = ESSAIS * n / 100, r = {};
  Object.keys(tot).forEach(function (g) { r[g] = tot[g] / div; });
  r.bloque = r.ts + r.stun + r.recul + r.prise;
  r.perdus = sources.map(function (s, j) { return { nom: s.nom, pct: lances[j] ? 100 * rates[j] / lances[j] : 0, rio: !!s.rio }; });
  cacheJauge[cle] = r;
  return r;
}
function famillesDe(team) {
  var vus = {}, nb = {};
  team.forEach(function (b) {
    if (!b) return; var p = PAR_NOM[b.perso]; if (!p || vus[p.n]) return; vus[p.n] = 1;
    (p.tags || []).forEach(function (t) { nb[t] = (nb[t] || 0) + 1; });
  });
  return nb;
}
function boostsTeam(team) {
  var n = team.length, fam = famillesDe(team);
  var res = team.map(function () { return { dmg: 0, vit: [], spa: [], mult: [], ampli: 0, cc: 0, cd: 0, recus: [], bloques: 0, equipe: true }; });
  var c = {
    p: function (j) { return PAR_NOM[team[j].perso]; },
    b: function (j) { return team[j]; },
    nb: function (t) { return fam[t] || 0; },
    syn: function (t) { return (fam[t] || 0) >= SYN_MIN; },
    aTag: function (j, t) { return (c.p(j).tags || []).indexOf(t) >= 0; },
    tous: function (f) { for (var j = 0; j < n; j++) if (team[j]) f(j); },
    allies: function (i, f) { for (var j = 0; j < n; j++) if (team[j] && j !== i) f(j); },
    voisins: function (i) { return [i - 1, i + 1].filter(function (j) { return j >= 0 && j < n && team[j]; }); },
    proches: function (i, k) { var l = []; for (var j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) if (team[j]) l.push(j); return l; },
    opt: function (i, id) { return (team[i].opts || {})[id]; },
    place: function (nom) { return team.some(function (b) { return b && b.perso === nom; }); },
    elementMax: function () { var m = {}, best = 0; team.forEach(function (b) { var e = b && PAR_NOM[b.perso].el; if (e) { m[e] = (m[e] || 0) + 1; best = Math.max(best, m[e]); } }); return best; },
    donne: function (de, j, quoi, val, texte) {
      if (!val) return;
      if (de !== j && IMMUNISES[team[j].perso]) { res[j].bloques++; return; }
      var r = res[j];
      if (quoi === "vit" || quoi === "spa" || quoi === "mult") r[quoi].push(val); else if (quoi === "ampli") r.ampli = Math.max(r.ampli, val); else r[quoi] += val;
      if (texte) r.recus.push(texte);
    },
    donneE: function (de, j, e, texte) {
      if (de !== j && IMMUNISES[team[j].perso]) { res[j].bloques++; return; }
      Object.keys(e).forEach(function (k) { c.donne(de, j, k, e[k], ""); });
      res[j].recus.push(texte);
    }
  };
  var dejaUnique = {};
  for (var i = 0; i < n; i++) {
    if (!team[i]) continue;
    REGLES_BOOSTS.concat(REGLES_CAPA).forEach(function (r) {
      if (r.de !== team[i].perso) return;
      if (r.unique) { if (dejaUnique[r.de]) return; dejaUnique[r.de] = 1; }
      r.fn(c, i);
    });
  }
  return { parSlot: res, familles: fam };
}
function calcTeam(team) {
  var bt = boostsTeam(team), total = 0, totalSeul = 0;
  var lignes = team.map(function (b, i) {
    if (!b) return null;
    var p = PAR_NOM[b.perso];
    var seul = calc(p, b, { equipe: true }), avec = calc(p, b, bt.parSlot[i]);
    total += avec.dps; totalSeul += seul.dps;
    return { p: p, b: b, seul: seul, avec: avec, boosts: bt.parSlot[i] };
  });
  return { lignes: lignes, total: total, totalSeul: totalSeul, familles: bt.familles };
}

