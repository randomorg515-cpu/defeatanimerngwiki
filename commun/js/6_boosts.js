"use strict";
/* ---------------- boosts en combat ----------------
   MECA : les barres, capacités et formes qui changent les stats d'un perso (lus dans le texte du jeu, Update 14).
   SOUTIENS : les persos qui boostent les autres (le simulateur les coche à la main, le créateur de team les compte tout seul).
   Effets e : dmg (+ % de dégâts, s'ajoute aux autres boosts), mult (× à part : dégâts subis en plus), ampli (amplificateur :
   Vulnerable, Broken, Exposed… un ennemi n'en garde qu'un, donc seul le plus fort compte), vit (+ % de vitesse d'attaque),
   spa (− % de temps entre 2 attaques), cc (+ % de chance de crit), cd (+ % de dégâts crit).
   Options : type « barre » (curseur : par = effet par point, paliers = [seuil, effets], seuil = effet seulement à partir de là)
   ou « case » (à cocher : e, e3 = effet à 3★, par + param = effet × un nombre à choisir).
   capa : c'est la capacité active · si : seulement si cette autre option est active · etoiles : il faut ce nombre d'étoiles ·
   auto : dans le créateur de team, c'est calculé tout seul (voisins, liens, synergies) · defaut : coché au départ. */
function mark(nom) { return [{ id: "mark", type: "case", defaut: true, nom: "Slayer Mark", e: { dmg: 20, cc: 20, cd: 20 }, txt: N("Toujours actif dans cette forme (75 s).") }]; }
var MECA = {
  "Ant": [
    { id: "vit", type: "barre", nom: N("Vitesse après un Fear (synergie Shadow Army)"), max: 15, pas: 5, unite: "%", par: { vit: 1 } },
    { id: "liege", type: "barre", nom: N("Crits comptés (lien My Liege avec Junwo (Monarch))"), max: 5553, pas: 1, par: { dmg: 0.015 }, txt: N("+0,015 % de dégâts par crit, jusqu'à +83,3 %.") }
  ],
  "Asura": [{ id: "capa", type: "case", capa: true, nom: "Compass Needle", e: { dmg: 10 }, txt: N("+10 % de dégâts pendant 20 s.") }],
  "Atomic": [{ id: "mana", type: "case", auto: true, nom: N("Mana Emission (2 voisins Magiques)"), e: { dmg: 15 } }],
  "Bald (Serious)": [{ id: "capa", type: "case", capa: true, nom: "Serious Side Hops", e: { dmg: 25, vit: 25 }, txt: N("+25 % de dégâts et +25 % de vitesse d'attaque pendant 15 s, quand aucun autre coup de sa capacité ne se lance.") }],
  "Blaze": [{ id: "capa", type: "case", capa: true, auto: true, nom: N("Ninth Form (synergie The Pillars, 3 Hashira)"), e: { dmg: 10 }, txt: N("+10 % de dégâts pour toute la team pendant 60 s.") }],
  "Brawler": [{ id: "lb", type: "case", nom: "Limit Break", e: { dmg: 50, vit: 15 }, txt: N("Synergie Super Warriors : un Super Warrior au hasard gagne +50 % de dégâts et +15 % de vitesse pendant 10 s, toutes les 25 s.") }],
  "Crimson": [{ id: "capa", type: "case", capa: true, auto: true, nom: "Crimson Slash", e: { ampli: 20 }, txt: N("Les ennemis sont 20 % Broken pendant 10 s (ils prennent plus de dégâts Physiques).") }],
  "Dino": [{ id: "pursuit", type: "barre", nom: "Dino's Pursuit", max: 5, pas: 1, unite: N("cumuls"), par: { dmg: 3 }, txt: N("+3 % de dégâts par attaque sur le même ennemi.") }],
  "Dracula": [
    { id: "fear", type: "case", etoiles: 3, nom: N("Ennemi avec Fear (3★)"), e: { dmg: 10 } },
    { id: "bleed", type: "case", etoiles: 3, nom: N("Ennemi qui saigne (3★)"), e: { dmg: 10 } }
  ],
  "Fire Captain": [{ id: "capa", type: "case", capa: true, nom: "Fire Bankai", e: { dmg: 50, vit: -20 }, txt: N("60 s : ses attaques brûlent, et il fait +50 % de dégâts aux ennemis qui brûlent, mais il attaque 20 % moins vite.") }],
  "Insect": [{ id: "wis", type: "barre", nom: "Wisteria", max: 10, pas: 1, unite: N("cumuls"), par: { mult: 3 }, txt: N("L'ennemi prend +3 % de ses dégâts par Wisteria. Avec 3 Slayer posés, ça marche aussi pour les autres Slayer.") }],
  "Jaw": [
    { id: "resu", type: "case", nom: "Resurreccion", e: { cc: 10, cd: 15, vit: 10 }, txt: N("45 s après 15 kills.") },
    { id: "force", type: "barre", si: "resu", etoiles: 3, nom: "Neverending Strength", max: 50, pas: 5, unite: "%", par: { cd: 1 }, txt: N("+5 % de dégâts crit par kill en Resurreccion (3★).") }
  ],
  "Joe (Act 1)": [{ id: "capa", type: "case", capa: true, auto: true, nom: "Herbal Tea Regeneration", e: { vit: 3, cc: 5 }, txt: N("10 s, pour lui et les alliés à 1 case de lui.") }],
  "Joe (Act 2)": [{ id: "capa", type: "case", capa: true, auto: true, nom: "Herbal Tea Regeneration", e: { vit: 5, cc: 10 }, txt: N("10 s, pour lui et les alliés à 2 cases de lui.") }],
  "Joe (Act 3)": [{ id: "capa", type: "case", capa: true, auto: true, nom: "Herbal Tea Regeneration", e: { vit: 10, cc: 15 }, txt: N("10 s, pour lui et les alliés à 3 cases de lui.") }],
  "Johi": [{ id: "capa", type: "case", capa: true, auto: true, nom: "Booster", par: { vit: 2 }, param: { nom: N("Persos de l'élément le plus présent"), max: 10, defaut: 5 }, txt: N("25 s : +2 % de vitesse d'attaque à toute la team par perso de l'élément le plus présent (+3 % avec 3 Leveling).") }],
  "Junwo (Monarch)": [
    { id: "crimson", type: "case", auto: true, nom: N("Lien Crimson's Loyalty (Crimson posé)"), e: { dmg: 10 } },
    { id: "ant", type: "case", auto: true, nom: N("Lien Ant's Loyalty (Ant posé)"), e: { cd: 30 } }
  ],
  "Kami": [{ id: "ack", type: "barre", nom: N("Vitesse du lien Ackermans (Captain posé)"), max: 50, pas: 5, unite: "%", par: { vit: 1 }, txt: N("+5 % par attaque, perdu s'il reçoit un debuff ou un coup.") }],
  "Ken (Centipede)": [{ id: "hunger", type: "barre", nom: "Hunger", max: 120, pas: 1, paliers: [[30, { dmg: 15, cc: 10 }], [60, { dmg: 50, cc: 25, cd: 25 }], [100, { dmg: 100, cc: 100, cd: 50 }]], txt: N("+1 par seconde, −10 pour chaque ennemi tué. Paliers à 30, 60 et 100 (ils ne s'additionnent pas).") }],
  "Light": [
    { id: "capa", type: "case", capa: true, nom: "Sword of Light", e: { vit: 30 }, txt: N("15 s (jusqu'à 30 s avec les kills). Son +50 % de dégâts crit contre les boss n'est pas compté ici.") },
    { id: "syn", type: "case", si: "capa", nom: N("Synergie Dungeon Experts (3 Leveling)"), e: { dmg: 15 } }
  ],
  "Lord": [{ id: "niveau", type: "barre", nom: N("Niveau"), max: 100, pas: 1, par: { dmg: 1 }, txt: N("+1 % de dégâts par niveau (son niveau est gardé partout).") }],
  "Mab (100%)": [
    { id: "anger", type: "case", etoiles: 3, nom: N("Anger à 100 %"), e: { dmg: 25 }, txt: N("Au maximum, après 25 coups (3★).") },
    { id: "animosity", type: "case", etoiles: 3, nom: N("Animosity à 100 %"), e: { cd: 25 } },
    { id: "ecstasy", type: "case", etoiles: 3, nom: N("Ecstasy à 100 %"), e: { vit: 25 } },
    { id: "rejection", type: "case", etoiles: 3, nom: N("Rejection à 100 %"), e: { ampli: 25 }, txt: N("L'ennemi devient 25 % Vulnerable.") }
  ],
  "Maturo (Fox)": [{ id: "lien", type: "case", auto: true, nom: N("Lien Indra & Asura (Tasuke (Susan) posé)"), e: { dmg: 10 } }],
  "Maturo (Sage)": [{ id: "sage", type: "case", nom: "Sage Mode", e: { vit: -10, cc: 10 }, txt: N("Synergie Team 7 : 120 s, après 500 s posé.") }],
  "Mozzarella": [{ id: "rot", type: "barre", nom: N("Rotation pendant Scan (synergie Ball Race)"), max: 7, pas: 1, unite: N("cumuls"), par: { vit: 3, cc: 2 } }],
  "Powder": [
    { id: "spin", type: "barre", nom: "Spin Up", max: 6, pas: 1, unite: N("cumuls"), par: { vit: 5 }, txt: N("+5 % de vitesse par attaque, perdu après 3 s sans attaquer.") },
    { id: "excited", type: "case", nom: "Get Excited!", e: { vit: 40 }, txt: N("6 s après un kill d'Elite ou de Boss.") }
  ],
  "President": [{ id: "capa", type: "case", capa: true, nom: "Love Train", e: { vit: 10 }, txt: N("15 s. Avec 3 Ball Race posés, les alliés à côté de lui gagnent +20 % de vitesse d'attaque.") }],
  "Radama": [{ id: "lust", type: "barre", nom: "Bloodlust", max: 50, pas: 1, paliers: [[25, { dmg: 10, cc: 10 }]], txt: N("+3 par kill (+5 à 3★), perdu après 10 s sans kill. À 25 : +10 % de dégâts et +10 % de chance de crit.") }],
  "Raijin": [{ id: "capa", type: "case", capa: true, nom: "Raijin", e: { dmg: 40, vit: 40 }, txt: N("15 s.") }],
  "Rio (Heaven)": [{ id: "capa", type: "case", capa: true, auto: true, nom: "The World, Over Heaven", e: { dmg: 36, vit: 14, cc: 14, cd: 14, ampli: 14 }, txt: N("14 s, pour toute la team : +36 % de dégâts, +14 % de vitesse, de chance de crit et de dégâts crit, ennemis 14 % Vulnerable.") }],
  "Run": [
    { id: "capa", type: "case", capa: true, nom: "Predator Eye", e: { cc: 50, cd: 100 }, txt: N("10 s, contre les ennemis ralentis, étourdis ou arrêtés dans le temps.") },
    { id: "destroyer", type: "case", auto: true, nom: N("Destroyer Mode (2 voisins Egoist)"), e: { dmg: 20, cd: 10 } },
    { id: "egoist", type: "barre", auto: true, nom: N("Egoist posés (synergie, 3 ou plus)"), max: 10, pas: 1, seuil: 3, par: { dmg: 5, cd: 10 } }
  ],
  "Snake": [{ id: "kab", type: "case", etoiles: 3, nom: "Kaburamaru", e: { cc: 10 }, txt: N("+10 % de chance de crit contre l'ennemi qu'il frappe (3★).") }],
  "Snake (Marked)": mark(),
  "Sound": [{ id: "score", type: "barre", nom: "Score", max: 10, pas: 1, par: { vit: 1 }, txt: N("+1 % de vitesse d'attaque par Score (touche les 5 notes de musique).") }],
  "Streetkid (Ts)": [
    { id: "capa", type: "case", capa: true, nom: "Immunoblocker", e: { dmg: 10, cd: 20, vit: 25 }, txt: N("8 s.") },
    { id: "psycho", type: "case", nom: "Cyberpsycho", e: { dmg: 20, vit: 30, cd: 40 }, txt: N("Pour toujours après 12 min (il peut alors taper ses alliés).") },
    { id: "chrome", type: "barre", etoiles: 3, nom: "Chromed Out", max: 10, pas: 1, unite: N("cumuls"), par: { cc: 2, cd: 5 } },
    { id: "edge", type: "case", etoiles: 3, nom: "The Edge", e: { cd: 50 }, txt: N("Quand il reste moins de 1 min avant Cyberpsycho (3★).") },
    { id: "runner", type: "barre", nom: N("Crits d'affilée (synergie Edgerunner)"), max: 100, pas: 1, par: { cd: 1 } },
    { id: "sande", type: "case", nom: N("Sandevistan (lien avec Crusher)"), e: { cc: 10, vit: 20, cd: 30 }, txt: N("8 s après un kill de Boss.") }
  ],
  "Superstar": [
    { id: "hype", type: "barre", nom: "Hype", max: 35, pas: 5, unite: "%", par: { dmg: 1 }, txt: N("+5 % de dégâts tous les 5 Hype, jamais perdu.") },
    { id: "stern", type: "case", nom: N("Synergie Sternritter (3 Quincy Blood)"), copie: { de: "hype", stat: "cd" }, txt: N("Le même bonus en dégâts crit.") }
  ],
  "Tasuke (Susan)": [
    { id: "capa", type: "case", capa: true, nom: "Rinnegan", e: { cc: 10, cd: 20, dmg: 15 }, e3: { cc: 20, cd: 30, dmg: 25 }, txt: N("30 s après sa capacité (plus fort à 3★).") },
    { id: "lien", type: "case", auto: true, nom: N("Lien Indra & Asura (Maturo (Fox) posé)"), e: { dmg: 10 } }
  ],
  "Tiger (Beast)": [{ id: "capa", type: "case", capa: true, nom: "Beast Rage", e: { cd: 30, dmg: 15 }, txt: N("Pour 3 attaques (5 à 3★).") }],
  "Tonjira (Marked)": mark(),
  "Tonjira (Sun)": [
    { id: "capa", type: "case", capa: true, nom: "Hinokami Kagura", e: { vit: 10 }, txt: N("45 s (60 s avec 3 Slayer). Ses brûlures ne sont pas comptées.") },
    { id: "syn", type: "case", si: "capa", nom: N("Synergie Demon Corps (3 Slayer)"), e: { dmg: 5 } }
  ],
  "Totako (The World)": [
    { id: "prec", type: "case", nom: "Star Platinum's Precision", e: { dmg: 25 }, txt: N("50 Time Experience : contre les ennemis ralentis, étourdis ou arrêtés.") },
    { id: "speed", type: "barre", nom: "Star Platinum's Speed", max: 25, pas: 5, unite: "%", par: { vit: 1 }, txt: N("75 Time Experience.") }
  ],
  "Wind": [
    { id: "hunter", type: "case", nom: N("Après un kill (synergie Hunter Mark)"), e: { vit: 25 }, txt: N("+25 % de vitesse d'attaque pendant 5 s.") },
    { id: "hashira", type: "barre", etoiles: 3, nom: N("Coups sur le même gros ennemi (3★)"), max: 100, pas: 1, par: { dmg: 1 } }
  ],
  "Wind (Marked)": mark()
};

/* durée des capacités qui buffent (texte du jeu), pour dire combien de temps elles sont actives */
var DUREES_CAPA = { "Asura": 20, "Bald (Serious)": 15, "Blaze": 60, "Crimson": 10, "Fire Captain": 60, "Joe (Act 1)": 10, "Joe (Act 2)": 10, "Joe (Act 3)": 10, "Johi": 25, "Light": 15,
  "President": 15, "Raijin": 15, "Rio (Heaven)": 14.36, "Run": 10, "Streetkid (Ts)": 8, "Tasuke (Susan)": 30, "Tonjira (Sun)": 45 };
Object.keys(DUREES_CAPA).forEach(function (n) { (MECA[n] || []).forEach(function (x) { if (x.capa) x.duree = DUREES_CAPA[n]; }); });

/* persos qui boostent les autres. simu : ce que le simulateur ajoute quand on coche (cible : "M", "P", un tag, voisin) ;
   equipe(c, i) : la règle du créateur de team (c = la team, i = la place du perso qui boost). */
var SOUTIENS = [
  { de: "Tote", e: { dmg: 15, vit: 10 }, txt: N("+15 % de dégâts et +10 % de vitesse d'attaque à tous les alliés (toujours actif, un seul par team).") },
  { de: "Meeku", par: { dmg: 2 }, base: { dmg: 10 }, param: { nom: N("Étoiles de Meeku"), max: 10, defaut: 10 }, txt: N("+10 % de dégâts à tous les alliés, +2 % par étoile de Meeku (toujours actif, un seul par team).") },
  { de: "Apa", e: { spa: 5 }, txt: N("−5 % de temps entre 2 attaques pour toute la team (−10 % avec la synergie Adventurer's Party).") },
  { de: "Kazuma", e: { cc: 5 }, txt: N("+5 % de chance de crit pour toute la team (+10 % avec la synergie Adventurer's Party).") },
  { de: "Explosion", cible: "M", e: { dmg: 10 }, txt: N("+10 % de dégâts aux persos Magiques (+20 % avec la synergie Adventurer's Party).") },
  { de: "Griffon (Light)", voisin: true, e: { cd: 35, cc: 5 }, txt: N("+35 % de dégâts crit et +5 % de chance de crit à ses 2 voisins.") },
  { de: "Karusa", cible: "Team 7", e: { cd: 25 }, txt: N("Synergie Team 7 : +25 % de dégâts crit aux persos Team 7.") },
  { de: "UwU", cible: "Quincy Blood", e: { vit: 10 }, txt: N("Synergie Quincy Blood : +10 % de vitesse d'attaque aux persos Quincy Blood.") },
  { de: "Rio (Heaven)", capa: true, e: { dmg: 36, vit: 14, cc: 14, cd: 14, ampli: 14 }, txt: N("Capacité (14 s) : +36 % de dégâts, +14 % de vitesse, de chance de crit et de dégâts crit à toute la team, ennemis 14 % Vulnerable.") },
  { de: "Johi", capa: true, par: { vit: 2 }, param: { nom: N("Persos de l'élément le plus présent"), max: 10, defaut: 5 }, txt: N("Capacité Booster (25 s) : +2 % de vitesse d'attaque à toute la team par perso de l'élément le plus présent (+3 % avec 3 Leveling).") },
  { de: "Joe (Act 3)", capa: true, voisin: 3, e: { vit: 10, cc: 15 }, txt: N("Capacité (10 s) : +10 % de vitesse d'attaque et +15 % de chance de crit aux alliés à 3 cases de lui.") },
  { de: "Joe (Act 2)", capa: true, voisin: 2, e: { vit: 5, cc: 10 }, txt: N("Capacité (10 s) : +5 % de vitesse d'attaque et +10 % de chance de crit aux alliés à 2 cases de lui.") },
  { de: "Joe (Act 1)", capa: true, voisin: 1, e: { vit: 3, cc: 5 }, txt: N("Capacité (10 s) : +3 % de vitesse d'attaque et +5 % de chance de crit aux alliés à 1 case de lui.") },
  { de: "Blaze", capa: true, e: { dmg: 10 }, txt: N("Synergie The Pillars (3 Hashira) : sa capacité donne +10 % de dégâts à toute la team pendant 60 s.") },
  { de: "President", capa: true, voisin: 1, e: { vit: 20 }, txt: N("Synergie Ball Race : pendant Love Train, +20 % de vitesse d'attaque aux alliés à côté de lui.") },
  { de: "Insect", cible: "Slayer", par: { mult: 3 }, param: { nom: "Wisteria", max: 10, defaut: 10 }, txt: N("Synergie Demon Corps (3 Slayer) : l'ennemi prend +3 % de dégâts des persos Slayer par Wisteria (jusqu'à 10).") },
  { de: "Crimson", capa: true, cible: "P", e: { ampli: 20 }, txt: N("Capacité : les ennemis sont 20 % Broken pendant 10 s.") },
  { de: "Maturo (Fox)", cible: "M", e: { ampli: 10 }, txt: N("Ses orbes rendent les ennemis Exposed : +10 % de dégâts Magiques reçus.") },
  { de: "Shaman", e: { ampli: 10 }, txt: N("Une attaque sur 3 rend les ennemis touchés 10 % Vulnerable pendant 10 s.") },
  { de: "Joe (Act 4)", e: { ampli: 10 }, txt: N("Infinite Spin rend l'ennemi jusqu'à 10 % Vulnerable (20 % à 3★).") }
];
var SOUTIEN = {}; SOUTIENS.forEach(function (s) { SOUTIEN[s.de] = s; });

/* ---------------- calcul des effets ---------------- */
function exVide() { return { dmg: 0, mult: [], ampli: 0, vit: [], spa: [], cc: 0, cd: 0, lignes: [] }; }
function ajouteEffets(ex, e, fois, texte) {
  fois = fois == null ? 1 : fois;
  Object.keys(e || {}).forEach(function (k) {
    var v = e[k] * fois; if (!v) return;
    if (k === "vit" || k === "spa" || k === "mult") ex[k].push(v);
    else if (k === "ampli") ex.ampli = Math.max(ex.ampli, v);
    else ex[k] += v;
  });
  if (texte) ex.lignes.push(texte);
}
function fusionEx(a, b) {
  var r = exVide();
  [a, b].forEach(function (x) {
    if (!x) return;
    r.dmg += x.dmg || 0; r.cc += x.cc || 0; r.cd += x.cd || 0; r.ampli = Math.max(r.ampli, x.ampli || 0);
    ["vit", "spa", "mult"].forEach(function (k) { (x[k] || []).forEach(function (v) { r[k].push(v); }); });
    (x.lignes || x.recus || []).forEach(function (t) { r.lignes.push(t); });
  });
  return r;
}
/* résumé d'effets en texte : « +15 % de dégâts, +10 % de vitesse » */
function texteEffets(e) {
  var NOMS = { dmg: N("de dégâts"), mult: N("de dégâts subis par l'ennemi"), ampli: N("amplificateur"), vit: N("de vitesse d'attaque"), spa: N("de temps entre 2 attaques"), cc: N("de chance de crit"), cd: N("de dégâts crit") };
  return Object.keys(e).filter(function (k) { return e[k]; }).map(function (k) {
    var v = Math.round(e[k] * 1000) / 1000;
    return (k === "spa" ? "−" : v > 0 ? "+" : "") + pct(v) + " " + T(NOMS[k]);
  }).join(", ");
}
function optionsDe(p) { return (p && MECA[p.n]) || []; }
function optionsDefaut(nom) {
  var o = {};
  optionsDe(PAR_NOM[nom]).forEach(function (x) { if (x.defaut) o[x.id] = true; });
  return o;
}
/* effet d'une option avec sa valeur (nombre pour une barre, true / nombre pour une case) */
function effetOption(x, v, b, opts) {
  if (x.etoiles && (b.etoiles || 0) < x.etoiles) return null;
  if (x.si && !opts[x.si]) return null;
  if (x.type === "barre") {
    v = +v || 0; if (!v || (x.seuil && v < x.seuil)) return null;
    if (x.paliers) { var e = null; x.paliers.forEach(function (pa) { if (v >= pa[0]) e = pa[1]; }); return e; }
    var r = {}; Object.keys(x.par).forEach(function (k) { r[k] = x.par[k] * v; }); return r;
  }
  if (!v) return null;
  if (x.copie) { var src = optionsDe(PAR_NOM[b.perso]).filter(function (y) { return y.id === x.copie.de; })[0]; var vs = +opts[x.copie.de] || 0; if (!src || !vs) return null; var c = {}; c[x.copie.stat] = vs; return c; }
  if (x.par) { var n = typeof v === "number" ? v : (x.param ? x.param.defaut : 1); var q = {}; Object.keys(x.par).forEach(function (k) { q[k] = x.par[k] * n; }); return q; }
  return (b.etoiles >= 3 && x.e3) ? x.e3 : x.e;
}
/* effets des réglages du perso (barres, capacité, forme) ; enEquipe : les options « auto » sont calculées par la team */
function effetsPerso(p, b, enEquipe) {
  var ex = exVide(), opts = b.opts || {};
  optionsDe(p).forEach(function (x) {
    if (enEquipe && x.auto) return;
    var e = effetOption(x, opts[x.id], b, opts);
    if (e) ajouteEffets(ex, e, 1, T(x.nom) + dp() + texteEffets(e));
  });
  return ex;
}
/* boosts des alliés cochés dans le simulateur (b.soutiens) */
function effetsSoutiens(p, b) {
  var ex = exVide(), s = b.soutiens || {};
  Object.keys(s).forEach(function (de) {
    var x = SOUTIEN[de], v = s[de]; if (!x || !v || de === p.n) return;
    if (x.cible === "M" || x.cible === "P") { if (p.ca !== x.cible && p.ca !== "X") return; }
    else if (x.cible && (p.tags || []).indexOf(x.cible) < 0) return;
    var e = x.e;
    if (x.par) { var n = typeof v === "number" ? v : x.param.defaut; e = {}; Object.keys(x.par).forEach(function (k) { e[k] = x.par[k] * n + ((x.base || {})[k] || 0); }); }
    ajouteEffets(ex, e, 1, de + dp() + texteEffets(e));
  });
  return ex;
}
/* garde seulement des réglages valides pour ce perso */
function optionsValides(p, opts) {
  var r = {}; opts = opts || {};
  optionsDe(p).forEach(function (x) {
    var v = opts[x.id];
    if (x.type === "barre") { v = Math.max(0, Math.min(x.max, +v || 0)); if (v) r[x.id] = v; }
    else if (x.param && typeof v === "number") r[x.id] = Math.max(0, Math.min(x.param.max, v));
    else if (x.defaut) r[x.id] = v === undefined ? true : !!v;
    else if (v) r[x.id] = true;
  });
  return r;
}
function soutiensValides(s) {
  var r = {}; s = s || {};
  Object.keys(s).forEach(function (de) { var x = SOUTIEN[de], v = s[de]; if (!x || !v) return; r[de] = x.param && typeof v === "number" ? Math.max(0, Math.min(x.param.max, v)) : true; });
  return r;
}

/* ---------------- règles du créateur de team pour ces boosts (en plus de REGLES_BOOSTS) ---------------- */
var REGLES_CAPA = [
  { de: "Johi", fn: function (c, i) { if (!c.opt(i, "capa")) return; var n = c.elementMax(), v = (c.syn("Leveling") ? 3 : 2) * n; c.tous(function (j) { c.donne(i, j, "vit", v, T("Johi, Booster : +{v} % de vitesse d'attaque", { v: v })); }); } },
  { de: "Rio (Heaven)", fn: function (c, i) { if (!c.opt(i, "capa")) return; c.tous(function (j) { c.donneE(i, j, { dmg: 36, vit: 14, cc: 14, cd: 14, ampli: 14 }, T("Rio (Heaven), The World, Over Heaven")); }); } },
  { de: "Blaze", fn: function (c, i) { if (c.opt(i, "capa") && c.syn("Hashira")) c.tous(function (j) { c.donne(i, j, "dmg", 10, T("Blaze, Ninth Form : +10 % de dégâts")); }); } },
  { de: "President", fn: function (c, i) { if (c.opt(i, "capa") && c.syn("Ball Race")) c.proches(i, 1).forEach(function (j) { if (j !== i) c.donne(i, j, "vit", 20, T("President, Love Train : +20 % de vitesse d'attaque")); }); } },
  { de: "Insect", fn: function (c, i) { var w = +((c.b(i).opts || {}).wis) || 0; if (w && c.syn("Slayer")) c.tous(function (j) { if (j !== i && c.aTag(j, "Slayer")) c.donne(i, j, "mult", 3 * w, T("Insect, Wisteria : +{v} % de dégâts subis", { v: 3 * w })); }); } },
  { de: "Crimson", fn: function (c, i) { if (c.opt(i, "capa")) c.tous(function (j) { if (c.p(j).ca === "P" || c.p(j).ca === "X") c.donne(i, j, "ampli", 20, T("Crimson, Crimson Slash : ennemis 20 % Broken")); }); } }, // Broken : seulement les dégâts Physiques
  { de: "Maturo (Fox)", fn: function (c, i) {
    c.tous(function (j) { if (c.p(j).ca === "M") c.donne(i, j, "ampli", 10, T("Maturo (Fox) : ennemis Exposed, +10 % de dégâts Magiques")); });
    if (c.place("Tasuke (Susan)")) c.donne(i, i, "dmg", 10, T("Maturo (Fox), lien Indra & Asura : +10 % de dégâts"));
  } },
  { de: "Tasuke (Susan)", fn: function (c, i) { if (c.place("Maturo (Fox)")) c.donne(i, i, "dmg", 10, T("Tasuke (Susan), lien Indra & Asura : +10 % de dégâts")); } },
  { de: "Shaman", fn: function (c, i) { c.tous(function (j) { c.donne(i, j, "ampli", 10, T("Shaman : ennemis 10 % Vulnerable")); }); } },
  { de: "Joe (Act 4)", fn: function (c, i) { var v = (c.b(i).etoiles || 0) >= 3 ? 20 : 10; c.tous(function (j) { c.donne(i, j, "ampli", v, T("Joe (Act 4) : ennemis {v} % Vulnerable", { v: v })); }); } },
  { de: "Junwo (Monarch)", fn: function (c, i) {
    if (c.place("Crimson")) c.donne(i, i, "dmg", 10, T("Junwo (Monarch), lien Crimson : +10 % de dégâts"));
    if (c.place("Ant")) c.donne(i, i, "cd", 30, T("Junwo (Monarch), lien Ant : +30 % de dégâts crit"));
  } }
];
[["Joe (Act 1)", 1, 3, 5], ["Joe (Act 2)", 2, 5, 10], ["Joe (Act 3)", 3, 10, 15]].forEach(function (j) {
  REGLES_CAPA.push({ de: j[0], fn: function (c, i) {
    if (!c.opt(i, "capa")) return;
    c.proches(i, j[1]).forEach(function (k) { c.donneE(i, k, { vit: j[2], cc: j[3] }, T("{nom}, Herbal Tea : +{v} % de vitesse et +{c} % de chance de crit", { nom: j[0], v: j[2], c: j[3] })); });
  } });
});

/* ---------------- réglages à l'écran (simulateur et créateur de team) ----------------
   enEquipe : dans le créateur de team, les options « auto » sont cachées, sauf la capacité (case « Capacité active »). */
function texteRecharge(x, capa) {
  if (!x.capa || !capa) return "";
  var t = x.duree ? T("Recharge {s}, active environ {v} du temps.", { s: secondes(dec(capa.eff)), v: pct(Math.min(100, Math.round(x.duree / capa.eff * 1000) / 10)) }) : T("Recharge {s}.", { s: secondes(dec(capa.eff)) });
  return capa.fixe ? t + " " + T("(pas touchée par la réduction de recharge)") : t;
}
function htmlOptions(p, b, enEquipe, capa) {
  var opts = b.opts || {};
  return optionsDe(p).filter(function (x) { return !enEquipe || !x.auto || x.capa; }).map(function (x) {
    var manque = x.etoiles && (b.etoiles || 0) < x.etoiles ? T("Il faut {n}★.", { n: x.etoiles }) : x.si && !opts[x.si] ? T("Seulement avec l'option du dessus.") : "";
    var nom = (x.capa ? T("Capacité") + " · " : "") + T(x.nom);
    var aide = (x.txt ? T(x.txt) : "") + (texteRecharge(x, capa) ? " " + texteRecharge(x, capa) : "") + (manque ? " " + manque : "");
    var e = effetOption(x, opts[x.id], b, opts), effet = e ? '<span class="opt-effet">' + texteEffets(e) + "</span>" : "";
    if (x.type === "barre") {
      var v = +opts[x.id] || 0, un = x.unite ? (x.unite === "%" ? signePct() : " " + T(x.unite)) : "";
      return '<div class="opt' + (manque ? " off" : "") + '"><label class="opt-barre"><span>' + esc(nom) + " <b>" + dec(v) + un + "</b> / " + dec(x.max) + un + '</span><input type="range" min="0" max="' + x.max + '" step="' + x.pas + '" value="' + v + '" data-opt="' + x.id + '" data-un="' + esc(un) + '"></label>' + effet + (aide ? '<span class="aide">' + esc(aide) + "</span>" : "") + "</div>";
    }
    var coche = !!opts[x.id], param = "";
    if (x.param && coche && !(enEquipe && x.auto)) {
      var pv = typeof opts[x.id] === "number" ? opts[x.id] : x.param.defaut;
      param = '<label class="opt-barre"><span>' + esc(T(x.param.nom)) + " <b>" + pv + '</b></span><input type="range" min="0" max="' + x.param.max + '" step="1" value="' + pv + '" data-opt-param="' + x.id + '"></label>';
    }
    return '<div class="opt' + (manque ? " off" : "") + '"><label class="opt-case"><input type="checkbox" data-opt="' + x.id + '"' + (coche ? " checked" : "") + "> " + esc(nom) + "</label>" + param + effet + (aide ? '<span class="aide">' + esc(aide) + "</span>" : "") + "</div>";
  }).join("");
}
/* lit un réglage changé à l'écran et l'écrit dans le build ; renvoie true si quelque chose a changé */
function lireOption(cible, b) {
  b.opts = b.opts || {};
  var id = cible.getAttribute("data-opt"), idp = cible.getAttribute("data-opt-param");
  if (idp) { b.opts[idp] = +cible.value; return true; }
  if (!id) return false;
  if (cible.type === "checkbox") {
    var x = optionsDe(PAR_NOM[b.perso]).filter(function (y) { return y.id === id; })[0];
    b.opts[id] = cible.checked ? (x && x.param ? x.param.defaut : true) : (x && x.defaut ? false : 0);
    if (!cible.checked && !(x && x.defaut)) delete b.opts[id];
  } else b.opts[id] = +cible.value;
  return true;
}
/* la liste des persos qui boostent les autres, avec une case par perso (simulateur) */
function htmlSoutiens(p, b) {
  var s = b.soutiens || {};
  return SOUTIENS.map(function (x) {
    if (x.de === p.n) return "";
    var touche = !x.cible || ((x.cible === "M" || x.cible === "P") ? (p.ca === x.cible || p.ca === "X") : (p.tags || []).indexOf(x.cible) >= 0);
    var coche = !!s[x.de], param = "";
    if (x.param && coche) {
      var pv = typeof s[x.de] === "number" ? s[x.de] : x.param.defaut;
      param = '<label class="opt-barre"><span>' + esc(T(x.param.nom)) + " <b>" + pv + '</b></span><input type="range" min="0" max="' + x.param.max + '" step="1" value="' + pv + '" data-soutien-param="' + esc(x.de) + '"></label>';
    }
    return '<div class="opt' + (touche ? "" : " off") + '"><label class="opt-case"><input type="checkbox" data-soutien="' + esc(x.de) + '"' + (coche ? " checked" : "") + (touche ? "" : " disabled") + "> <b>" + esc(x.de) + "</b>" + (x.capa ? ' <span class="chip">' + T("capacité") + "</span>" : "") + (x.voisin ? ' <span class="chip">' + (x.voisin === true ? T("voisin") : T("à {n} cases", { n: x.voisin })) + "</span>" : "") + "</label>" + param +
      '<span class="aide">' + esc(T(x.txt)) + (touche ? "" : " " + T("Ne touche pas ce perso.")) + "</span></div>";
  }).join("");
}
function lireSoutien(cible, b) {
  b.soutiens = b.soutiens || {};
  var de = cible.getAttribute("data-soutien"), dp2 = cible.getAttribute("data-soutien-param");
  if (dp2) { b.soutiens[dp2] = +cible.value; return true; }
  if (!de) return false;
  var x = SOUTIEN[de];
  if (cible.checked) b.soutiens[de] = x && x.param ? x.param.defaut : true; else delete b.soutiens[de];
  return true;
}
