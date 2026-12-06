"use strict";
var dernierFocus = null, ficheOuverte = "";
/* image du perso (la couverture de sa carte sur le Trello officiel) ; le cadre coupe les boutons du jeu, à droite de l'image */
function imagePerso(p, classe) {
  if (!p.im) return '<span class="' + classe + ' sans-image" aria-hidden="true"></span>';
  return '<span class="' + classe + '"><img src="../commun/persos/' + esc(p.im) + '.webp" alt="" loading="lazy" decoding="async"></span>';
}
/* ---------------- mutation conseillée selon le mode de jeu ---------------- */
var LETTRES_MUT = { S: "seraph", G: "genius", H: "honored" };
var RANGS_MUT = [N("Recommandée"), N("Alternative"), N("Alternative 2")];
var RANGS_MUT_COURT = [N("recommandée"), N("alternative"), N("alternative 2")];
var RAISONS_MUT = {
  crit: N("Il fait beaucoup de coups critiques : Genius les rend ×1,25 plus forts."),
  vitesse: N("Tout vient de ses attaques : Seraph le fait attaquer 15 % plus vite."),
  capa: N("Sa capacité fait une grosse partie de ses dégâts : Honored la relance plus souvent."),
  ctl: N("Il sert surtout à contrôler les ennemis avec sa capacité : Honored la relance plus souvent."),
  eq: N("Il sert surtout à booster l'équipe avec sa capacité : Honored la relance plus souvent."),
  ctl_att: N("Ses contrôles viennent de ses attaques : Seraph le fait attaquer plus vite."),
  eq_att: N("Son boost d'équipe vient de ses attaques : Seraph le fait attaquer plus vite.")
};
function choixMut(p) {
  var c = (p.mc || {})[etat.modeMut]; if (!c) return [];
  return c.o.split("").map(function (l, i) { return { m: MUT[LETTRES_MUT[l]], e: c.e[i] }; });
}
function rangMut(p, id) { var l = choixMut(p); for (var i = 0; i < l.length; i++) if (l[i].m.id === id) return i; return -1; }
function selectModeMut() {
  return '<select class="mode-mut" data-mode-mut aria-label="' + esc(T("Mode de jeu")) + '">' + MODES_MUT.map(function (m) {
    return '<option value="' + m.id + '"' + (etat.modeMut === m.id ? " selected" : "") + ">" + esc(T(m.nom)) + "</option>";
  }).join("") + "</select>";
}
function blocMutation(p) {
  var l = choixMut(p); if (!l.length) return "";
  var c = p.mc[etat.modeMut];
  return '<div class="mut-conseil">' + selectModeMut() + '<ul class="mut-choix">' + l.map(function (x, i) {
    var ecart = !i ? "" : Math.abs(x.e) < 0.5 ? T("presque pareil") : T("{v} % de moins", { v: dec(Math.round(Math.abs(x.e))) });
    return "<li><span class=\"chip" + (i ? "" : " bon") + '">' + esc(T(RANGS_MUT[i])) + "</span> <b>" + esc(x.m.nom) + "</b>" + (ecart ? ' <span class="aide">' + esc(ecart) + "</span>" : "") + "</li>";
  }).join("") + "</ul>" + (RAISONS_MUT[c.r] ? '<p class="aide">' + esc(T(RAISONS_MUT[c.r])) + "</p>" : "") + "</div>";
}
/* changer de mode : partout sur le site (gardé), la fiche ouverte et la page se refont */
document.addEventListener("change", function (e) {
  var s = e.target.closest ? e.target.closest("[data-mode-mut]") : null; if (!s) return;
  etat.modeMut = s.value; ecrire();
  if (ficheOuverte) ouvrirFiche(ficheOuverte, true);
  if (typeof surModeMut === "function") surModeMut();
});
/* la même chose à partir d'un nom (rien si ce n'est pas un perso) */
function imageNom(n, classe) { return PAR_NOM[n] ? imagePerso(PAR_NOM[n], classe) : ""; }
/* image d'un objet, accessoire, épée, zone ou raid (couverture de sa carte Trello) ; rien s'il n'en a pas */
function imageObjet(n, classe) {
  var f = (JEU.imgObj || {})[n];
  return f ? '<span class="' + classe + '"><img src="../commun/objets/' + esc(f) + '.webp" alt="" loading="lazy" decoding="async"></span>' : "";
}
function ouvrirFiche(nom, garderFocus) {
  var p = PAR_NOM[nom]; if (!p) return;
  if (!garderFocus) dernierFocus = document.activeElement;
  ficheOuverte = nom;
  var setConseil = conseilSet(p);
  var sp = p.ex && SPECIAUX[p.ex] ? SPECIAUX[p.ex].map(function (x) { return x.nom + (x.v ? " (+" + x.v + signePct() + ")" : ""); }).join(", ") : "";
  el("fenetre").innerHTML =
    '<div class="fenetre-tete">' + (p.im ? imagePerso(p, "fiche-img") : "") + '<div class="fiche-nom"><h2 id="fen-titre">' + esc(p.n) + '</h2><span class="vrai">' + esc(p.v) + (p.tg ? " · " + esc(p.tg) : "") + '</span><div class="chips">' + rarChip(p.ra) + typeChip(p.ca) + elChip(p) + sourceChip(p) + chipsRoles(p) + '</div></div><button type="button" class="btn petit" id="fen-fermer">' + T("Fermer") + "</button></div>" +
    '<div class="stats"><div class="stat"><span>' + T("Dégâts") + "</span><b>" + (p.d > 0 ? fmt(p.d) : "?") + '</b></div><div class="stat"><span>' + T("Attaque") + "</span><b>" + (p.s > 0 ? secondes(p.s) : "?") + '</b></div><div class="stat"><span>' + T("Crit") + "</span><b>" + pct(p.cc) + '</b></div><div class="stat"><span>' + T("Dégâts crit") + "</span><b>" + pct(p.cd) + '</b></div><div class="stat"><span>' + T("DPS max") + "</span><b>" + fmt(dpsMax(p)) + "</b></div></div>" +
    (p.w ? "<p>" + esc(T(p.w)) + "</p>" : "") + (p.no ? '<p class="aide">' + esc(T(p.no)) + "</p>" : "") +
    '<dl class="conseils" style="margin:0">' +
      (setConseil ? "<div><dt>" + T("Set conseillé") + "</dt><dd>" + esc(setConseil) + "</dd></div>" : "") +
      (sp ? "<div><dt>" + T("Accessoire spécial") + "</dt><dd>" + esc(sp) + "</dd></div>" : "") +
      (p.mc ? "<div><dt>" + T("Mutation") + "</dt><dd>" + blocMutation(p) + "</dd></div>" : "") +
      (p.sy && p.sy.nom ? "<div><dt>" + T("Synergie") + "</dt><dd>" + esc(p.sy.nom) + (p.sy.condition ? dp() + esc(condSyn(p.sy.condition)) : "") + "</dd></div>" : "") +
      (p.de && p.de.length ? "<div><dt>" + T("Vient de") + "</dt><dd>" + p.de.map(lienFiche).join(", ") + "</dd></div>" : "") +
      (p.ev && p.ev.length ? "<div><dt>" + T("Évolue en") + "</dt><dd>" + p.ev.map(lienFiche).join(", ") + "</dd></div>" : "") +
    "</dl>" +
    '<div class="ligne-btn"><button type="button" class="btn prim" id="fen-simuler">' + T("Tester ce perso") + '</button><button type="button" class="btn" id="fen-jelai" aria-pressed="' + jeLAi(p.n) + '">' + (jeLAi(p.n) ? "✓ " + T("Je l'ai") : T("Je l'ai")) + "</button>" + (p.t ? '<a class="btn" href="https://trello.com/c/' + esc(p.t) + '" target="_blank" rel="noopener">' + T("Carte Trello") + "</a>" : "") + "</div>" +
    "<h3>" + T("Capacités (texte du jeu)") + '</h3><div class="kit" style="max-height:none">' + kitHtml(p.k) + "</div>";
  el("voile").hidden = false;
  if (!garderFocus) el("fen-fermer").focus();
  el("fen-fermer").addEventListener("click", fermerFiche);
  el("fen-simuler").addEventListener("click", function () { fermerFiche(); testerPerso(p.n); });
  el("fen-jelai").addEventListener("click", function () {
    basculerJeLAi(p.n);
    this.setAttribute("aria-pressed", String(jeLAi(p.n)));
    this.textContent = jeLAi(p.n) ? "✓ " + T("Je l'ai") : T("Je l'ai");
  });
  el("fenetre").querySelectorAll("[data-fiche-lien]").forEach(function (a) { a.addEventListener("click", function () { ouvrirFiche(a.getAttribute("data-fiche-lien")); }); });
}
function lienFiche(n) { return PAR_NOM[n] ? '<button type="button" class="btn lien" data-fiche-lien="' + esc(n) + '">' + esc(n) + "</button>" : esc(n); }
function fermerFiche() { el("voile").hidden = true; ficheOuverte = ""; if (dernierFocus && dernierFocus.focus) dernierFocus.focus(); }
el("voile").addEventListener("click", function (e) { if (e.target === el("voile")) fermerFiche(); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !el("voile").hidden) fermerFiche(); });
