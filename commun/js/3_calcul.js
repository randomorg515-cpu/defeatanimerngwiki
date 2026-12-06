"use strict";
/* ---------------- calcul ---------------- */
function lireNombre(txt) {
  if (txt === null || txt === undefined) return NaN;
  var s = String(txt).trim().replace(/\s/g, "").replace(",", ".");
  var m = s.match(/^([\d.]+)([kmbt]?)$/i);
  if (!m) return NaN;
  var v = parseFloat(m[1]);
  var mult = { "": 1, k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[m[2].toLowerCase()];
  return v * mult;
}
function specialDe(p, id) { if (!p.ex || !SPECIAUX[p.ex]) return null; return SPECIAUX[p.ex].filter(function (s) { return s.id === id; })[0] || null; }
/* Le DPS affiché par le jeu = dégâts d'un coup ÷ temps entre 2 coups × coups critiques moyens × amélioration Unit Damage.
   Même calcul que le jeu : testé sur 8 persos posés, même chiffre au chiffre près. */
function calc(p, b, ex) {
  var dBase = lireNombre(b.base.dmg); if (!(dBase > 0)) dBase = p.d;
  var sBase = parseFloat(b.base.spa); if (!(sBase > 0)) sBase = p.s;
  var r = { dBase: dBase, sBase: sBase, ok: dBase > 0 && sBase > 0 };
  // boosts en combat : réglages du perso (barre, capacité, forme) + boosts des alliés (team ou cochés dans le simulateur)
  var enEquipe = !!(ex && ex.equipe);
  ex = fusionEx(ex, effetsPerso(p, b, enEquipe));
  if (!enEquipe) ex = fusionEx(ex, effetsSoutiens(p, b));
  r.boosts = ex;
  var et = ETOILES[b.etoiles], mut = MUT[b.mut], tr = TR[b.trait];
  var sp = specialDe(p, b.special), oeuf = !!(sp && sp.haut);
  var t = { dmg: 0, cdr: 0, cd: 0, cc: 0, acd: 0, dot: 0 };
  (oeuf ? [b.bas] : [b.haut, b.bas]).forEach(function (pc) { if (pc.set) { var v = 5 * pc.et; if (pc.main) t[pc.main] += v; if (pc.sub) t[pc.sub] += v; } });
  var setActif = (!oeuf && b.haut.set && b.haut.set === b.bas.set) ? b.haut.set : "";
  var typeSet = 0;
  if (setActif === "union" && (p.ca === "P" || p.ca === "X")) typeSet = 10;
  if (setActif === "emperor" && (p.ca === "M" || p.ca === "X")) typeSet = 10;
  var berserk = setActif === "berserker";
  var cdr = Math.min(t.cdr, 90);
  // dégâts d'un coup
  r.parts = { et: et, mut: mut.dmg, trait: 1 + tr.dmg / 100, dmg: 1 + t.dmg / 100, type: 1 + typeSet / 100, set: berserk ? 1.5 : 1, special: sp ? 1 + sp.v / 100 : 1, libre: 1 + b.libre.dmg / 100 };
  r.parts.equipe = (1 + ex.dmg / 100) * ex.mult.reduce(function (a, m) { return a * (1 + m / 100); }, 1) * (1 + ex.ampli / 100);
  r.coup = dBase * et * r.parts.mut * r.parts.trait * r.parts.dmg * r.parts.type * r.parts.set * r.parts.special * r.parts.libre * r.parts.equipe;
  // temps entre 2 coups
  r.tTrait = 1 + tr.spd / 100;
  r.tMut = mut.vit;
  r.tAcc = 1 - cdr / 100;
  r.tLibre = Math.max(1 + b.libre.spd / 100, 0.01);
  r.spa = sBase * r.tTrait / r.tMut * r.tAcc / r.tLibre;
  // boosts d'équipe : « +x % de vitesse d'attaque » divise le temps, « −x % SPA » le multiplie par (1 − x %)
  r.tBoost = 1;
  ex.vit.forEach(function (v) { r.tBoost /= Math.max(0.01, 1 + v / 100); }); ex.spa.forEach(function (v) { r.tBoost *= Math.max(0.01, 1 - v / 100); });
  r.spa *= r.tBoost;
  r.brut = r.ok ? r.coup / r.spa : 0;
  // coups critiques moyens (comptés dans le DPS affiché, coupés par le set Berserker)
  var fixe = CRIT_FIXE[p.n];
  r.ccFixe = !berserk && typeof fixe === "number";
  r.ccCompte = etat.nivCc;
  r.cc = berserk ? 0 : r.ccFixe ? fixe : Math.max(0, p.cc + r.ccCompte + tr.cc + mut.cc + t.cc + b.libre.cc + (ex ? ex.cc : 0));
  r.cdBonus = Math.max(0, tr.cd + t.cd + b.libre.cd + (ex ? ex.cd : 0));
  r.coupCrit = (1 + (p.cd + r.cdBonus) / 100) * mut.cdm;
  r.critF = 1 + Math.min(r.cc, 100) / 100 * (r.coupCrit - 1);
  r.compte = 1 + etat.nivDmg * 0.5 / 100;
  r.dps = r.brut * r.critF * r.compte;
  // recharge de la capacité active (ne change pas le DPS affiché). Règle du jeu :
  // trait + stats, limité à 50 %, puis Honored (−15 %) et Astral (−10 %) en plus (Update 14 : Astral aussi).
  var acdLim = tr.acd + t.acd + (mut.acdLibre ? 0 : mut.acd);
  r.acd = Math.min(Math.min(acdLim, 50) + (mut.acdLibre ? mut.acd : 0), 100);
  r.acdBloque = acdLim > 50;
  // recharge de la capacité en secondes : celle du jeu (ou celle de l'accessoire spécial), moins la réduction
  r.capa = null;
  var mCap = String(p.k || "").match(/\[CAPACITÉ\] (.+?) \(recharge (\d+(?:\.\d+)?) s\)/);
  if (mCap) {
    var cdB = +mCap[2], mSp = sp && String(sp.effet || "").match(/recharge (\d+(?:\.\d+)?) s/);
    if (mSp) cdB = +mSp[1];
    var cdFixe = /Unaffected by Ability Cooldown Reduction/i.test(p.k || "");
    r.capa = { nom: mCap[1], base: cdB, eff: cdFixe ? cdB : Math.round(cdB * (1 - r.acd / 100) * 10) / 10, fixe: cdFixe };
  }
  // en combat, au mieux : les bonus qui demandent une condition, comptés au maximum
  var s = SET[setActif];
  r.cond = s && s.combat ? s.combat : 0;
  // sets à condition : seulement si le perso peut la remplir, et en moyenne sur le combat
  var cdCap = (String(p.k || "").match(/\[CAPACITÉ\][^\n]*\(recharge (\d+) s\)/) || [])[1];
  var cdEff = function (cd) { return cd * (1 - r.acd / 100); };
  r.condInfo = null;
  if (setActif === "crimson") {
    // +10 % pendant 10 s à chaque invocation (max +30 %) : en moyenne 10 % × 10 s ÷ temps entre 2 invocations
    var inv = p.inv || ["", 0, 0];
    var tous = inv[0] === "att" ? r.spa : inv[0] === "cap" ? cdEff(sp && sp.id === "daggers" ? 105 : inv[1]) : 0;
    r.cond = tous > 0 ? Math.round(Math.min(30, 100 / tous) * 10) / 10 : 0;
    r.condInfo = { set: "crimson", tous: tous, autres: !!inv[2], rien: !inv[0] && !inv[2] };
  } else if (setActif === "sorcerer") {
    // +20 % pendant 10 s quand la capacité active fait un contrôle (recharge 20 s)
    var ctlCap = (p.ctl || []).some(function (c) { return c[2] === "cap" && c[0] !== "copie"; });
    var tc = ctlCap && cdCap ? Math.max(20, cdEff(+cdCap)) : 0;
    r.cond = tc > 0 ? Math.round(20 * 10 / tc * 10) / 10 : 0;
    r.condInfo = { set: "sorcerer", tous: tc, rien: !tc };
  } else if (setActif === "ken" && !/Bleed|Hemorrhage/i.test(String(p.k || "").replace(/Laceration: functions the same as Bleed.*/g, ""))) {
    // la Laceration (« comme un Bleed ») ne déclenche pas le set Ken : le jeu le dit
    r.cond = 0;
    r.condInfo = { set: "ken", rien: true };
  }
  r.jason = (s && s.combatCd && /ghoul/i.test(p.tg)) ? s.combatCd : 0;
  r.boss = tr.boss; r.bas = tr.bas;
  var critCombat = 1 + Math.min(r.cc, 100) / 100 * ((1 + (p.cd + r.cdBonus + r.jason) / 100) * mut.cdm - 1);
  r.combat = r.brut * critCombat * r.compte * (1 + r.cond / 100) * (1 + r.boss / 100) * (1 + r.bas / 100);
  r.cdr = cdr; r.setActif = setActif; r.typeSet = typeSet; r.special = sp; r.totaux = t; r.oeuf = oeuf; r.berserk = berserk;
  return r;
}
// DPS du perso tout nu (0★, rien d'équipé), crits de base compris : ce que montre l'Index du jeu
function dpsNu(p) { return p.d > 0 && p.s > 0 ? p.d / p.s * (1 + p.cc / 100 * p.cd / 100) : 0; }

// perso « normal » pour comparer les traits et mutations : 10 % de crit, 25 % de dégâts crit, rien d'équipé
function persoTest() { return { n: "", ca: "P", cc: 10, cd: 25, d: 1, s: 1, tg: "", ex: "" }; }
