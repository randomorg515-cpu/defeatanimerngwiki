"use strict";
var PERSOS = window.DONNEES_PERSOS || [];
var PAR_NOM = {};
PERSOS.forEach(function (p) { PAR_NOM[p.n] = p; });

/* ---------------- règles du jeu ----------------
   Traits, mutations et accessoires : chiffres lus dans la base de données du jeu
   le 22/11/2026 (Update 14).
   Étoiles (Update 15, UnitInfoController / StarText.MULTIPLIERS) : 0★ à 5★, puis 6★ à 10★ (étoiles arc-en-ciel,
   avec le Limit Break). Micro-patch 1 de l'Update 15 (29/11, 5★ = ×3,3 de nouveau). Avant : Update 15 sortie
   {1, 1.4, 1.8, 2.2, 2.6, 3, 3.2, 3.4, 3.6, 3.8, 4} ; Update 14 {1, 1.5, 2.1, 2.73, 3, 3.3}. */
var ETOILES = [1, 1.46, 1.92, 2.38, 2.84, 3.3, 3.44, 3.58, 3.72, 3.86, 4.0];
var ETOILES_SURES = ETOILES.map(function () { return true; });
var ETOILES_MAX = ETOILES.length - 1, ETOILES_NORMALES = 5;
/* Prix des étoiles (Star-Up et Limit Break) : réponses du serveur du jeu (question « Info » de l'écran Star-Up,
   29/11/2026 : 78 prix, 0 écart). Passer de s★ à s+1★ coûte floor(5 × (s + 1) × prix de la mutation) Star Shards ;
   Exclusive, Limited et Champion jusqu'à 5★ : floor((3 + 3s) × prix de la mutation) Essence (Champion : Limited Essence).
   Au-delà de 5★ (étoiles arc-en-ciel), chaque étoile demande d'abord un Limit Break : 1 doublon du perso.
   Prix de la mutation = son PriceMultiplier (MutationDatabase), le même chiffre que ses dégâts. */
var PRIX_MUT = { none: 1, seraph: 3, genius: 3, honored: 3, angelic: 2.5, blossom: 2.5, astral: 2.5, diamond: 2, gold: 1.5 };
var ESSENCE_RARETE = { Exclusive: "Exclusive Essence", Limited: "Limited Essence", Champion: "Limited Essence" };
function coutEtoile(p, mut, s) {
  var m = PRIX_MUT[mut] || 1, ess = s < ETOILES_NORMALES && p ? ESSENCE_RARETE[p.ra] : null;
  return { n: Math.floor((ess ? 3 + 3 * s : 5 * (s + 1)) * m), objet: ess || "Star Shard", doublon: s >= ETOILES_NORMALES ? 1 : 0 };
}
/* dmg : dégâts ×dmg · vit : le temps entre 2 attaques est divisé par vit
   cc : + % chance crit · cdm : un coup critique fait ×cdm de plus
   acd : − % recharge de la capacité (acdLibre : en plus de la limite de 50 %) · special : pas dans les tirages normaux */
var MUTATIONS = [
  { id: "none", nom: "Aucune", dmg: 1, txt: "Pas de bonus", pour: "—", ou: "" },
  { id: "seraph", fr: "Séraphin", nom: "Seraph", dmg: 3, vit: 1.15, txt: "+15 % vitesse d'attaque", pour: "Tous les persos qui tapent beaucoup.", ou: "Météo Evangelion : 10 % · Dreamscape : 3,3 %", g: "S" },
  { id: "genius", fr: "Géniale", nom: "Genius", dmg: 3, cc: 15, cdm: 1.25, txt: "+15 % chance crit · crits ×1,25", pour: "Les builds qui ont déjà beaucoup de crit (Instinct, Berserker, Marksman, stats crit).", ou: "Météo Sakura : 10 % · Dreamscape : 3,3 %", g: "G" },
  { id: "honored", fr: "Honorable", nom: "Honored", dmg: 3, acd: 15, acdLibre: true, txt: "−15 % recharge de la capacité", pour: "Les persos qui vivent de leur capacité active.", ou: "Météo Celestial : 10 % · Dreamscape : 3,3 %", g: "H" },
  { id: "angelic", fr: "Angélique", nom: "Angelic", dmg: 2.5, vit: 1.1, txt: "+10 % vitesse d'attaque", pour: "Version faible de Seraph.", ou: "Météo Evangelion : 15 % · Dreamscape : 5 %", g: "S" },
  { id: "blossom", fr: "Floraison", nom: "Blossom", dmg: 2.5, cc: 10, cdm: 1.15, txt: "+10 % chance crit · crits ×1,15", pour: "Version faible de Genius.", ou: "Météo Sakura : 15 % · Dreamscape : 5 %", g: "G" },
  { id: "astral", fr: "Astrale", nom: "Astral", dmg: 2.5, acd: 10, acdLibre: true, txt: "−10 % recharge de la capacité", pour: "Version faible de Honored.", ou: "Météo Celestial : 15 % · Dreamscape : 5 %", g: "H" },
  { id: "diamond", fr: "Diamant", nom: "Diamond", dmg: 2, txt: "Rien d'autre que les dégâts", pour: "En attendant une mutation de météo.", ou: "À tout moment : 2,5 %" },
  { id: "gold", fr: "Or", nom: "Gold", dmg: 1.5, txt: "Rien d'autre que les dégâts", pour: "En attendant une mutation de météo.", ou: "À tout moment : 5 %" }
];
MUTATIONS.forEach(function (m) { if (!m.vit) m.vit = 1; if (!m.cdm) m.cdm = 1; m.cc = m.cc || 0; m.acd = m.acd || 0; m.g = m.g || ""; });
var MUT = {}; MUTATIONS.forEach(function (m) { MUT[m.id] = m; });
var GROUPES_MUT = { G: "Genius / Blossom", S: "Seraph / Angelic", H: "Honored / Astral" };

/* dmg : + % dégâts · spd : % sur le temps entre 2 attaques (−30 = 30 % plus court)
   cc / cd : + % chance crit / dégâts crit · acd : − % recharge de la capacité
   boss / bas : + % contre les boss / les ennemis sous 50 % de PV (seulement en combat) */
var TRAITS = [
  { id: "none", nom: "Aucun" },
  { id: "instinct", nom: "Instinct", rar: "Secret", chance: 0.01, pitie: 15000, dmg: 150, spd: -30, cc: 25, cd: 50, acd: 15 },
  { id: "psychic", nom: "Psychic", rar: "Secret", chance: 0.02, pitie: 7500, dmg: 125, spd: -35, cc: 15, cd: 30, acd: 30, autre: "Il faut ce trait pour faire évoluer Mab en Mab (100%)." },
  { id: "berserker", nom: "Berserker", rar: "Mythic", chance: 0.1, pitie: 1500, dmg: 100, cc: 25, cd: 50, autre: "Quand il tue, les dégâts en trop passent sur un ennemi proche (30 studs)." },
  { id: "limitless", nom: "Limitless", rar: "Mythic", chance: 0.25, pitie: 600, dmg: 75, spd: -25, autre: "Toutes les 10 attaques : −3 s sur la recharge de sa capacité." },
  { id: "hollow", nom: "Hollow", rar: "Mythic", chance: 0.4, pitie: 375, dmg: 60, autre: "+50 % de dégâts sur ses dégâts dans le temps (brûlure, saignement…)." },
  { id: "awakened", nom: "Awakened", rar: "Mythic", chance: 0.5, pitie: 300, dmg: 50, boss: 35, autre: "+35 % de dégâts contre les boss." },
  { id: "midas", nom: "Midas", rar: "Legendary", chance: 1, dmg: 30, autre: "Un ennemi tué a 3 % de chance de donner 2 fois plus d'or et d'XP." },
  { id: "blitz", nom: "Blitz", rar: "Legendary", chance: 3, spd: -30 },
  { id: "marksman", nom: "Marksman", rar: "Legendary", chance: 6, cc: 35, cd: 40 },
  { id: "assassin", nom: "Assassin", rar: "Legendary", chance: 9, dmg: 20, bas: 20, autre: "+20 % de dégâts contre les ennemis sous 50 % de PV." },
  { id: "precise", nom: "Precise", rar: "Rare", chance: 26.57, cc: 20 },
  { id: "superior", nom: "Superior", rar: "Rare", chance: 26.57, dmg: 10 },
  { id: "swift", nom: "Swift", rar: "Rare", chance: 26.57, spd: -10 }
];
TRAITS.forEach(function (t) { ["chance", "pitie", "dmg", "spd", "cc", "cd", "acd", "boss", "bas"].forEach(function (k) { if (typeof t[k] !== "number") t[k] = 0; }); t.rar = t.rar || ""; t.autre = t.autre || ""; });
var TR = {}; TRAITS.forEach(function (t) { TR[t.id] = t; });

/* Coups critiques : le DPS affiché par le jeu les compte en moyenne.
   Chance = 10 % + niveau Unit Crit Chance + trait + mutation + stats. Un crit fait (1 + (25 + trait + stats) / 100) × mutation.
   L'Index du jeu affiche DPS × 1,025 : 10 % de chance, 25 % de dégâts, sans les améliorations. */
var CRIT_FIXE = { "Bald (Serious)": 50 }; // son passif : 50 % de crit qui ne peut pas monter

var MAINS = [
  { id: "", nom: "Aucune" },
  { id: "dmg", nom: "Dégâts", en: "Damage Buff", effet: "+ % de dégâts sur chaque coup", main: true },
  { id: "cdr", nom: "Cooldown", en: "Cooldown Reduction", effet: "Moins de temps entre 2 attaques", main: true },
  { id: "cd", nom: "Dégâts crit", en: "Crit Damage", effet: "Les coups critiques font plus mal", main: true }
];
var SUBS = [
  { id: "", nom: "Aucune" },
  { id: "cc", nom: "Chance crit", en: "Crit Chance", effet: "Plus de coups critiques", main: true },
  { id: "acd", nom: "Cooldown capacité", en: "Ability CD Reduction", effet: "La capacité active revient plus vite", main: false },
  { id: "dot", nom: "Dégâts DOT", en: "DOT Damage Buff", effet: "Brûlures, saignements… font plus mal", main: false }
];
var SETS = [
  { id: "union", nom: "Union", haut: "Union Helmet", bas: "Union Wings", rar: "Secret", fr: "+10 % de dégâts Physiques", ou: "Craft : Secret Essence + Grimoire", compte: "Oui, si le perso est Physique" },
  { id: "emperor", nom: "Emperor", haut: "Emperor Hat", bas: "Emperor Sword", rar: "Secret", fr: "+10 % de dégâts Magiques", ou: "Craft : Secret Essence + Blaze", compte: "Oui, si le perso est Magique" },
  { id: "berserker", nom: "Berserker", haut: "Berserker Helmet", bas: "Berserker Armor", rar: "Cosmic", fr: "Dégâts ×1,5, mais plus aucun coup critique. Sur Slayer, les 2 pièces se bloquent et il évolue pour toujours en Slayer (Berserk).", ou: "Craft : Cosmic Essence + Cursed Iron", compte: "Oui (×1,5, sans crit)" },
  { id: "pirate", nom: "Pirate", haut: "Pirate Earring", bas: "Pirate Coat", rar: "Secret", fr: "+10 % de dégâts contre les boss", ou: "Craft : Secret Essence + Sand Crystal", compte: "Non, seulement contre un boss", combat: 10 },
  { id: "ken", nom: "Ken", haut: "Ken Mask", bas: "Ken Kagune", rar: "Mythic", fr: "Quand il fait saigner (Bleed ou Hemorrhage) : +15 % de dégâts pendant 10 s (ne se cumule pas). La Laceration ne compte pas.", ou: "RC Cells Shop, ou raid 11th Ward en Hard+", compte: "Non, seulement en combat", combat: 15 },
  { id: "jason", nom: "Jason", haut: "Jason Mask", bas: "Jason Kagune", rar: "Rare + Legendary", fr: "Persos « Ghoul » : +1 % de dégâts crit par kill (max +20 %, ne se perd jamais)", ou: "Butin du raid 11th Ward (Medium)", compte: "Non, seulement en combat", combatCd: 20 },
  { id: "sorcerer", nom: "Sorcerer", haut: "Sorcerer Glasses", bas: "Sorcerer Uniform", rar: "Divine", fr: "Quand sa capacité active fait un contrôle : +20 % de dégâts pendant 10 s (recharge 20 s)", ou: "Craft : Divine Essence + Cursed Orb", compte: "Non, seulement en combat", combat: 20 },
  { id: "crimson", nom: "Crimson", haut: "Crimson's Helmet", bas: "Crimson's Armor", rar: "Divine", fr: "Quand il invoque : +10 % de dégâts pendant 10 s (max +30 %)", ou: "Shadow Energy Shop, ou raid Crimson Gate en rang A+", compte: "Non, seulement en combat", combat: 30 },
  { id: "fireman", nom: "Fireman", haut: "Fireman Hat", bas: "Fireman Jacket", rar: "Legendary", fr: "Ses brûlures font +15 % de dégâts", ou: "Craft : Legendary Essence + Blaze", compte: "Non (brûlures)" },
  { id: "rio", nom: "Rio", haut: "Rio's Headband", bas: "Rio's Belt", rar: "Divine", fr: "Ses invocations ont +25 % de PV (recharge 10 s)", ou: "Blood Vial Shop, ou raid Egypt en Hard+", compte: "Non (invocations)" },
  { id: "streetkid", nom: "Streetkid", haut: "Streetkid's Jacket", bas: "Streetkid's Sandevistan", rar: "Cosmic", fr: "Les buffs qu'il reçoit sont ×1,2", ou: "12,5 % de chance au raid Night City World", compte: "Non (buffs d'alliés)" },
  { id: "joseph", nom: "Joseph", haut: "Joseph's Hat", bas: "Joseph's Hermit Purple", rar: "Rare", fr: "Ses kills donnent ×1,1 XP et ×1,1 or", ou: "Butin du raid Egypt (Medium)", compte: "Non (XP et or)" }
];
var SET = {}; SETS.forEach(function (s) { SET[s.id] = s; });
/* v : + % de dégâts (le jeu écrit DamageMultiplier = 1 + v/100). Case « Relic », sauf l'Egg qui prend la place du haut. */
var SPECIAUX = {
  daggers: [{ id: "daggers", nom: "Junwo's Daggers", pour: "Junwo (Monarch)", v: 100, rar: "Cosmic", effet: "Améliore Shadow Servants (recharge 105 s) : invoque Ant et Crimson pendant 35 s, plus 5 soldats de l'ombre.", ou: "Craft : Cosmic Essence + Shadow Soul + The System" }],
  cape: [{ id: "cape", nom: "Choi's Cape", pour: "Choi", v: 175, rar: "Divine", effet: "Flame Annihilation passe à 200 % (recharge 180 s). Ses attaques brûlent (3 × 10 %).", ou: "Craft : Divine Essence + Flaming Soul" }],
  key: [{ id: "key", nom: "Basement Key", pour: "Ereh", v: 175, rar: "Divine", effet: "Ses titans affaiblissent : les ennemis prennent +5 % de dégâts Magiques ou Physiques pendant 5 s.", ou: "Craft : Divine Essence + Research Note" }],
  wings: [{ id: "wings", nom: "Uwu's Wings", pour: "UwU", v: 350, rar: "Divine", effet: "Rien d'autre que les dégâts.", ou: "Guild Shop : 1500 Guild Coins" }],
  mask: [{ id: "mask", nom: "Cifer Mask", pour: "Qiora", v: 750, rar: "Secret", effet: "Segunda Etapa : il se transforme 45 s et ses attaques font 125 %.", ou: "Craft : Secret Essence + Portal" }],
  egg: [
    { id: "egg", nom: "Egg", pour: "Griffon", v: 0, rar: "Secret", haut: true, effet: "Prend la place de la pièce du haut. Gagne 1 sacrifice par ennemi tué avec sa marque. À 1000 sacrifices, il devient le Completed Egg.", ou: "Tour infinie, vagues 150+" },
    { id: "cegg", nom: "Completed Egg", pour: "Griffon", v: 0, rar: "Cosmic", haut: true, effet: "Prend la place de la pièce du haut. Sert à faire évoluer Griffon en Griffon (Dark).", ou: "Egg arrivé à 1000 sacrifices" }
  ]
};
var EPEES = [
  ["Blaze Sword", "Limitée", "75 000", "Roue des tickets de l'événement Slayer (Update 14)"],
  ["Skull Blaster", "Limitée", "70 000", "Événement Cyberpunk (Update 12), plus obtenable"],
  ["Stop Sign", "Limitée", "65 000", "Événement Steel Ball Run (Update 9), plus obtenable"],
  ["IXA", "Limitée", "40 000", "Événement Tokyo Ghoul (Update 7), plus obtenable"],
  ["Nail Sword", "Limitée", "40 % de plus que ta meilleure épée", "Événement Chainsaw Man (Update 2), plus obtenable"],
  ["Crimson's Sword", "Cosmic", "50 000", "Shadow Energy Shop"],
  ["Shogun Blade", "Cosmic", "24 000", "¥100B"],
  ["Starked Axe", "Cosmic", "20 514", "¥38B"],
  ["Executioner", "Divine", "17 534", "¥15B"],
  ["Ghoul Killer", "Divine", "14 985", "¥5.8B"],
  ["Serrated Katana", "Secret", "12 807", "¥2.3B"],
  ["Red Spear", "Secret", "10 946", "¥900M"],
  ["Blue Greatsword", "Mythic", "9 356", "¥350M"],
  ["Dark Blue Sword", "Mythic", "7 997", "¥140M"],
  ["Pirate Sword", "Legendary", "6 834", "¥55M"],
  ["Fan", "Legendary", "5 841", "¥22M"],
  ["Demon Scythe", "Epic", "4 992", "¥8.5M"],
  ["Ghoul Scythe", "Epic", "3 443", "¥3.3M"],
  ["Sun Axe", "Epic", "2 375", "¥1.3M"],
  ["Death Scythe", "Rare", "1 719", "¥500K"],
  ["Excalibur", "Rare", "1 242", "¥200K"],
  ["Soul Sword", "Rare", "894", "¥75K"],
  ["Scissor", "Uncommon", "664", "¥30K"],
  ["Buster", "Uncommon", "462", "¥12.5K"],
  ["Dragon Killer", "Uncommon", "332", "¥5K"],
  ["Splitter", "Common", "275", "¥2K"],
  ["Reaper Sword", "Common", "197", "¥500"],
  ["Katana", "Common", "147", "¥50"]
];
var SOURCES = { roll: "Invocation", craft: "Craft", robux: "Robux", plus: "Plus obtenable", tour: "Tour infinie", caisse: "Caisse exclusive", raid: "Raid", event: "Événement", forme: "Forme temporaire" };
var RARETES = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic", "Secret", "Divine", "Cosmic", "Limited", "Champion", "Exclusive"];

/* ---------------- état + sauvegarde ---------------- */
var CLE = "dar-simulateur-v1";
function lire() { try { return JSON.parse(localStorage.getItem(CLE) || "{}") || {}; } catch (e) { return {}; } }
function ecrire() { try { localStorage.setItem(CLE, JSON.stringify({ build: etat.build, gardes: etat.gardes, nivDmg: etat.nivDmg, nivCc: etat.nivCc, nivSlot: etat.nivSlot, teams: etat.teams, modeTeam: etat.modeTeam, modeMut: etat.modeMut, collection: etat.collection, mesPersos: etat.mesPersos, dureeEnnemi: etat.dureeEnnemi, teamsNommees: etat.teamsNommees })); } catch (e) { /* stockage bloqué : on continue sans */ } }
function pieceVide() { return { set: "", et: 3, main: "", sub: "" }; }
function buildVide(nom) {
  return { perso: nom, etoiles: 0, mut: "none", trait: "none", haut: pieceVide(), bas: pieceVide(), special: "", libre: { dmg: 0, spd: 0, cc: 0, cd: 0 }, base: { dmg: "", spa: "" }, opts: optionsDefaut(nom), soutiens: {} };
}
var sauve = lire();
/* améliorations du joueur : Unit Damage 0-10 (+0,5 % de dégâts par niveau), Unit Crit Chance 0-5 (+1 % de crit par niveau dans le DPS) */
function niveau(v, max, defaut) { v = parseInt(v, 10); return isFinite(v) ? Math.max(0, Math.min(max, v)) : defaut; }
var etat = { build: null, gardes: Array.isArray(sauve.gardes) ? sauve.gardes : [], nivDmg: niveau(sauve.nivDmg, 10, 10), nivCc: niveau(sauve.nivCc, 5, 5) };
/* noms du Trello devenus d'autres noms dans le jeu : les builds gardés avec l'ancien nom marchent encore */
var ANCIENS_NOMS = {};
PERSOS.forEach(function (p) { if (p.al) ANCIENS_NOMS[p.al] = p.n; });
/* Build max : le simulateur essaie toutes les mutations des tirages, tous les traits, les 2 sets qui comptent
   et toutes les stats, puis garde le meilleur. Le résultat ne dépend que du type du perso et de ses crits de base. */
var cacheClasse = {};
var PAIRES_MAIN = [["cdr", "cdr"], ["cdr", "dmg"], ["dmg", "dmg"], ["cdr", "cd"], ["dmg", "cd"], ["cd", "cd"]];
var PAIRES_SUB = [["cc", "cc"], ["cc", "acd"], ["acd", "acd"]];
function meilleurPour(p) {
  var fixe = CRIT_FIXE[p.n];
  var cle = p.ca + "|" + p.cc + "|" + p.cd + "|" + (typeof fixe === "number" ? fixe : "");
  if (cacheClasse[cle]) return cacheClasse[cle];
  var faux = { n: p.n, ca: p.ca, cc: p.cc, cd: p.cd, d: 1, s: 1, tg: "", ex: "" };
  var setType = p.ca === "M" ? "emperor" : "union";
  var best = null, bestV = -1;
  MUTATIONS.forEach(function (m) {
    if (m.special) return;
    TRAITS.forEach(function (t) {
      [setType, "berserker"].forEach(function (s) {
        PAIRES_MAIN.forEach(function (mm) {
          PAIRES_SUB.forEach(function (ss) {
            var b = buildVide(p.n);
            b.opts = {}; // le build max ne compte pas les barres ni les capacités (DPS affiché du jeu)
            b.etoiles = ETOILES_MAX; b.mut = m.id; b.trait = t.id;
            b.haut = { set: s, et: 3, main: mm[0], sub: s === "berserker" ? "acd" : ss[0] };
            b.bas = { set: s, et: 3, main: mm[1], sub: s === "berserker" ? "acd" : ss[1] };
            var v = calc(faux, b).dps;
            if (v > bestV * (1 + 1e-9)) { bestV = v; best = b; }
          });
        });
      });
    });
  });
  cacheClasse[cle] = best;
  return best;
}
function buildMax(nom) {
  var p = PAR_NOM[nom];
  if (!p) return buildVide(nom);
  var b = JSON.parse(JSON.stringify(meilleurPour(p)));
  b.perso = nom;
  b.opts = optionsValides(p, {}); // seulement ce qui est toujours actif (forme Marked)
  if (p.ex && SPECIAUX[p.ex]) {
    var meilleur = SPECIAUX[p.ex].slice().sort(function (a, c) { return c.v - a.v; })[0];
    if (meilleur.v > 0) b.special = meilleur.id;
  }
  return b;
}
function normaliser(b) {
  if (b && !PAR_NOM[b.perso] && ANCIENS_NOMS[b.perso]) b = Object.assign({}, b, { perso: ANCIENS_NOMS[b.perso] });
  if (!b || !PAR_NOM[b.perso]) return null;
  var v = buildVide(b.perso);
  v.etoiles = Math.max(0, Math.min(ETOILES_MAX, b.etoiles | 0));
  v.mut = MUT[b.mut] ? b.mut : "none";
  v.trait = TR[b.trait] ? b.trait : "none";
  ["haut", "bas"].forEach(function (k) { var s = b[k] || {}; v[k] = { set: SET[s.set] ? s.set : "", et: [1, 2, 3].indexOf(s.et) >= 0 ? s.et : 3, main: ["dmg", "cdr", "cd"].indexOf(s.main) >= 0 ? s.main : "", sub: ["cc", "acd", "dot"].indexOf(s.sub) >= 0 ? s.sub : "" }; });
  v.special = typeof b.special === "string" ? b.special : "";
  var l = b.libre || {}; v.libre = { dmg: +l.dmg || 0, spd: +l.spd || 0, cc: +l.cc || 0, cd: +l.cd || 0 };
  var ba = b.base || {}; v.base = { dmg: ba.dmg || "", spa: ba.spa || "" };
  v.opts = optionsValides(PAR_NOM[v.perso], b.opts);
  v.soutiens = soutiensValides(b.soutiens);
  return v;
}


/* ---------------- modes de team (l'état des teams est gardé sur toutes les pages) ---------------- */
var MODES = [
  { id: "raid", nom: N("Raid"), places: 5, txt: N("5 persos") },
  { id: "tour", nom: N("Tour infinie"), places: 10, txt: N("10 persos") },
  { id: "normal", nom: N("Normal"), places: 0, txt: N("2 à 10 persos (Unit Slot)") }
];
var MODE = {}; MODES.forEach(function (m) { MODE[m.id] = m; });
etat.teams = sauve.teams && typeof sauve.teams === "object" ? sauve.teams : {};
etat.modeTeam = MODE[sauve.modeTeam] ? sauve.modeTeam : "raid";
/* mutation conseillée : calculée pour chaque perso et chaque mode de jeu (mutations_conseil.js, champ p.mc) */
var MODES_MUT = [
  { id: "tour", nom: N("Tour infinie") },
  { id: "zones", nom: N("Zones (farm)") },
  { id: "raid", nom: N("Raids") },
  { id: "boss", nom: N("Raid de guilde et World Raid") }
];
etat.modeMut = MODES_MUT.some(function (m) { return m.id === sauve.modeMut; }) ? sauve.modeMut : "tour";
etat.nivSlot = Math.max(2, niveau(sauve.nivSlot, 10, 10));

/* ---------------- mes persos (collection du joueur, gardée dans le navigateur) ----------------
   collection[nom] = { e: étoiles 0-10, m: id de mutation, t: id de trait, x: [autres exemplaires { e, m, t }] } :
   seulement les persos que le joueur a. x n'existe que s'il a le même perso plusieurs fois. */
var MAX_EXEMPLAIRES = 20;
function exemplaireValide(x) { x = x || {}; return { e: Math.max(0, Math.min(ETOILES_MAX, x.e | 0)), m: MUT[x.m] ? x.m : "none", t: TR[x.t] ? x.t : "none" }; }
function collectionValide(c) {
  var out = {};
  if (!c || typeof c !== "object") return out;
  Object.keys(c).forEach(function (nom) {
    var n = PAR_NOM[nom] ? nom : ANCIENS_NOMS[nom]; if (!n || !PAR_NOM[n]) return;
    var x = c[nom] || {}, v = exemplaireValide(x);
    if (Array.isArray(x.x) && x.x.length) v.x = x.x.slice(0, MAX_EXEMPLAIRES - 1).map(exemplaireValide);
    out[n] = v;
  });
  return out;
}
/* tous les exemplaires d'un perso que le joueur a (le premier, puis les autres) */
function exemplaires(nom) { var c = etat.collection[nom]; return c ? [c].concat(c.x || []) : []; }
function nbExemplaires() { return Object.keys(etat.collection).reduce(function (s, n) { return s + exemplaires(n).length; }, 0); }
etat.collection = collectionValide(sauve.collection);
etat.mesPersos = sauve.mesPersos === true;
etat.dureeEnnemi = [30, 60, 120, 300].indexOf(sauve.dureeEnnemi) >= 0 ? sauve.dureeEnnemi : 60;
/* teams enregistrées avec un nom : [{ n: nom, m: mode, t: [build court (voir compacterBuild) ou 0] }] */
var MAX_TEAMS_NOMMEES = 30;
etat.teamsNommees = (Array.isArray(sauve.teamsNommees) ? sauve.teamsNommees : []).filter(function (x) {
  return x && typeof x.n === "string" && x.n.trim() && MODE[x.m] && Array.isArray(x.t);
}).slice(0, MAX_TEAMS_NOMMEES).map(function (x) { return { n: x.n.trim().slice(0, 40), m: x.m, t: x.t.slice(0, 10) }; });
function jeLAi(nom) { return !!etat.collection[nom]; }
function nbMesPersos() { return Object.keys(etat.collection).length; }
/* filtre « seulement mes persos » : actif si le joueur l'a coché et a au moins un perso */
function filtreMesPersos() { return etat.mesPersos && nbMesPersos() > 0; }
/* build d'un perso que le joueur a : ses étoiles, sa mutation et son trait ; le reste (sets, stats, accessoire) au mieux.
   k : quel exemplaire (0 = le premier) */
function buildMien(nom, k) {
  var b = buildMax(nom), c = exemplaires(nom)[k || 0] || etat.collection[nom];
  if (!c) return b;
  b.etoiles = c.e; b.mut = c.m; b.trait = c.t;
  return normaliser(b);
}

/* données du jeu : arbre, prestiges, familles, zones, raids, objets… (donnees/jeu.js) */
var JEU = window.DONNEES_JEU || {};
