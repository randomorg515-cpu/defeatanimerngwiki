"use strict";
/* ---------------- tier list calculée : une note par mode (p.mc[mode].t, sur 1000, faite par mutations_conseil.js) ---------------- */
var ELEMENTS = ["Fire", "Ice", "Wind", "Earth", "Light", "Dark"];
/* rangs (RANGS_TIER) : dans commun/js/8_team.js, le créateur de team les utilise aussi */
var EXPLIQUE_MODE = {
  tour: N("Tour infinie : des vagues sans fin. Les contrôles (étourdir, geler, faire reculer) comptent beaucoup, puis les dégâts de zone."),
  zones: N("Zones : des vagues d'ennemis. Les dégâts de zone comptent le plus, les contrôles un peu."),
  raid: N("Raids : des vagues puis un boss. Moitié dégâts sur un ennemi, moitié dégâts de zone."),
  boss: N("Raid de guilde et World Raid : un seul boss. Seuls les dégâts sur un ennemi et les boosts d'équipe comptent.")
};
var elemTier = "";
function rendreFiltresTier() {
  el("t-mode").innerHTML = MODES_MUT.map(function (m) { return '<option value="' + m.id + '"' + (etat.modeMut === m.id ? " selected" : "") + ">" + esc(T(m.nom)) + "</option>"; }).join("");
  el("t-elem").innerHTML = '<option value="">' + esc(T("Tous")) + "</option>" + ELEMENTS.map(function (e) { return '<option value="' + e + '"' + (elemTier === e ? " selected" : "") + ">" + esc(e) + "</option>"; }).join("");
  var n = nbMesPersos();
  el("t-mien").checked = filtreMesPersos(); el("t-mien").disabled = !n;
  el("t-mien-aide").innerHTML = n ? esc(PL(n, N("({n} perso coché)"), N("({n} persos cochés)"))) : '(<a href="collection.html">' + esc(T("coche-les d'abord dans Mes persos")) + "</a>)";
}
function rendreTiers() {
  rendreFiltresTier();
  var M = etat.modeMut;
  el("t-explique").textContent = T(EXPLIQUE_MODE[M]);
  var l = PERSOS.filter(function (p) {
    return p.mc && p.mc[M] && typeof p.mc[M].t === "number" && p.so !== "forme" && (!elemTier || p.el === elemTier) && (!filtreMesPersos() || jeLAi(p.n));
  }).sort(function (a, b) { return b.mc[M].t - a.mc[M].t; });
  if (!l.length) { el("t-liste").innerHTML = '<div class="vide">' + T("Aucun perso trouvé.") + "</div>"; return; }
  // rangs par position (le haut de la liste = S+), au moins 1 perso en S+
  var html = "", debut = 0, cumul = 0;
  fermerBulle();
  placesTier = {};
  RANGS_TIER.forEach(function (r, i) {
    cumul += r[1];
    var fin = i === RANGS_TIER.length - 1 ? l.length : Math.max(i === 0 ? 1 : debut, Math.round(cumul * l.length));
    var bout = l.slice(debut, fin);
    bout.forEach(function (p, j) { placesTier[p.n] = { rang: r[0], place: debut + j + 1, total: l.length }; });
    debut = fin;
    html += '<div class="tier-rang rang-' + i + '"><div class="tier-lettre">' + r[0] + '</div><div class="tier-persos">' + (bout.length ? bout.map(function (p) {
      var mut = MUT[LETTRES_MUT[p.mc[M].o[0]]];
      return '<button type="button" class="tier-perso" data-bulle="' + esc(p.n) + '" aria-haspopup="dialog">' + imagePerso(p, "vignette") +
        '<span class="tier-nom">' + esc(p.n) + "</span>" + '<span class="tier-mut">' + esc(mut.nom) + "</span></button>";
    }).join("") : '<span class="aide">—</span>') + "</div></div>";
  });
  el("t-liste").innerHTML = html;
}
el("t-mode").addEventListener("change", function () { etat.modeMut = this.value; ecrire(); rendreTiers(); });
el("t-elem").addEventListener("change", function () { elemTier = this.value; rendreTiers(); });
el("t-mien").addEventListener("change", function () { etat.mesPersos = this.checked; ecrire(); rendreTiers(); });
/* ---------- bulle : pourquoi il est à cette place ---------- */
var placesTier = {}, bulleNom = "", bulleFixe = false;
var NOMS_PARTS = [N("Dégâts"), N("Contrôles"), N("Boost d'équipe")];
function contenuBulle(p) {
  var M = etat.modeMut, c = p.mc[M], pl = placesTier[p.n] || {}, x = c.x || [0, 0, 0, 0, 0], parts = c.p || [100, 0, 0];
  var mut = MUT[LETTRES_MUT[c.o[0]]], faits = [];
  if (x[0] >= 15) faits.push(T("Ses attaques font +{v} % de dégâts en plus (effets sur coup, zone, saignements…).", { v: x[0] }));
  if (x[1] >= 10) faits.push(T("Sa capacité fait {v} % de ses dégâts.", { v: x[1] }));
  if (x[2] >= 10) faits.push(T("{v} % de ses dégâts tournent tout seuls (DOT, invocations).", { v: x[2] }));
  if (x[3] >= 1) faits.push(M === "boss" ? T("Contre un boss seul, ses contrôles ne comptent pas.") : T("Il tient les ennemis environ {v} % du temps (étourdir, ralentir, faire reculer).", { v: x[3] }));
  if (x[4] >= 1) faits.push(T("Il booste l'équipe d'environ +{v} %.", { v: x[4] }));
  if (!faits.length) faits.push(T("Rien de spécial : sa note vient de ses attaques normales."));
  faits.push(T("Meilleure mutation ici : {m}.", { m: mut.nom }));
  var barre = '<div class="tb-barre">' + parts.map(function (v, i) { return v > 0 ? '<span class="tb-part tb-' + i + '" style="width:' + v + '%"></span>' : ""; }).join("") + "</div>" +
    '<div class="tb-legende">' + parts.map(function (v, i) { return '<span><i class="tb-' + i + '"></i>' + esc(T(NOMS_PARTS[i])) + " " + v + signePct() + "</span>"; }).join("") + "</div>";
  return '<div class="tb-tete">' + imagePerso(p, "ico grand") + "<div><b>" + esc(p.n) + '</b><div class="aide">' +
      esc(T("Rang {r} · place {n} sur {t}", { r: pl.rang || "?", n: pl.place || "?", t: pl.total || "?" })) + " · " + esc(T("note {v} / 1000", { v: Math.round(c.t) })) + "</div></div></div>" +
    '<p class="tb-titre">' + esc(T("D'où vient sa note :")) + "</p>" + barre +
    '<ul class="tb-faits">' + faits.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" +
    (LANGUE === "fr" && p.nt ? '<details class="tb-texte"><summary>Ce que dit son texte</summary><p>' + esc(p.nt) + "</p></details>" : "") +
    '<div class="tb-actions"><button type="button" class="btn petit" data-ouvrir-fiche="' + esc(p.n) + '">' + T("Fiche") + "</button></div>";
}
function montrerBulle(nom, bouton, fixe) {
  var p = PAR_NOM[nom], b = el("t-bulle"); if (!p || !p.mc || !p.mc[etat.modeMut]) return;
  bulleNom = nom; bulleFixe = fixe;
  b.innerHTML = contenuBulle(p); b.hidden = false;
  var r = bouton.getBoundingClientRect(), w = b.offsetWidth;
  var gauche = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  b.style.left = (gauche + window.scrollX) + "px";
  b.style.top = (r.bottom + window.scrollY + 6) + "px";
  document.querySelectorAll(".tier-perso[aria-expanded]").forEach(function (x) { x.removeAttribute("aria-expanded"); });
  if (fixe) bouton.setAttribute("aria-expanded", "true");
}
function fermerBulle() {
  var b = el("t-bulle"); if (b) b.hidden = true;
  bulleNom = ""; bulleFixe = false;
  document.querySelectorAll(".tier-perso[aria-expanded]").forEach(function (x) { x.removeAttribute("aria-expanded"); });
}
el("t-liste").addEventListener("click", function (e) {
  var t = e.target.closest("[data-bulle]"); if (!t) return;
  var nom = t.getAttribute("data-bulle");
  if (bulleFixe && bulleNom === nom) fermerBulle(); else montrerBulle(nom, t, true);
});
/* à la souris : la bulle s'ouvre au survol (sans rester), un clic la garde ouverte */
var SOURIS = window.matchMedia ? window.matchMedia("(hover: hover)") : { matches: false };
el("t-liste").addEventListener("mouseover", function (e) {
  if (!SOURIS.matches || bulleFixe) return;
  var t = e.target.closest("[data-bulle]"); if (t && t.getAttribute("data-bulle") !== bulleNom) montrerBulle(t.getAttribute("data-bulle"), t, false);
});
el("t-liste").addEventListener("mouseleave", function () { if (!bulleFixe) fermerBulle(); });
el("t-bulle").addEventListener("click", function (e) {
  var f = e.target.closest("[data-ouvrir-fiche]"); if (!f) return;
  fermerBulle(); ouvrirFiche(f.getAttribute("data-ouvrir-fiche"));
});
document.addEventListener("click", function (e) { if (bulleNom && !e.target.closest("#t-bulle") && !e.target.closest("[data-bulle]")) fermerBulle(); });
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && bulleNom) fermerBulle(); });
window.addEventListener("resize", fermerBulle);
function surCollection() { rendreTiers(); }
function surModeMut() { rendreTiers(); }

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreTiers(); }
