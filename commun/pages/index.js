"use strict";
/* ---------------- simulateur : rendu ---------------- */
function persoCourant() { return PAR_NOM[etat.build.perso]; }
function choisirPerso(nom, garderBuild) {
  if (!PAR_NOM[nom]) return;
  if (garderBuild && etat.build) { var b = normaliser(Object.assign({}, etat.build, { perso: nom, base: { dmg: "", spa: "" } })); var p = PAR_NOM[nom]; if (!specialDe(p, b.special)) b.special = ""; etat.build = b; }
  else etat.build = buildVide(nom);
  rendreTout();
}
function rendreFiche() {
  var p = persoCourant();
  var setConseil = conseilSet(p);
  var statsTxt = p.d > 0 ? "" : '<p class="aide">' + T("Ses stats ne sont pas connues. Entre-les dans le mode créatif pour le tester.") + "</p>";
  var evo = "";
  if (p.de && p.de.length) evo += "<div><dt>" + T("Vient de") + "</dt><dd>" + p.de.map(lienPerso).join(", ") + "</dd></div>";
  if (p.ev && p.ev.length) evo += "<div><dt>" + T("Évolue en") + "</dt><dd>" + p.ev.map(lienPerso).join(", ") + "</dd></div>";
  el("fiche-perso").innerHTML =
    '<div class="fiche-entete">' + (p.im ? imagePerso(p, "fiche-img") : "") + '<div class="fiche-nom"><h2>' + esc(p.n) + '</h2><span class="vrai">' + esc(p.v) + (p.tg ? " · " + esc(p.tg) : "") + '</span><div class="chips">' + rarChip(p.ra) + typeChip(p.ca) + elChip(p) + sourceChip(p) + chipsRoles(p) + "</div></div></div>" +
    '<div class="stats">' +
      '<div class="stat"><span>' + T("Dégâts") + "</span><b>" + (p.d > 0 ? fmt(p.d) : "?") + (p.pl ? "+" : "") + "</b></div>" +
      '<div class="stat"><span>' + T("Attaque") + "</span><b>" + (p.s > 0 ? secondes(p.s) : "?") + "</b></div>" +
      '<div class="stat"><span>' + T("Crit") + "</span><b>" + pct(p.cc) + "</b></div>" +
      '<div class="stat"><span>' + T("Dégâts crit") + "</span><b>" + pct(p.cd) + "</b></div>" +
      '<div class="stat"><span>' + T("DPS nu") + "</span><b>" + fmt(dpsNu(p)) + "</b></div>" +
    "</div>" + statsTxt +
    (p.w ? "<p>" + esc(T(p.w)) + "</p>" : "") +
    (p.no ? '<p class="aide">' + esc(T(p.no)) + "</p>" : "") +
    '<dl class="conseils" style="margin:0">' +
      (setConseil ? "<div><dt>" + T("Set conseillé") + "</dt><dd>" + esc(setConseil) + "</dd></div>" : "") +
      (p.mc ? "<div><dt>" + T("Mutation") + "</dt><dd>" + blocMutation(p) + "</dd></div>" : "") +
      (p.sy && p.sy.nom ? "<div><dt>" + T("Synergie") + "</dt><dd>" + esc(p.sy.nom) + (p.sy.condition ? dp() + esc(condSyn(p.sy.condition)) : "") + "</dd></div>" : "") +
      evo +
    "</dl>" +
    '<details class="pli"><summary>' + T("Ses capacités (texte du jeu)") + '</summary><div class="contenu"><div class="kit">' + kitHtml(p.k) + '</div>' + (p.t ? '<a href="https://trello.com/c/' + esc(p.t) + '" target="_blank" rel="noopener">' + T("Voir sa carte sur le Trello officiel") + "</a>" : "") + "</div></details>";
  el("fiche-perso").querySelectorAll("[data-perso]").forEach(function (a) { a.addEventListener("click", function () { choisirPerso(a.getAttribute("data-perso"), false); }); });
}
function lienPerso(n) { return PAR_NOM[n] ? '<button type="button" class="btn lien" data-perso="' + esc(n) + '">' + esc(n) + "</button>" : esc(n); }

/* bulle « Prix des étoiles » : ce que coûte chaque palier, et le total depuis 0★ (et depuis les étoiles du build) */
function rendrePrixEtoiles() {
  var b = etat.build, p = persoCourant(), boite = el("prix-etoiles-corps");
  if (!boite || !p) return;
  function texte(t) {
    // les objets d'abord, les doublons à la fin
    return Object.keys(t).filter(function (k) { return t[k]; }).sort(function (a, b) { return (a === "doublon") - (b === "doublon"); }).map(function (k) {
      return k === "doublon" ? PL(t[k], N("{n} doublon"), N("{n} doublons")) : esc(k) + " ×" + nb(t[k]);
    }).join(" + ") || "—";
  }
  function ajouter(t, c) { t[c.objet] = (t[c.objet] || 0) + c.n; t.doublon = (t.doublon || 0) + c.doublon; }
  var total = {}, depuis = {}, n0 = b.etoiles || 0, lignes = [];
  for (var s = 0; s < ETOILES_MAX; s++) {
    var c = coutEtoile(p, b.mut, s), k = s + 1;
    ajouter(total, c);
    if (s >= n0) ajouter(depuis, c);
    lignes.push("<tr" + (k === n0 ? ' class="actuel"' : "") + '><td class="num"><b' + (k > ETOILES_NORMALES ? ' class="arc"' : "") + ">" + k + "★</b></td><td>" +
      esc(c.objet) + " ×" + nb(c.n) + (c.doublon ? " + " + PL(1, N("{n} doublon"), N("{n} doublons")) : "") + "</td><td>" + texte(total) + "</td>" +
      (n0 > 0 ? "<td>" + (k > n0 ? texte(depuis) : "—") + "</td>" : "") + "</tr>");
  }
  var mut = MUT[b.mut] || MUT.none;
  boite.innerHTML = "<p>" + T("Pour {perso} ({rar}, mutation {mut}) : chaque étoile coûte des Star Shards, ou de l'Essence pour les Limited, Exclusive et Champion jusqu'à 5★. Au-delà de 5★, chaque étoile demande aussi un Limit Break : 1 doublon du perso. Le prix est multiplié par celui de la mutation ({x}).",
      { perso: esc(p.n), rar: esc(T(p.ra)), mut: esc(T(mut.nom)), x: fois(PRIX_MUT[b.mut] || 1) }) + "</p>" +
    '<div class="tableau"><table><thead><tr><th>' + T("Palier") + "</th><th>" + T("Prix de ce palier") + "</th><th>" + T("Total depuis 0★") + "</th>" +
    (n0 > 0 ? "<th>" + T("Total depuis tes {n}★", { n: n0 }) + "</th>" : "") + "</tr></thead><tbody>" + lignes.join("") + "</tbody></table></div>" +
    '<p class="aide">' + T("Prix donnés par le serveur du jeu (écran Star-Up).") + "</p>";
}
function rendreEtoiles() {
  var b = etat.build;
  el("choix-etoiles").innerHTML = ETOILES.map(function (m, i) {
    return '<button type="button" class="choix' + (i > ETOILES_NORMALES ? " arc" : "") + '" data-et="' + i + '" aria-pressed="' + (b.etoiles === i) + '"><b>' + i + '★</b><small>' + fois(m) + (ETOILES_SURES[i] ? "" : " ?") + "</small></button>";
  }).join("");
  el("aide-etoiles").textContent = T(ETOILES_SURES[b.etoiles] ? N("dégâts {x} (chiffre du jeu)") : N("dégâts {x} (pas encore vérifié dans le jeu)"), { x: fois(ETOILES[b.etoiles]) });
  rendrePrixEtoiles();
}
function rendreMutations() {
  var b = etat.build, p = persoCourant();
  el("choix-mutation").innerHTML = MUTATIONS.map(function (m) {
    var rg = rangMut(p, m.id), conseil = rg >= 0 ? ' <span class="conseil">· ' + T(RANGS_MUT_COURT[rg]) + "</span>" : "";
    return '<button type="button" class="choix" data-mut="' + m.id + '" aria-pressed="' + (b.mut === m.id) + '"><b>' + esc(T(m.nom)) + "</b><small>" + (m.id === "none" ? "×1" : T("{x} dégâts", { x: fois(m.dmg) })) + conseil + "</small><small>" + esc(m.id === "none" ? "" : m.special ? T("Spéciale") : T(m.txt)) + "</small></button>";
  }).join("");
  var m = MUT[b.mut];
  el("aide-mutation").textContent = m.id === "none" ? T("Pas de mutation.") :
    (m.special ? T("Mutation spéciale : elle n'est pas dans les tirages normaux.") + " " : "") +
    (m.vit > 1 ? T("Le bonus de vitesse compte dans le DPS affiché.") : m.cc ? T("Le bonus de crit compte dans le DPS affiché.") : m.acd ? T("La recharge de capacité ne change pas le DPS affiché, mais la capacité revient plus vite.") : T("Seulement des dégâts en plus.")) +
    (m.ou ? " " + T("Où l'avoir : {ou}.", { ou: T(m.ou) }) : "");
}
function rendreTraits() {
  var b = etat.build;
  el("choix-trait").innerHTML = TRAITS.map(function (t) {
    var lib = t.id === "none" ? T("Aucun") : t.nom + " · " + t.rar + " · " + pctChance(t.chance);
    return '<option value="' + t.id + '"' + (b.trait === t.id ? " selected" : "") + ">" + esc(lib) + "</option>";
  }).join("");
  var t = TR[b.trait];
  el("aide-trait").textContent = t.id === "none" ? T("Pas de trait.") : [effetsTrait(t), T(t.autre)].filter(Boolean).join(". ").replace(/\.?$/, ".");
}
function optionsHtml(liste, val) { return liste.map(function (o) { return '<option value="' + o.id + '"' + (o.id === val ? " selected" : "") + ">" + esc(T(o.nom)) + "</option>"; }).join(""); }
function oeufActif() { var sp = specialDe(persoCourant(), etat.build.special); return sp && sp.haut ? sp : null; }
function rendrePiece(cle, titre) {
  var pc = etat.build[cle], oeuf = cle === "haut" ? oeufActif() : null;
  if (oeuf) {
    el("piece-" + cle).innerHTML = '<div class="piece"><div class="piece-tete"><b>' + titre + '</b><span class="nom-piece">' + esc(oeuf.nom) + '</span></div><p class="aide">' + esc(T("L'{nom} prend la place de la pièce du haut.", { nom: oeuf.nom })) + "</p></div>";
    return;
  }
  var nomPiece = pc.set ? SET[pc.set][cle] : T("aucune pièce");
  el("piece-" + cle).innerHTML =
    '<div class="piece"><div class="piece-tete"><b>' + titre + '</b><span class="nom-piece">' + esc(nomPiece) + "</span></div>" +
    '<div class="grille2"><label class="champ" for="' + cle + '-set">' + T("Set") + '<select id="' + cle + '-set" data-piece="' + cle + '" data-champ="set"><option value="">' + T("Aucun") + "</option>" + SETS.map(function (s) { return '<option value="' + s.id + '"' + (pc.set === s.id ? " selected" : "") + ">" + esc(s.nom) + "</option>"; }).join("") + "</select></label>" +
    '<div class="champ"><span>' + T("Étoiles de la pièce") + '</span><span class="mini-etoiles">' + [1, 2, 3].map(function (e) { return '<button type="button" data-piece="' + cle + '" data-et-piece="' + e + '" aria-pressed="' + (pc.et === e) + '"' + (pc.set ? "" : " disabled") + ">" + e + "★</button>"; }).join("") + "</span></div></div>" +
    '<div class="grille2"><label class="champ" for="' + cle + '-main">' + T("Stat principale (+{v} %)", { v: 5 * pc.et }) + '<select id="' + cle + '-main" data-piece="' + cle + '" data-champ="main"' + (pc.set ? "" : " disabled") + ">" + optionsHtml(MAINS, pc.main) + "</select></label>" +
    '<label class="champ" for="' + cle + '-sub">' + T("Stat secondaire (+{v} %)", { v: 5 * pc.et }) + '<select id="' + cle + '-sub" data-piece="' + cle + '" data-champ="sub"' + (pc.set ? "" : " disabled") + ">" + optionsHtml(SUBS, pc.sub) + "</select></label></div></div>";
}
function rendreAccessoires() {
  rendrePiece("haut", T("En haut"));
  rendrePiece("bas", T("En bas"));
  var b = etat.build, p = persoCourant();
  var oeuf = oeufActif();
  var s = !oeuf && b.haut.set && b.haut.set === b.bas.set ? SET[b.haut.set] : null;
  var bs = el("bonus-set");
  if (s) {
    bs.className = "bonus-set actif";
    var compte = s.id === "union" ? (p.ca === "M" ? T("Ne compte pas : ce perso est Magique.") : T("Compté dans le DPS.")) :
      s.id === "emperor" ? (p.ca === "P" ? T("Ne compte pas : ce perso est Physique.") : T("Compté dans le DPS.")) :
      s.id === "berserker" ? T("Compté (×1,5). Le perso ne fait plus aucun coup critique.") : (s.combat && (calc(p, b).condInfo || {}).rien) ? T("Ne fait rien sur ce perso : il ne remplit jamais la condition du set.") : s.combat || s.combatCd ? T("Pas dans le DPS affiché, compté dans « En combat, au mieux ».") : T("Ne change pas le DPS.");
    bs.innerHTML = "<b>" + esc(T("Set {nom} actif", { nom: s.nom })) + "</b>" + dp() + esc(T(s.fr)) + "<br>" + esc(compte);
  } else {
    bs.className = "bonus-set";
    bs.textContent = oeuf ? T("Pas de bonus de set : l'{nom} prend la place de la pièce du haut.", { nom: oeuf.nom }) : (b.haut.set || b.bas.set) ? T("Pas de bonus de set : il faut les 2 pièces du même set.") : T("Pas d'accessoire équipé.");
  }
  var zone = el("piece-special");
  if (p.ex && SPECIAUX[p.ex]) {
    zone.innerHTML = '<label class="champ" for="choix-special">' + esc(T("Accessoire spécial (rien qu'à {nom})", { nom: p.n })) + '<select id="choix-special"><option value="">' + T("Aucun") + "</option>" +
      SPECIAUX[p.ex].map(function (x) { return '<option value="' + x.id + '"' + (b.special === x.id ? " selected" : "") + ">" + esc(x.nom) + (x.v ? " " + esc(T("(+{v} % dégâts)", { v: x.v })) : "") + " · " + esc(x.haut ? T("à la place du haut") : T("case Relic")) + "</option>"; }).join("") + "</select></label>" +
      (b.special ? '<p class="aide">' + esc(T(specialDe(p, b.special).effet)) + "</p>" : "");
  } else {
    zone.innerHTML = '<p class="aide">' + T("Ce perso n'a pas d'accessoire spécial.") + "</p>";
  }
}
function rendreCreatif() {
  var b = etat.build;
  el("libre-dmg").value = b.libre.dmg; el("libre-spd").value = b.libre.spd; el("libre-cc").value = b.libre.cc; el("libre-cd").value = b.libre.cd;
  el("base-dmg").value = b.base.dmg; el("base-spa").value = b.base.spa;
  if (document.activeElement !== el("niv-dmg")) el("niv-dmg").value = etat.nivDmg;
  if (document.activeElement !== el("niv-cc")) el("niv-cc").value = etat.nivCc;
  if (b.libre.dmg || b.libre.spd || b.libre.cc || b.libre.cd || b.base.dmg || b.base.spa) el("pli-creatif").open = true;
}
function ligne(nom, val, off) { return "<tr" + (off ? ' class="off"' : "") + "><td>" + nom + "</td><td>" + val + "</td></tr>"; }
function rendreResultat() {
  var p = persoCourant(), b = etat.build, r = calc(p, b);
  el("res-dps").textContent = fmt(r.dps);
  el("res-combat").textContent = fmt(r.combat);
  el("res-coup").textContent = fmt(r.coup * r.compte); // comme la stat DMG du jeu : avec l'amélioration Unit Damage
  el("res-spa").textContent = r.ok ? secondes(r.spa.toFixed(2)) : "?";
  el("res-crit").textContent = r.berserk ? T("Aucun") : pct(Math.min(r.cc, 100)) + " · " + Math.round((r.coupCrit - 1) * 100) + signePct(); // comme le jeu : 55 % · 119 %
  // d'où vient la recharge en moins : trait (Instinct −15 %, Psychic −30 %…), stat Ability CD des accessoires, mutation
  var mutAcd = MUT[b.mut], trAcd = TR[b.trait], sources = [];
  if (trAcd.acd) sources.push(T("Trait {nom}", { nom: T(trAcd.nom) }) + " −" + pct(trAcd.acd));
  if (r.totaux.acd) sources.push("Ability CD −" + pct(r.totaux.acd));
  if (mutAcd.acd) sources.push(T("Mutation {nom}", { nom: T(mutAcd.nom) }) + " −" + pct(mutAcd.acd));
  var cap = r.capa ? "<small>" + esc(r.capa.nom) + dp() + (r.capa.eff !== r.capa.base ? secondes(dec(r.capa.base)) + " → " : "") + "<b>" + secondes(dec(r.capa.eff)) + "</b>" + (r.capa.fixe ? " " + esc(T("(pas touchée par la réduction de recharge)")) : "") + "</small>" : "";
  el("res-acd").innerHTML = (r.acd > 0 ? "−" + pct(r.acd) : "0" + signePct()) + cap + (sources.length ? "<small>" + esc(sources.join(" · ")) + "</small>" : "");
  var nu = dpsNu(p);
  el("res-gain").textContent = nu > 0 ? fois(r.dps / r.compte / nu) : "—";
  var sans = calc(p, Object.assign({}, b, { opts: optionsValides(p, {}), soutiens: {} }));
  el("res-sans-boite").hidden = !(r.ok && Math.abs(sans.dps - r.dps) > r.dps * 1e-9);
  el("res-sans").textContent = fmt(sans.dps) + " (" + fois(r.dps / (sans.dps || 1)) + ")";
  el("barre-nom").textContent = p.n + " · " + T("DPS affiché");
  el("barre-dps").textContent = fmt(r.dps);
  if (r.ok) {
    var rg = rangPourBuild(p, b);
    el("res-rang").innerHTML = T("Avec ce même build, {nom} est <b>{rang}</b> sur {total} persos.", { nom: esc(p.n), rang: ordinal(rg.rang), total: rg.total });
  } else el("res-rang").textContent = "";
  var P = r.parts, d = "", mut = MUT[b.mut], tr = TR[b.trait];
  function temps(x) { return dec(Math.round(x * 1000) / 1000); }
  d += ligne(T(b.base.dmg ? N("Dégâts de base (tes chiffres)") : N("Dégâts de base")), fmt(r.dBase));
  d += ligne(b.etoiles + "★", fois(P.et), P.et === 1);
  d += ligne(T("Mutation {nom}", { nom: T(mut.nom) }), fois(P.mut), P.mut === 1);
  d += ligne(T("Trait {nom}", { nom: T(tr.nom) }), fois(P.trait), P.trait === 1);
  d += ligne(T("Stat Dégâts des accessoires"), fois(P.dmg), P.dmg === 1);
  d += ligne(T("Set Union / Emperor"), fois(P.type), P.type === 1);
  d += ligne(T("Set Berserker"), fois(P.set), P.set === 1);
  d += ligne(T("Accessoire spécial"), fois(P.special), P.special === 1);
  d += ligne(T("Mode créatif (dégâts)"), fois(P.libre), P.libre === 1);
  d += ligne(T("Boosts en combat (dégâts)"), fois(P.equipe), P.equipe === 1);
  d += '<tr class="total"><td>' + T("Dégâts par coup") + "</td><td>" + fmt(r.coup) + "</td></tr>";
  d += ligne(T("Secondes entre 2 coups (base)"), secondes(r.sBase));
  d += ligne(T("Trait {nom} (temps)", { nom: T(tr.nom) }), "×" + temps(r.tTrait), r.tTrait === 1);
  d += ligne(T("Mutation {nom} (vitesse)", { nom: T(mut.nom) }), "÷" + temps(r.tMut), r.tMut === 1);
  d += ligne(T("Stat Cooldown des accessoires"), "×" + temps(r.tAcc), r.tAcc === 1);
  d += ligne(T("Mode créatif (vitesse)"), "÷" + temps(r.tLibre), r.tLibre === 1);
  d += ligne(T("Boosts en combat (vitesse)"), "×" + temps(r.tBoost), r.tBoost === 1);
  d += '<tr class="total"><td>' + T("Temps entre 2 coups") + "</td><td>" + (r.ok ? secondes(r.spa.toFixed(2)) : "?") + "</td></tr>";
  d += '<tr class="total"><td>' + T("Dégâts ÷ temps") + "</td><td>" + fmt(r.brut) + "</td></tr>";
  var critTxt = r.berserk ? T("Coups critiques : coupés par le set Berserker") :
    T(r.ccFixe ? N("Coups critiques : {cc} de chance (bloquée par son passif), un crit fait {x}") : r.ccCompte ? N("Coups critiques : {cc} de chance (dont +{u} % de Unit Crit Chance), un crit fait {x}") : N("Coups critiques : {cc} de chance, un crit fait {x}"), { cc: pct(Math.min(r.cc, 100)), u: r.ccCompte, x: fois(r.coupCrit) });
  d += ligne(critTxt, fois(r.critF), r.critF === 1);
  d += ligne(T("Amélioration Unit Damage (niveau {n})", { n: etat.nivDmg }), fois(r.compte), r.compte === 1);
  d += '<tr class="total"><td>' + T("DPS affiché") + "</td><td>" + fmt(r.dps) + "</td></tr>";
  el("res-detail").innerHTML = d;
  var plus = [], ci = r.condInfo, rienSet = "";
  if (ci && ci.set === "crimson" && r.cond) plus.push(T("set Crimson : +{v} en moyenne (une invocation toutes les {s})", { v: pct(r.cond), s: secondes(Math.round(ci.tous * 10) / 10) }));
  else if (ci && ci.set === "sorcerer" && r.cond) plus.push(T("set Sorcerer : +{v} en moyenne (+20 % pendant 10 s, une fois toutes les {s})", { v: pct(r.cond), s: secondes(Math.round(ci.tous * 10) / 10) }));
  else if (r.cond) plus.push(T("set {nom} au maximum (+{v} %)", { nom: SET[r.setActif].nom, v: r.cond }));
  if (ci && ci.rien) rienSet = ci.set === "crimson" ? T("Le set Crimson ne fait rien sur ce perso : il n'invoque jamais d'allié.") : ci.set === "sorcerer" ? T("Le set Sorcerer ne fait rien sur ce perso : sa capacité active ne fait pas de contrôle.") : T("Le set Ken ne fait rien sur ce perso : il ne fait jamais saigner.");
  else if (ci && ci.set === "crimson" && ci.autres) rienSet = T("Ses autres invocations (soldats levés sur les kills, invocations au fil du combat) peuvent monter le set Crimson jusqu'à +30 % : pas comptées, car leur nombre dépend du combat.");
  if (r.jason) plus.push(T("set Jason : +20 % de dégâts crit (perso Ghoul, 20 kills)"));
  if (r.boss) plus.push(T("trait {nom} contre un boss (+{v} %)", { nom: tr.nom, v: r.boss }));
  if (r.bas) plus.push(T("trait {nom} contre un ennemi sous 50 % de PV (+{v} %)", { nom: tr.nom, v: r.bas }));
  var note = plus.length ? T("« En combat, au mieux » ajoute : {liste}.", { liste: plus.join(", ") }) : T("« En combat, au mieux » : ce build n'a pas de bonus qui demande une condition, donc c'est le même chiffre.");
  if (rienSet) note += " " + rienSet;
  note += " " + T("Ses passifs et sa capacité comptent seulement si tu les règles dans « Boosts en combat ».");
  if (r.acd > 0) note += " " + T("La recharge de la capacité (−{v}) ne change pas le DPS affiché.", { v: pct(r.acd) }) + (r.acdBloque ? " " + T("Le jeu bloque trait + stats à −50 % (Honored et Astral passent au-dessus).") : "");
  el("res-combat-note").textContent = note;
  rendreEcart();
  if (etat.gardes.length) rendreGardes(); // les % des builds gardés suivent le build actuel
}
function rendreEcart() {
  var v = lireNombre(el("dps-jeu").value), out = el("ecart-jeu");
  var r = calc(persoCourant(), etat.build);
  if (!(v > 0) || !(r.dps > 0)) { out.textContent = ""; out.className = "ecart"; return; }
  var e = (r.dps / v - 1) * 100;
  out.className = "ecart " + (Math.abs(e) <= 2 ? "ok" : "loin");
  out.textContent = Math.abs(e) <= 2 ? T("Le simulateur colle au jeu (écart {v}).", { v: pct(Math.abs(e)) }) :
    T(e > 0 ? N("Le simulateur est au-dessus du jeu de {v}. Vérifie tes améliorations, les étoiles et les accessoires.") : N("Le simulateur est en dessous du jeu de {v}. Vérifie tes améliorations, les étoiles et les accessoires, ou un passif que le jeu compte en plus."), { v: pct(Math.abs(e)) });
}
/* ---------------- builds gardés + comparaison côte à côte avec le build actuel ---------------- */
var gardeCompare = -1; // place du build gardé comparé (-1 : aucun)
function piecesTxt(b) { return [b.haut, b.bas].map(function (pc) { return pc.set ? SET[pc.set].nom + " " + pc.et + "★" : ""; }).filter(Boolean).join(" + "); }
function resumeBuild(b, p) {
  var sp = b.special ? specialDe(p, b.special) : null;
  return [b.etoiles + "★", b.mut !== "none" ? T(MUT[b.mut].nom) : "", b.trait !== "none" ? TR[b.trait].nom : "", piecesTxt(b) || T("sans accessoire"), sp ? sp.nom : ""].filter(Boolean).join(" · ");
}
/* écart en % : +12,5 % / −3 % */
function ecartTxt(x) { var v = Math.round(x * 1000) / 10; return (v > 0 ? "+" : v < 0 ? "−" : "") + dec(Math.abs(v)) + signePct(); }
function classeEcart(x, sens) { return Math.abs(x) < 0.0005 ? "" : x * sens > 0 ? "bon" : "mal"; }
function rendreGardes() {
  var z = el("gardes");
  if (!etat.gardes.length) { gardeCompare = -1; z.innerHTML = '<div class="vide">' + T("Aucun build gardé. Clique sur « Garder ce build pour comparer » pour en mettre un ici.") + "</div>"; rendreComparaison(); return; }
  if (gardeCompare >= etat.gardes.length) gardeCompare = -1;
  var actuel = calc(persoCourant(), etat.build).dps;
  z.innerHTML = etat.gardes.map(function (g, i) {
    var b = normaliser(g); if (!b) return "";
    var p = PAR_NOM[b.perso], r = calc(p, b), on = i === gardeCompare;
    var x = actuel > 0 && r.dps > 0 ? r.dps / actuel - 1 : 0, c = classeEcart(x, 1);
    return '<div class="garde' + (on ? " compare" : "") + '"><div class="avec-ico">' + imagePerso(p, "ico grand") + '<div><b>' + esc(p.n) + '</b><div class="quoi">' + esc(resumeBuild(b, p)) + "</div></div></div>" +
      '<div class="garde-dps"><span class="combien">' + fmt(r.dps) + '</span><span class="chip' + (c ? " " + c : "") + '" title="' + esc(T("Par rapport au build actuel")) + '">' + (c ? ecartTxt(x) : esc(T("pareil"))) + "</span></div>" +
      '<div class="actions"><button type="button" class="btn petit' + (on ? " prim" : "") + '" data-comparer="' + i + '" aria-pressed="' + on + '">' + T("Comparer") + '</button><button type="button" class="btn petit" data-charger="' + i + '">' + T("Recharger") + '</button><button type="button" class="btn petit" data-retirer="' + i + '">' + T("Retirer") + "</button></div></div>";
  }).join("");
  rendreComparaison();
}
function statsTxt(liste, a, b) {
  function nom(id) { var x = liste.filter(function (s) { return s.id === id; })[0]; return id && x ? T(x.nom) : ""; }
  var l = [nom(a), nom(b)].filter(Boolean);
  return l.length ? l.join(" + ") : "—";
}
function rendreComparaison() {
  var z = el("comparaison");
  var g = gardeCompare >= 0 ? normaliser(etat.gardes[gardeCompare]) : null;
  if (!g) { z.hidden = true; z.innerHTML = ""; return; }
  var a = etat.build, pa = persoCourant(), pg = PAR_NOM[g.perso];
  var ra = calc(pa, a), rg = calc(pg, g);
  function infos(b, p, r) {
    var sp = b.special ? specialDe(p, b.special) : null;
    return [p.n, b.etoiles + "★", T(MUT[b.mut].nom), T(TR[b.trait].nom), piecesTxt(b) || T("Aucun"),
      b.haut.set || b.bas.set ? statsTxt(MAINS, b.haut.main, b.bas.main) : "—", b.haut.set || b.bas.set ? statsTxt(SUBS, b.haut.sub, b.bas.sub) : "—",
      sp ? sp.nom : T("Aucun"), r.boosts.lignes.length ? r.boosts.lignes.join(" · ") : "—"];
  }
  var noms = [T("Perso"), T("Étoiles"), T("Mutation"), T("Trait"), T("Accessoires"), T("Stats principales"), T("Stats secondaires"), T("Accessoire spécial"), T("Boosts en combat")];
  var ia = infos(a, pa, ra), ig = infos(g, pg, rg);
  var h = noms.map(function (n, k) { var d = ia[k] !== ig[k]; return "<tr" + (d ? ' class="diff"' : "") + "><th scope=\"row\">" + esc(n) + "</th><td>" + esc(ia[k]) + "</td><td>" + esc(ig[k]) + "</td></tr>"; }).join("");
  // chiffres : sens +1 = plus haut c'est mieux, −1 = plus bas c'est mieux
  var nombres = [
    [T("DPS affiché"), ra.dps, rg.dps, fmt, 1],
    [T("En combat, au mieux"), ra.combat, rg.combat, fmt, 1],
    [T("Dégâts par coup"), ra.coup * ra.compte, rg.coup * rg.compte, fmt, 1],
    [T("Temps entre 2 coups"), ra.spa, rg.spa, function (v) { return secondes(v.toFixed(2)); }, -1],
    [T("Chance crit"), ra.berserk ? 0 : Math.min(ra.cc, 100), rg.berserk ? 0 : Math.min(rg.cc, 100), function (v) { return pct(v); }, 1],
    [T("Dégâts crit"), ra.berserk ? 0 : (ra.coupCrit - 1) * 100, rg.berserk ? 0 : (rg.coupCrit - 1) * 100, function (v) { return Math.round(v) + signePct(); }, 1],
    [T("Recharge de la capacité"), ra.capa ? ra.capa.eff : 0, rg.capa ? rg.capa.eff : 0, function (v) { return v ? secondes(dec(v)) : "—"; }, -1]
  ];
  h += nombres.map(function (x) {
    var e = x[1] > 0 && x[2] > 0 ? x[2] / x[1] - 1 : 0, c = classeEcart(e, x[4]);
    return '<tr class="chiffre' + (c ? " diff" : "") + '"><th scope="row">' + esc(x[0]) + "</th><td>" + esc(x[3](x[1])) + "</td><td>" + esc(x[3](x[2])) + (c ? ' <small class="' + c + '">' + ecartTxt(e) + "</small>" : "") + "</td></tr>";
  }).join("");
  var e0 = ra.dps > 0 && rg.dps > 0 ? rg.dps / ra.dps - 1 : 0;
  var phrase = Math.abs(e0) < 0.0005 ? T("Les deux builds ont le même DPS affiché.") : T("Le build gardé fait {v} de DPS affiché par rapport au build actuel.", { v: "<b>" + ecartTxt(e0) + "</b>" });
  z.innerHTML = '<div class="comp-tete"><h4>' + T("Comparaison") + '</h4><button type="button" class="btn petit" data-fermer-comp="1">' + T("Fermer") + "</button></div>" +
    '<p class="comp-phrase">' + phrase + "</p>" +
    '<div class="tableau"><table class="comp"><thead><tr><th></th><th scope="col">' + T("Build actuel") + '</th><th scope="col">' + T("Build gardé") + "</th></tr></thead><tbody>" + h + "</tbody></table></div>" +
    '<p class="aide">' + T("En couleur : ce qui change entre les deux builds. Le % : le build gardé par rapport au build actuel.") + "</p>";
  z.hidden = false;
}
function rendreTout() { rendreFiche(); rendreEtoiles(); rendreMutations(); rendreTraits(); rendreAccessoires(); rendreBoosts(); rendreCreatif(); rendreResultat(); rendreGardes(); ecrire(); }
function majCalcul() { rendreResultat(); if (!el("panneau-boosts").contains(document.activeElement)) rendreBoosts(); ecrire(); }

/* ---------------- boosts en combat : barre, capacité, forme du perso + boosts des autres persos ---------------- */
function rendreBoosts() {
  var p = persoCourant(), b = etat.build;
  el("boosts-perso").innerHTML = htmlOptions(p, b, false, calc(p, b).capa) || '<p class="aide">' + T("Ce perso n'a pas de barre ni de capacité qui change ses stats.") + "</p>";
  el("boosts-soutiens").innerHTML = htmlSoutiens(p, b);
  var n = Object.keys(b.soutiens || {}).length;
  el("nb-soutiens").textContent = n ? "· " + n : "";
  var r = calc(p, b);
  el("boosts-comptes").innerHTML = r.boosts.lignes.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
}
el("panneau-boosts").addEventListener("input", function (e) {
  var t = e.target; if (t.type !== "range") return;
  if (!lireOption(t, etat.build) && !lireSoutien(t, etat.build)) return;
  var bb = t.closest("label") && t.closest("label").querySelector("b");
  if (bb) bb.textContent = dec(+t.value) + (t.getAttribute("data-un") || "");
  rendreResultat(); ecrire();
});
el("panneau-boosts").addEventListener("change", function (e) {
  var t = e.target;
  if (!lireOption(t, etat.build) && !lireSoutien(t, etat.build)) return;
  etat.build = normaliser(etat.build);
  rendreBoosts(); rendreResultat(); ecrire();
});

/* ---------------- simulateur : actions ---------------- */
el("choix-etoiles").addEventListener("click", function (e) { var t = e.target.closest("[data-et]"); if (!t) return; etat.build.etoiles = +t.getAttribute("data-et"); rendreEtoiles(); majCalcul(); });
el("choix-mutation").addEventListener("click", function (e) { var t = e.target.closest("[data-mut]"); if (!t) return; etat.build.mut = t.getAttribute("data-mut"); rendreMutations(); rendrePrixEtoiles(); majCalcul(); });
el("choix-trait").addEventListener("change", function () { etat.build.trait = this.value; rendreTraits(); majCalcul(); });
document.querySelector(".zone-build").addEventListener("change", function (e) {
  var t = e.target, cle = t.getAttribute("data-piece"), champ = t.getAttribute("data-champ");
  if (cle && champ) {
    etat.build[cle][champ] = t.value;
    if (champ === "set" && t.value && !etat.build[cle].main) { etat.build[cle].main = "cdr"; etat.build[cle].sub = "cc"; }
    rendreAccessoires(); majCalcul(); return;
  }
  if (t.id === "choix-special") { etat.build.special = t.value; rendreAccessoires(); majCalcul(); }
});
document.querySelector(".zone-build").addEventListener("click", function (e) {
  var t = e.target.closest("[data-et-piece]"); if (!t) return;
  etat.build[t.getAttribute("data-piece")].et = +t.getAttribute("data-et-piece"); rendreAccessoires(); majCalcul();
});
["dmg", "spd", "cc", "cd"].forEach(function (k) { el("libre-" + k).addEventListener("input", function () { etat.build.libre[k] = parseFloat(this.value) || 0; majCalcul(); }); });
el("base-dmg").addEventListener("input", function () { etat.build.base.dmg = this.value.trim(); majCalcul(); });
el("base-spa").addEventListener("input", function () { etat.build.base.spa = this.value.trim(); majCalcul(); });
el("btn-max").addEventListener("click", function () { var b = buildMax(etat.build.perso); b.base = etat.build.base; etat.build = b; rendreTout(); });
el("btn-zero").addEventListener("click", function () { etat.build = buildVide(etat.build.perso); el("pli-creatif").open = false; rendreTout(); });
el("dps-jeu").addEventListener("input", rendreEcart);
function changerNiveaux() {
  etat.nivDmg = niveau(el("niv-dmg").value, 10, etat.nivDmg);
  etat.nivCc = niveau(el("niv-cc").value, 5, etat.nivCc);
  cacheMax = null; cacheClasse = {};
  rendreResultat(); rendreGardes(); ecrire();
}
el("niv-dmg").addEventListener("input", changerNiveaux);
el("niv-cc").addEventListener("input", changerNiveaux);
el("niv-dmg").addEventListener("change", function () { this.value = etat.nivDmg; });
el("niv-cc").addEventListener("change", function () { this.value = etat.nivCc; });
el("btn-lien").addEventListener("click", function () { copierLien(lienBuild(etat.build), this); });
el("btn-garder").addEventListener("click", function () {
  etat.gardes.unshift(JSON.parse(JSON.stringify(etat.build)));
  if (gardeCompare >= 0) gardeCompare++;
  if (etat.gardes.length > 8) etat.gardes.length = 8;
  rendreGardes(); ecrire();
  this.textContent = T("Build gardé"); var bt = this; setTimeout(function () { bt.textContent = T("Garder ce build pour comparer"); }, 1400);
});
el("gardes").addEventListener("click", function (e) {
  var c = e.target.closest("[data-charger]"), r = e.target.closest("[data-retirer]"), k = e.target.closest("[data-comparer]");
  if (k) {
    var i = +k.getAttribute("data-comparer");
    gardeCompare = gardeCompare === i ? -1 : i; rendreGardes();
    if (gardeCompare >= 0) el("comparaison").scrollIntoView({ block: "nearest" });
    return;
  }
  if (c) { var b = normaliser(etat.gardes[+c.getAttribute("data-charger")]); if (b) { etat.build = b; rendreTout(); } }
  if (r) {
    var j = +r.getAttribute("data-retirer");
    etat.gardes.splice(j, 1);
    if (gardeCompare === j) gardeCompare = -1; else if (gardeCompare > j) gardeCompare--;
    rendreGardes(); ecrire();
  }
});
el("comparaison").addEventListener("click", function (e) { if (e.target.closest("[data-fermer-comp]")) { gardeCompare = -1; rendreGardes(); } });

/* recherche de perso */
var champ = el("cherche-perso"), liste = el("liste-perso"), indexActif = -1, resultats = [];
function filtrerChoix() {
  var q = norm(champ.value.trim());
  resultats = PERSOS.filter(function (p) { return !q || norm(p.n + " " + p.v + " " + p.tg + " " + (p.al || "")).indexOf(q) >= 0; }).slice(0, 40);
  indexActif = resultats.length ? 0 : -1;
  liste.innerHTML = resultats.length ? resultats.map(function (p, i) { return '<button type="button" role="option" data-i="' + i + '" class="' + (i === indexActif ? "actif" : "") + '"><span class="avec-ico">' + imagePerso(p, "ico") + "<span>" + esc(p.n) + " <small>" + esc(p.v) + "</small></span></span><small>" + esc(T(p.ra || SOURCES[p.so] || "")) + "</small></button>"; }).join("") : '<div class="vide">' + T("Aucun perso trouvé.") + "</div>";
  liste.hidden = false; champ.setAttribute("aria-expanded", "true");
}
function fermerChoix() { liste.hidden = true; champ.setAttribute("aria-expanded", "false"); }
champ.addEventListener("focus", filtrerChoix);
champ.addEventListener("input", filtrerChoix);
champ.addEventListener("keydown", function (e) {
  if (liste.hidden) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); if (!resultats.length) return;
    indexActif = (indexActif + (e.key === "ArrowDown" ? 1 : -1) + resultats.length) % resultats.length;
    liste.querySelectorAll("button").forEach(function (b, i) { b.classList.toggle("actif", i === indexActif); if (i === indexActif) b.scrollIntoView({ block: "nearest" }); });
  } else if (e.key === "Enter") { e.preventDefault(); if (resultats[indexActif]) { choisirPerso(resultats[indexActif].n, true); champ.value = ""; fermerChoix(); champ.blur(); } }
  else if (e.key === "Escape") fermerChoix();
});
liste.addEventListener("mousedown", function (e) { e.preventDefault(); });
liste.addEventListener("click", function (e) { var t = e.target.closest("[data-i]"); if (!t) return; choisirPerso(resultats[+t.getAttribute("data-i")].n, true); champ.value = ""; fermerChoix(); champ.blur(); });
champ.addEventListener("blur", function () { setTimeout(fermerChoix, 120); });

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreTout(); }
/* le mode de la mutation conseillée a changé (sélecteur de la fiche) */
function surModeMut() { rendreFiche(); rendreMutations(); }
