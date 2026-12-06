"use strict";
/* ---------------- créateur de team (le calcul des teams est dans commun/js/8_team.js) ---------------- */
var GROUPES_JAUGE = [["ts", "g-ts", N("Time Stop")], ["stun", "g-stun", N("Stun / Freeze")], ["recul", "g-recul", N("Recul")], ["prise", "g-prise", N("Prise de Griffon")]];
function rendreJauge(team, res) {
  var sources = sourcesControle(team, res);
  var reglage = '<label class="jauge-reglage">' + T("L'ennemi reste sur la carte") + '<select data-duree="1">' + [30, 60, 120, 300].map(function (s) { return '<option value="' + s + '"' + (s === etat.dureeEnnemi ? " selected" : "") + ">" + esc(duree(s)) + "</option>"; }).join("") + "</select></label>";
  var h = '<div class="jauge"><h3>' + T("Jauge de contrôle") + "</h3>";
  if (!sources.some(function (s) { return !s.rio; })) return h + '<p class="aide" style="margin:0">' + T("Aucun perso de la team ne contrôle toute la carte avec sa capacité.") + "</p></div>";
  var r = simControle(sources, etat.dureeEnnemi);
  function p(v) { return dec(Math.round(v)) + signePct(); }
  h += '<div class="jauge-tete"><span>' + esc(T("Ennemi arrêté ou qui recule")) + "</span><b>" + p(r.bloque) + "</b></div>";
  h += '<div class="jauge-barre" role="img" aria-label="' + esc(T("Ennemi arrêté ou qui recule")) + " " + p(r.bloque) + '">' + GROUPES_JAUGE.map(function (g) { return r[g[0]] > 0.05 ? '<span class="' + g[1] + '" style="width:' + r[g[0]].toFixed(2) + '%"></span>' : ""; }).join("") + "</div>";
  h += '<div class="jauge-legende">' + GROUPES_JAUGE.filter(function (g) { return r[g[0]] > 0.05; }).map(function (g) { return '<span><i class="' + g[1] + '"></i>' + esc(T(g[2])) + " " + p(r[g[0]]) + "</span>"; }).join("") +
    (r.slow > 0.05 ? '<span><i class="g-slow"></i>' + esc(T("Ralenti en plus")) + " " + p(r.slow) + "</span>" : "") + "</div>";
  h += reglage;
  var perdus = r.perdus.filter(function (x) { return !x.rio && x.pct >= 1; });
  if (perdus.length) h += '<p class="aide" style="margin:0">' + esc(T("CC perdus à cause du CC Lockout : {liste}.", { liste: perdus.map(function (x) { return x.nom + " " + p(x.pct); }).join(", ") })) + "</p>";
  h += '<p class="aide" style="margin:0">' + T("Comptées : les capacités qui contrôlent toute la carte, avec la recharge de ton build, et le CC Lockout de l'Update 14. Pas comptés : les contrôles d'une zone, d'une seule cible ou des attaques.") + "</p>";
  return h + "</div>";
}
function rendreCCTeam(team, res) {
  var persos = team.filter(Boolean).map(function (b) { return PAR_NOM[b.perso]; });
  var total = persos.reduce(function (s, p) { return s + (p.cs || 0); }, 0);
  var h = rendreJauge(team, res) + "<h3>" + T("Contrôle de la team (CC)") + ' <span class="aide">· ' + esc(T("force {v}", { v: total })) + "</span></h3>";
  if (etat.modeTeam === "tour") h += '<p class="aide" style="margin:0">' + T("En Tour infinie, le contrôle compte plus que les dégâts : il faut stun, ralentir et faire reculer les ennemis.") + "</p>";
  var manques = [];
  ["stun", "slow", "recul"].forEach(function (t) {
    var l = [];
    persos.forEach(function (p) { (p.ctl || []).forEach(function (e) { if (e[0] === t) l.push(esc(p.n) + ' <span class="aide">(' + esc(T(CC_ZONE[e[1]])) + ")</span>"); }); });
    h += '<div class="cc-ligne"><b>' + esc(T(CC_TYPE[t])) + "</b><span>" + (l.length ? l.join(", ") : '<span class="manque">' + T("aucun") + "</span>") + "</span></div>";
    if (!l.length) manques.push(t);
  });
  team.forEach(function (b, i) {
    if (!b || b.perso !== "Hunter (Cosmic)") return;
    var d = team[i + 1] && PAR_NOM[team[i + 1].perso];
    var copie = d && (d.ctl || []).some(function (e) { return e[2] === "cap" && e[0] !== "copie"; });
    if (copie) h += '<p class="aide" style="margin:0">' + esc(T("{a} copie la capacité de {b}.", { a: "Hunter (Cosmic)", b: d.n })) + "</p>";
    else if (etat.modeTeam === "tour") h += '<p class="cc-conseil" style="margin:0">' + esc(T("Hunter (Cosmic) n'a pas de capacité de contrôle à copier : mets à sa droite un perso avec une capacité de contrôle.")) + "</p>";
  });
  if (etat.modeTeam === "tour") manques.forEach(function (t) {
    var idees = PERSOS.filter(function (p) { return aCC(p, t) && p.cs >= 5 && !persos.some(function (q) { return q === p; }); }).sort(function (a, b) { return b.cs - a.cs; }).slice(0, 3).map(function (p) { return p.n; });
    if (idees.length) h += '<p class="cc-conseil" style="margin:0">' + esc(T("Il manque : {type}. Essaie {liste}.", { type: T(CC_TYPE[t]), liste: idees.join(", ") })) + "</p>";
  });
  return h;
}
/* « Team conseillée pour » : le mode de la tier list utilisé (par défaut celui qui va avec le mode de team) */
var objectifTeam = "";
function objectifCourant() { return objectifTeam || OBJECTIF_DEFAUT[etat.modeTeam] || "raid"; }
function nomObjectif(M) { var m = MODES_MUT.filter(function (x) { return x.id === M; })[0]; return m ? T(m.nom) : M; }
function rendreObjectif() {
  var M = objectifCourant();
  el("team-objectif").innerHTML = MODES_MUT.map(function (m) { return '<option value="' + m.id + '"' + (m.id === M ? " selected" : "") + ">" + esc(T(m.nom)) + "</option>"; }).join("");
}
function rendreNoteTeam(team) {
  var M = objectifCourant(), r = noteTeam(team, M, false), e = function (v) { return dec(Math.round(v)); };
  if (!team.some(Boolean)) { el("team-note").innerHTML = ""; return; }
  el("team-note").innerHTML = '<div><span class="etiq">' + esc(T("Note de la team (tier list · {mode})", { mode: nomObjectif(M) })) + "</span> <b>" + e(r.total) + "</b></div>" +
    '<div class="aide">' + esc(T("dégâts {a} · boosts entre persos {b} · contrôle {c}", { a: e(r.degats), b: e(r.boosts), c: e(r.controle) })) + "</div>" +
    '<div class="aide">' + esc(T("Même calcul que la tier list : 1000 = la note du meilleur perso du mode, tout seul. Les boosts d'un perso comptent seulement si leur condition est remplie dans la team (famille de 3, perso lié, Physique ou Magique, voisins).")) + "</div>";
}

var PAIRES_MAIN_TXT = [["", "", N("Aucune")], ["cdr", "cdr", N("Cooldown + Cooldown")], ["cdr", "dmg", N("Cooldown + Dégâts")], ["dmg", "dmg", N("Dégâts + Dégâts")], ["cdr", "cd", N("Cooldown + Dégâts crit")], ["dmg", "cd", N("Dégâts + Dégâts crit")], ["cd", "cd", N("Dégâts crit + Dégâts crit")]];
var PAIRES_SUB_TXT = [["", "", N("Aucune")], ["cc", "cc", N("Chance crit + Chance crit")], ["cc", "acd", N("Chance crit + Cooldown capacité")], ["acd", "acd", N("Cooldown capacité ×2")], ["cc", "dot", N("Chance crit + DOT")], ["acd", "dot", N("Cooldown capacité + DOT")], ["dot", "dot", N("DOT + DOT")]];
function indexPaire(liste, a, b) { for (var k = 0; k < liste.length; k++) { if ((liste[k][0] === a && liste[k][1] === b) || (liste[k][0] === b && liste[k][1] === a)) return k; } return 0; }
var cacheOptionsPersos = {};
function optionsPersos() {
  var miens = Object.keys(etat.collection).filter(function (n) { return PAR_NOM[n]; }).sort(function (a, b) { return a.localeCompare(b); });
  var cle = LANGUE + "|" + miens.join(",");
  if (cacheOptionsPersos[cle]) return cacheOptionsPersos[cle];
  var groupes = {};
  PERSOS.forEach(function (p) { var r = p.ra || "Autres"; (groupes[r] = groupes[r] || []).push(p); });
  var haut = miens.length ? '<optgroup label="' + esc(T("Mes persos")) + '">' + miens.map(function (n) { return '<option value="' + esc(n) + '">✓ ' + esc(n) + "</option>"; }).join("") + "</optgroup>" : "";
  return (cacheOptionsPersos[cle] = haut + ORDRE_RARETES.filter(function (r) { return groupes[r]; }).map(function (r) {
    return '<optgroup label="' + esc(T(r)) + '">' + groupes[r].sort(function (a, b) { return a.n.localeCompare(b.n); }).map(function (p) { return '<option value="' + esc(p.n) + '">' + esc(p.n) + "</option>"; }).join("") + "</optgroup>";
  }).join(""));
}
function optSel(liste, val) { return liste.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }

function rendreModes() {
  el("modes-team").innerHTML = MODES.map(function (m) {
    var n = placesMode(m.id);
    return '<button type="button" class="choix" data-mode="' + m.id + '" aria-pressed="' + (etat.modeTeam === m.id) + '"><b>' + esc(T(m.nom)) + "</b><small>" + (m.id === "normal" ? esc(T("{n} persos (Unit Slot {s})", { n: n, s: etat.nivSlot })) : esc(T(m.txt))) + "</small></button>";
  }).join("");
}
function rendreSlot(b, i, n, ligne) {
  var fl = '<span class="slot-fleches"><button type="button" data-act="gauche" aria-label="' + esc(T("Déplacer à gauche")) + '"' + (i === 0 ? " disabled" : "") + '>←</button><button type="button" data-act="droite" aria-label="' + esc(T("Déplacer à droite")) + '"' + (i === n - 1 ? " disabled" : "") + '>→</button>' + (b ? '<button type="button" data-act="vider" aria-label="' + esc(T("Retirer ce perso")) + '">✕</button>' : "") + "</span>";
  // les persos déjà posés à une autre place sont grisés : dans le jeu, on ne peut pas poser 2 fois le même perso
  var opts = optionsPersos();
  nomsPoses.forEach(function (nom, j) { if (nom && j !== i && (!b || nom !== b.perso)) opts = opts.split('value="' + esc(nom) + '"').join('value="' + esc(nom) + '" disabled'); });
  var tete = '<div class="slot-tete"><span class="slot-num">' + (i + 1) + '</span><select data-champ="perso" aria-label="' + esc(T("Perso de la place {n}", { n: i + 1 })) + '"><option value="">' + esc(T("— Place vide —")) + "</option>" + opts.replace('value="' + (b ? esc(b.perso) : "\u0000") + '"', 'value="' + (b ? esc(b.perso) : "") + '" selected') + "</select>" + fl + "</div>";
  if (!b) return '<div class="slot vide-slot" data-slot="' + i + '">' + tete + "</div>";
  var p = ligne.p, r = ligne.avec, s = ligne.seul;
  var sp = p.ex && SPECIAUX[p.ex] ? SPECIAUX[p.ex] : null;
  var champs =
    '<label class="champ">' + T("Étoiles") + '<select data-champ="etoiles">' + optSel(ETOILES.map(function (m, k) { return [k, k + "★ (" + fois(m) + ")"]; }), b.etoiles) + "</select></label>" +
    '<label class="champ">' + T("Mutation") + '<select data-champ="mut">' + optSel(MUTATIONS.map(function (m) { return [m.id, T(m.nom)]; }), b.mut) + "</select></label>" +
    '<label class="champ">' + T("Trait") + '<select data-champ="trait">' + optSel(TRAITS.map(function (t) { return [t.id, T(t.nom)]; }), b.trait) + "</select></label>" +
    '<label class="champ">' + T("Set (2 pièces)") + '<select data-champ="set">' + optSel([["", T("Aucun")]].concat(SETS.map(function (x) { return [x.id, x.nom]; })), b.haut.set === b.bas.set ? b.haut.set : "") + "</select></label>" +
    '<label class="champ">' + T("Pièces") + '<select data-champ="et"' + (b.haut.set ? "" : " disabled") + ">" + optSel([[1, "1★"], [2, "2★"], [3, "3★"]], b.haut.et) + "</select></label>" +
    '<label class="champ">' + T("Stats principales") + '<select data-champ="mains"' + (b.haut.set ? "" : " disabled") + ">" + optSel(PAIRES_MAIN_TXT.map(function (x, k) { return [k, T(x[2])]; }), indexPaire(PAIRES_MAIN_TXT, b.haut.main, b.bas.main)) + "</select></label>" +
    '<label class="champ">' + T("Stats secondaires") + '<select data-champ="subs"' + (b.haut.set ? "" : " disabled") + ">" + optSel(PAIRES_SUB_TXT.map(function (x, k) { return [k, T(x[2])]; }), indexPaire(PAIRES_SUB_TXT, b.haut.sub, b.bas.sub)) + "</select></label>" +
    (sp ? '<label class="champ">' + T("Accessoire spécial") + '<select data-champ="special">' + optSel([["", T("Aucun")]].concat(sp.map(function (x) { return [x.id, x.nom]; })), b.special) + "</select></label>" : "");
  var bo = ligne.boosts, chips = bo.recus.map(function (t) { return '<span class="chip bon">' + esc(t) + "</span>"; }).join("");
  if (bo.bloques) chips += '<span class="chip">' + esc(T("Full Borg : il ne reçoit aucun buff d'allié")) + "</span>";
  // ce que dit la tier list du mode choisi : son rang, et la meilleure mutation si ce n'est pas la sienne
  var M = objectifCourant(), rg = rangsTier(M)[p.n], mBest = mutConseillee(p, M);
  var tier = (rg ? '<span class="chip tier-chip rang-' + RANGS_TIER.map(function (x) { return x[0]; }).indexOf(rg.rang) + '" title="' + esc(T("Rang {r} · place {n} sur {t}", { r: rg.rang, n: rg.place, t: rg.total })) + '">' + esc(T("Tier {r}", { r: rg.rang })) + "</span>" : "") +
    (mBest && b.mut !== mBest && MUT[mBest] ? '<span class="chip">' + esc(T("Meilleure mutation ici : {m}.", { m: MUT[mBest].nom })) + "</span>" : "");
  return '<div class="slot" data-slot="' + i + '">' + tete +
    '<div class="slot-perso"><button type="button" class="lien-image" data-fiche="' + esc(p.n) + '" aria-label="' + esc(T("Fiche")) + " · " + esc(p.n) + '">' + imagePerso(p, "vignette") + "</button>" +
    '<div class="chips">' + tier + rarChip(p.ra) + typeChip(p.ca) + elChip(p) + (p.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + chipsRoles(p) + (r.capa ? '<span class="chip">' + esc(r.capa.nom) + dp() + secondes(dec(r.capa.eff)) + "</span>" : "") + "</div></div>" +
    '<div class="slot-dps"><div><span class="etiq">' + T("DPS dans la team") + "</span><br><b>" + fmt(r.dps) + "</b></div><span>" + esc(T("seul : {v}", { v: fmt(s.dps) })) + (r.dps > s.dps * 1.0001 ? "<br>" + esc(T("boosts : {x}", { x: fois(r.dps / s.dps) })) : "") + "</span></div>" +
    '<div class="grille2">' + champs + "</div>" +
    (optionsDe(p).some(function (x) { return !x.auto || x.capa; }) ? '<details class="pli slot-opts"' + (Object.keys(b.opts || {}).length ? " open" : "") + "><summary>" + T("Barre et capacité") + '</summary><div class="opts">' + htmlOptions(p, b, true, r.capa) + "</div></details>" : "") +
    (chips ? '<div class="recus">' + chips + "</div>" : "") +
    '<div class="ligne-btn"><button type="button" class="btn petit" data-act="max">' + T("Build max") + '</button><button type="button" class="btn petit" data-act="simuler">' + T("Ouvrir dans le simulateur") + "</button></div>" +
    "</div>";
}
function rendreSynergies(res, team) {
  var html = [], fam = res.familles;
  var presents = {}; team.forEach(function (b) { if (b) presents[b.perso] = 1; });
  var tags = Object.keys(fam).sort(function (a, b) { return fam[b] - fam[a] || a.localeCompare(b); });
  var lignes = tags.map(function (t) {
    var on = fam[t] >= SYN_MIN;
    var effets = [];
    PERSOS.forEach(function (p) { if (!presents[p.n]) return; (p.syn || []).forEach(function (s) { if (s.tag === t) effets.push({ p: p, s: s }); }); });
    return '<div class="syn' + (on ? " on" : "") + '"><div><b>' + esc(t) + "</b> · " + esc(T("{a} / {b} persos", { a: fam[t], b: SYN_MIN })) + ' <span class="etat ' + (on ? "mesure" : "inconnu") + '">' + (on ? T("active") : T("pas active")) + "</span></div>" +
      (effets.length ? "<div>" + effets.map(function (e) { return "<b>" + esc(e.p.n) + "</b> — " + esc(e.s.nom.replace(/^Synergy \| /, "")) + dp() + esc(texteJeu(e.s.txt)).replace(/\n+/g, " ") + (COMPTEES[e.p.n] && on ? ' <span class="oui">' + T("(compté)") + "</span>" : ""); }).join("<br>") + "</div>" : '<div class="aide">' + T("Aucun perso posé de cette famille n'a de synergie.") + "</div>") + "</div>";
  });
  var supports = team.filter(function (b) { return b && COMPTEES[b.perso] && !(PAR_NOM[b.perso].syn || []).length; }).map(function (b) { return esc(b.perso); });
  html.push(lignes.length ? '<div class="syn-liste">' + lignes.join("") + "</div>" : '<div class="vide">' + T("Pose des persos pour voir leurs familles et leurs synergies.") + "</div>");
  if (supports.length) html.push('<p class="aide">' + T("Boosts de support comptés : {liste}.", { liste: supports.join(", ") }) + "</p>");
  return html.join("");
}
var nomsPoses = []; // les persos de la team affichée (pour griser les doubles dans les menus)
function rendreTeam() {
  rendreModes();
  var team = teamVisible(), n = team.length, res = calcTeam(team);
  nomsPoses = team.map(function (b) { return b ? b.perso : ""; });
  var doubles = doublesDe(team);
  el("team-double").hidden = !doubles.length;
  el("team-double").textContent = doubles.length ? T("En double : {liste}. Dans le jeu, on ne peut poser chaque perso qu'une fois : enlève les doubles.", { liste: doubles.join(", ") }) : "";
  var poses = team.filter(Boolean).length;
  el("team-titre").textContent = T("DPS de la team · {mode}", { mode: T(MODE[etat.modeTeam].nom) });
  el("team-dps").textContent = fmt(res.total);
  el("team-sous").textContent = T("{a} / {b} persos posés · sans les boosts entre persos : {v}", { a: poses, b: n, v: fmt(res.totalSeul) }) + (res.totalSeul > 0 && res.total > res.totalSeul * 1.0001 ? " " + T("(boosts : {x})", { x: fois(res.total / res.totalSeul) }) : "");
  el("team-arbre").textContent = T("Arbre de compétences : Unit Damage niveau {a}, Unit Crit niveau {b}, Unit Slot niveau {c}. Change-les dans l'onglet Arbre.", { a: etat.nivDmg, b: etat.nivCc, c: etat.nivSlot });
  el("team-slots").innerHTML = team.map(function (b, i) { return rendreSlot(b, i, n, res.lignes[i]); }).join("");
  el("team-synergies").innerHTML = rendreSynergies(res, team);
  rendreObjectif();
  rendreNoteTeam(team);
  el("team-conseil-aide").textContent = T("Team conseillée : le site ajoute un par un les persos qui font monter le plus la note de la team, avec les calculs de la tier list du mode choisi (dégâts, contrôles, boosts d'équipe). Il vérifie les familles, les liens, Physique ou Magique, et donne à chaque perso la meilleure mutation du mode (tes persos gardent la leur).");
  el("team-cc").innerHTML = rendreCCTeam(team, res);
  var n0 = nbMesPersos();
  el("team-mien").checked = filtreMesPersos(); el("team-mien").disabled = !n0;
  el("team-mien-aide").innerHTML = n0 ? esc(PL(n0, N("({n} perso coché)"), N("({n} persos cochés)"))) : '(<a href="collection.html">' + esc(T("coche-les d'abord dans Mes persos")) + "</a>)";
  rendreSoutiens();
  rendreTeamsNommees();
}

/* ---------------- mes teams enregistrées (etat.teamsNommees, voir 2_regles.js) ---------------- */
function teamCourte(team) { return team.map(function (b) { return b ? compacterBuild(b) : 0; }); }
function teamDepliee(t) { return t.map(function (a) { return a ? deplierBuild(a) : null; }); }
function signatureTeam(t) { var a = t.slice(); while (a.length && !a[a.length - 1]) a.pop(); return JSON.stringify(a); }
function rendreTeamsNommees() {
  var l = etat.teamsNommees, ici = signatureTeam(teamCourte(teamVisible()));
  el("tn-liste").innerHTML = l.length ? l.map(function (x, i) {
    var team = teamDepliee(x.t), noms = team.filter(Boolean).map(function (b) { return b.perso; });
    var on = x.m === etat.modeTeam && signatureTeam(x.t) === ici;
    return '<div class="tn' + (on ? " on" : "") + '"><div class="tn-tete"><b>' + esc(x.n) + '</b><span class="chip">' + esc(T(MODE[x.m].nom)) + "</span>" + (on ? '<span class="chip bon">' + T("affichée") + "</span>" : "") + "</div>" +
      '<div class="tn-info"><span class="combien">' + fmt(calcTeam(team).total) + '</span><span class="aide">' + esc(PL(noms.length, N("{n} perso"), N("{n} persos"))) + "</span></div>" +
      '<p class="aide tn-noms">' + esc(noms.join(", ") || T("Team vide")) + "</p>" +
      '<div class="ligne-btn"><button type="button" class="btn petit prim" data-tn-charger="' + i + '"' + (on ? " disabled" : "") + ">" + T("Charger") + '</button><button type="button" class="btn petit" data-tn-remplacer="' + i + '" title="' + esc(T("Remplacer par la team affichée")) + '">' + T("Remplacer") + '</button><button type="button" class="btn petit" data-tn-suppr="' + i + '">' + T("Supprimer") + "</button></div></div>";
  }).join("") : '<div class="vide">' + T("Aucune team enregistrée. Donne un nom à ta team, puis clique sur « Enregistrer cette team ».") + "</div>";
}
el("tn-garder").addEventListener("click", function () {
  var team = teamVisible();
  if (!team.some(Boolean)) { window.alert(T("Pose d'abord des persos dans la team.")); return; }
  var nom = el("tn-nom").value.trim().slice(0, 40) || T("Team {mode} {n}", { mode: T(MODE[etat.modeTeam].nom), n: etat.teamsNommees.length + 1 });
  var x = { n: nom, m: etat.modeTeam, t: teamCourte(team) };
  var deja = etat.teamsNommees.filter(function (y) { return y.n.toLowerCase() === nom.toLowerCase(); })[0];
  if (deja) {
    if (!window.confirm(T("Une team s'appelle déjà « {nom} ». La remplacer ?", { nom: deja.n }))) return;
    etat.teamsNommees[etat.teamsNommees.indexOf(deja)] = x;
  } else {
    if (etat.teamsNommees.length >= MAX_TEAMS_NOMMEES) { window.alert(T("Tu as déjà {n} teams enregistrées. Supprimes-en une d'abord.", { n: MAX_TEAMS_NOMMEES })); return; }
    etat.teamsNommees.unshift(x);
  }
  ecrire(); el("tn-nom").value = ""; rendreTeamsNommees();
  var bt = this; bt.textContent = T("Team enregistrée !"); clearTimeout(bt._minuteur); bt._minuteur = setTimeout(function () { bt.textContent = T("Enregistrer cette team"); }, 1500);
});
el("tn-nom").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); el("tn-garder").click(); } });
el("tn-liste").addEventListener("click", function (e) {
  var b = e.target.closest("[data-tn-charger], [data-tn-remplacer], [data-tn-suppr]"); if (!b || b.disabled) return;
  var i = +(b.getAttribute("data-tn-charger") || b.getAttribute("data-tn-remplacer") || b.getAttribute("data-tn-suppr")), x = etat.teamsNommees[i]; if (!x) return;
  if (b.hasAttribute("data-tn-charger")) {
    var modeAvant = etat.modeTeam, avant = teamStockee(x.m).slice();
    etat.modeTeam = x.m; etat.teams[x.m] = teamDepliee(x.t); ecrire(); rendreTeam();
    montrerBandeau(esc(T("Team « {nom} » chargée.", { nom: x.n })), [[T("OK")], [T("Remettre ma team"), function () { etat.teams[x.m] = avant; etat.modeTeam = modeAvant; ecrire(); rendreTeam(); }]]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else if (b.hasAttribute("data-tn-remplacer")) {
    if (!teamVisible().some(Boolean)) { window.alert(T("Pose d'abord des persos dans la team.")); return; }
    if (!window.confirm(T("Remplacer « {nom} » par la team affichée ?", { nom: x.n }))) return;
    x.m = etat.modeTeam; x.t = teamCourte(teamVisible()); ecrire(); rendreTeamsNommees();
  } else {
    if (!window.confirm(T("Supprimer la team « {nom} » ?", { nom: x.n }))) return;
    etat.teamsNommees.splice(i, 1); ecrire(); rendreTeamsNommees();
  }
});
function majTeam(f) { var t = teamStockee(etat.modeTeam); f(t); etat.teams[etat.modeTeam] = t; rendreTeam(); ecrire(); }
el("modes-team").addEventListener("click", function (e) { var t = e.target.closest("[data-mode]"); if (!t) return; etat.modeTeam = t.getAttribute("data-mode"); objectifTeam = ""; rendreTeam(); ecrire(); });
el("team-objectif").addEventListener("change", function () { objectifTeam = this.value === OBJECTIF_DEFAUT[etat.modeTeam] ? "" : this.value; rendreTeam(); });
el("team-slots").addEventListener("change", function (e) {
  var s0 = e.target.closest("[data-slot]");
  if (s0 && (e.target.hasAttribute("data-opt") || e.target.hasAttribute("data-opt-param"))) {
    var k = +s0.getAttribute("data-slot");
    majTeam(function (t) { if (t[k]) { lireOption(e.target, t[k]); t[k] = normaliser(t[k]); } });
    return;
  }
  var s = e.target.closest("[data-slot]"), champ = e.target.getAttribute("data-champ"); if (!s || !champ) return;
  var i = +s.getAttribute("data-slot"), v = e.target.value;
  majTeam(function (t) {
    if (champ === "perso") {
      if (!v) { t[i] = null; return; }
      if (t.slice(0, placesMode(etat.modeTeam)).some(function (x, j) { return x && j !== i && x.perso === v; })) { window.alert(T("Ce perso est déjà dans la team : dans le jeu, on ne peut pas poser 2 fois le même perso.")); return; }
      if (t[i]) { var nb = normaliser(Object.assign({}, t[i], { perso: v })); if (!specialDe(PAR_NOM[v], nb.special)) nb.special = ""; t[i] = nb; }
      else t[i] = buildChoisi(v);
      return;
    }
    var b = t[i]; if (!b) return;
    if (champ === "etoiles") b.etoiles = +v;
    else if (champ === "mut") b.mut = v;
    else if (champ === "trait") b.trait = v;
    else if (champ === "special") b.special = v;
    else if (champ === "set") { b.haut.set = v; b.bas.set = v; if (v && !b.haut.main) { b.haut.main = "cdr"; b.bas.main = "cdr"; b.haut.sub = "cc"; b.bas.sub = "cc"; } }
    else if (champ === "et") { b.haut.et = +v; b.bas.et = +v; }
    else if (champ === "mains") { var m = PAIRES_MAIN_TXT[+v]; b.haut.main = m[0]; b.bas.main = m[1]; }
    else if (champ === "subs") { var u = PAIRES_SUB_TXT[+v]; b.haut.sub = u[0]; b.bas.sub = u[1]; }
    t[i] = normaliser(b);
  });
});
el("team-slots").addEventListener("click", function (e) {
  var fi = e.target.closest("[data-fiche]"); if (fi) { ouvrirFiche(fi.getAttribute("data-fiche")); return; }
  var bt = e.target.closest("[data-act]"), s = e.target.closest("[data-slot]"); if (!bt || !s) return;
  var i = +s.getAttribute("data-slot"), act = bt.getAttribute("data-act"), n = placesMode(etat.modeTeam);
  if (act === "simuler") { var b0 = teamStockee(etat.modeTeam)[i]; if (b0) allerAuSimulateur(normaliser(b0)); return; }
  majTeam(function (t) {
    if (act === "gauche" && i > 0) { var x = t[i - 1]; t[i - 1] = t[i]; t[i] = x; }
    else if (act === "droite" && i < n - 1) { var y = t[i + 1]; t[i + 1] = t[i]; t[i] = y; }
    else if (act === "vider") t[i] = null;
    else if (act === "max" && t[i]) t[i] = Object.assign(buildMax(t[i].perso), { opts: t[i].opts });
  });
});
el("team-conseil").addEventListener("click", function () {
  var n = placesMode(etat.modeTeam), M = objectifCourant(), l = teamConseillee(etat.modeTeam, n, M);
  majTeam(function (t) { for (var i = 0; i < n; i++) t[i] = l[i] ? l.builds[i] : null; });
});
el("team-remplir").addEventListener("click", function () {
  var n = placesMode(etat.modeTeam);
  var dps = {}; persosDispo().forEach(function (p) { dps[p.n] = calc(p, buildChoisi(p.n)).dps; });
  var meilleurs = persosDispo().sort(function (a, b) { return dps[b.n] - dps[a.n]; }).slice(0, n);
  majTeam(function (t) { for (var i = 0; i < n; i++) t[i] = meilleurs[i] ? buildChoisi(meilleurs[i].n) : null; });
});
el("team-max").addEventListener("click", function () { majTeam(function (t) { t.forEach(function (b, i) { if (b) t[i] = Object.assign(buildMax(b.perso), { opts: b.opts }); }); }); });
el("team-vider").addEventListener("click", function () { majTeam(function (t) { for (var i = 0; i < t.length; i++) t[i] = null; }); });
el("team-lien").addEventListener("click", function () {
  var t = teamVisible();
  if (!t.some(Boolean)) { window.alert(T("Pose d'abord des persos dans la team.")); return; }
  copierLien(lienTeam(etat.modeTeam, t), this);
});
el("team-mien").addEventListener("change", function () { etat.mesPersos = this.checked; ecrire(); rendreTeam(); });
el("team-cc").addEventListener("change", function (e) {
  if (!e.target.hasAttribute("data-duree")) return;
  etat.dureeEnnemi = +e.target.value; ecrire(); rendreTeam();
});
/* la fiche d'un perso a un bouton « Je l'ai » */
function surCollection() { rendreTeam(); }

/* ---------------- persos qui boostent les autres : liste + « Ajouter à la team » ---------------- */
function rendreSoutiens() {
  var t = teamStockee(etat.modeTeam), n = placesMode(etat.modeTeam), libre = false;
  for (var i = 0; i < n; i++) if (!t[i]) libre = true;
  el("team-soutiens").innerHTML = SOUTIENS.map(function (x) {
    var pose = t.slice(0, n).some(function (b) { return b && b.perso === x.de; });
    var cible = x.cible === "M" ? T("persos Magiques") : x.cible === "P" ? T("persos Physiques") : x.cible ? T("persos {tag}", { tag: x.cible }) : x.voisin ? (x.voisin === true ? T("ses 2 voisins") : T("alliés à {n} cases", { n: x.voisin })) : T("toute la team");
    return '<div class="soutien"><div class="soutien-tete">' + (PAR_NOM[x.de] ? imageNom(x.de, "ico") + '<button type="button" class="btn lien" data-fiche="' + esc(x.de) + '">' + esc(x.de) + "</button>" : "<b>" + esc(x.de) + "</b>") +
      '<span class="chip">' + esc(cible) + "</span>" + (x.capa ? '<span class="chip">' + T("capacité") + "</span>" : '<span class="chip bon">' + T("toujours") + "</span>") + "</div>" +
      '<p class="aide">' + esc(T(x.txt)) + "</p>" +
      (PAR_NOM[x.de] ? '<button type="button" class="btn petit" data-ajouter="' + esc(x.de) + '"' + (pose || !libre ? " disabled" : "") + ">" + (pose ? T("Déjà dans la team") : T("Ajouter à la team")) + "</button>" : "") + "</div>";
  }).join("");
}
el("team-soutiens").addEventListener("click", function (e) {
  var f = e.target.closest("[data-fiche]"); if (f) { ouvrirFiche(f.getAttribute("data-fiche")); return; }
  var a = e.target.closest("[data-ajouter]"); if (!a || a.disabled) return;
  var nom = a.getAttribute("data-ajouter"), x = SOUTIEN[nom];
  majTeam(function (t) {
    var n = placesMode(etat.modeTeam);
    for (var i = 0; i < n; i++) if (!t[i]) { var b = buildChoisi(nom); if (x && x.capa) b.opts = Object.assign({}, b.opts, { capa: true }); t[i] = normaliser(b); return; }
  });
});

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreTeam(); }
window.__simDAR = { teamConseillee: teamConseillee, noteTeam: noteTeam, calcTeam: calcTeam, boostsTeam: boostsTeam, REGLES_BOOSTS: REGLES_BOOSTS, teamVisible: teamVisible, rendreTeam: rendreTeam };
