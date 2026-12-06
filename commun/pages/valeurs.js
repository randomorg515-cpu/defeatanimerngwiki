"use strict";
/* ---------------- value list : la feuille Google Sheets de la communauté (DAR Value List), affichée en direct ----------------
   La page de Google (htmlview) donne toujours la dernière version : quand ses auteurs changent la feuille, le site la montre
   tout de suite, sans rien reconstruire. Les noms des persos sont dans les images de la feuille : on l'affiche telle quelle. */
var VALEURS_FEUILLE = "1a5-TPXoDALTXmfIwc4sHwrBtCgbrYfx_N75Htc0Vgl4";
var VALEURS_ONGLETS = [
  ["1443982821", "Cosmic"], ["1321257510", "Limited"], ["2051272926", "Exclusive"], ["1466908413", N("Évolutions")],
  ["988105984", "FAQ"], ["429738708", N("Infos")], ["1507196821", N("Historique")]
];
var valeursOnglet = VALEURS_ONGLETS[0][0];

function valeursAdresse(gid, page) {
  return "https://docs.google.com/spreadsheets/d/" + VALEURS_FEUILLE + "/" + (page ? "edit#gid=" + gid : "htmlview?gid=" + gid + "&widget=true&headers=false");
}

function rendreValeurs() {
  el("valeurs-onglets").innerHTML = VALEURS_ONGLETS.map(function (o) {
    return '<button type="button" class="choix" data-gid="' + o[0] + '" aria-pressed="' + (o[0] === valeursOnglet) + '"><b>' + esc(T(o[1])) + "</b></button>";
  }).join("");
  var f = el("valeurs-feuille"), adresse = valeursAdresse(valeursOnglet);
  if (f.getAttribute("src") !== adresse) f.setAttribute("src", adresse);
  el("valeurs-lien").setAttribute("href", valeursAdresse(valeursOnglet, true));
}

el("valeurs-onglets").addEventListener("click", function (e) {
  var b = e.target.closest("[data-gid]"); if (!b) return;
  valeursOnglet = b.getAttribute("data-gid");
  rendreValeurs();
});

/* ---------------- comparateur de trade ----------------
   Les cartes de la value list (nom, case « Genius » de la carte, 8 valeurs) viennent de JEU.valeurs (valeurs_liste.py,
   copie du jour). À l'ouverture, la page relit la feuille en direct (export CSV) et prend les valeurs à ces cases ;
   une carte qui a bougé garde la copie du jour. Valeurs en caisses (crate value) ; « 2-3 » = entre 2 et 3,
   « 200+ » = au moins 200, « ATOMIZE » = 0 ; « Too New », « N/A »… = pas de prix (pas compté). */
var TRADE_CASES = 9, TRADE_CLE = "dar-trade-v1";
var VAL = JEU.valeurs || { onglets: [], mutations: [] };
var CARTES = [];
VAL.onglets.forEach(function (o) { o.cartes.forEach(function (c) { CARTES.push({ n: c.n, onglet: o.nom, gid: o.gid, l: c.l, c: c.c, v: c.v.slice(), note: c.note, direct: false }); }); });
// une case : { n: perso, m: n° de la mutation } ou { objet: "Crate", q: quantité } (1 Crate = 1 caisse de valeur)
var trade = { moi: [], lui: [] }, tradeCote = "moi", tradeCase = 0, tradeOuvert = null;
try { var t0 = JSON.parse(localStorage.getItem(TRADE_CLE) || "null"); if (t0 && t0.moi && t0.lui) trade = t0; } catch (e) { /* stockage bloqué */ }
function tradeSauver() { try { localStorage.setItem(TRADE_CLE, JSON.stringify(trade)); } catch (e) { /* stockage bloqué */ } }
function dateLu() { try { return new Date(VAL.lu + "T12:00:00").toLocaleDateString(LOCALES[LANGUE]); } catch (e) { return VAL.lu || "?"; } }
function carteDe(n) { for (var i = 0; i < CARTES.length; i++) if (CARTES[i].n === n) return CARTES[i]; return null; }
// les mutations d'une carte qui ont une valeur (les ATOMIZE valent 0 : pas proposées)
function mutsDe(c) {
  var l = [];
  c.v.forEach(function (v, k) { var t = String(v || "").trim(); if (t && !/^ATOMIZE/i.test(t)) l.push(k); });
  return l;
}
// « 2–25 » : de la plus petite à la plus grande valeur chiffrée de la carte
function fourchette(c) {
  var mn = Infinity, mx = -Infinity;
  mutsDe(c).forEach(function (k) { var v = valeurNum(c.v[k]); if (v) { mn = Math.min(mn, v.min); mx = Math.max(mx, v.max); } });
  return mn === Infinity ? "" : mn === mx ? texteNb(mn) : texteNb(mn) + "–" + texteNb(mx);
}
function nomMut(k) { var m = VAL.mutations[k] || ""; return m === "No Mut" ? T("Sans mutation") : m; }

// « 2-3 » -> {min 2, max 3} ; « 200+ » -> au moins 200 ; « ATOMIZE » -> 0 ; le reste -> null (pas de prix)
function valeurNum(t) {
  t = String(t || "").trim();
  if (/^ATOMIZE/i.test(t)) return { min: 0, max: 0, atom: true };
  var m = t.replace(/,/g, ".").match(/^(\d+(?:\.\d+)?)\s*(?:-\s*(\d+(?:\.\d+)?))?\s*(\+)?/);
  if (!m) return null;
  var a = +m[1], b = m[2] != null ? +m[2] : a;
  return { min: Math.min(a, b), max: Math.max(a, b), plus: !!m[3] };
}
function texteNb(x) { return dec(Math.round(x * 100) / 100); }
function texteVal(v) { return v ? (v.atom ? "0 (ATOMIZE)" : v.min === v.max ? texteNb(v.min) + (v.plus ? "+" : "") : texteNb(v.min) + "–" + texteNb(v.max)) : "?"; }

function totalCote(cote) {
  var t = { min: 0, max: 0, inconnus: 0, plus: false };
  trade[cote].forEach(function (x) {
    if (!x) return;
    if (x.objet === "Crate") { t.min += x.q || 0; t.max += x.q || 0; return; }
    var c = carteDe(x.n), v = c ? valeurNum(c.v[x.m]) : null;
    if (!v) { t.inconnus++; return; }
    t.min += v.min; t.max += v.max; t.plus = t.plus || !!v.plus;
  });
  return t;
}

function rendreCases(cote) {
  var h = "";
  for (var i = 0; i < TRADE_CASES; i++) {
    var x = trade[cote][i], c = x && carteDe(x.n);
    if (x && x.objet === "Crate") {
      h += '<div class="trade-case pleine"><button type="button" class="trade-enlever" data-cote="' + cote + '" data-i="' + i + '" aria-label="' + esc(T("Enlever")) + '">×</button>' +
        "<b>Crate</b><small>×" + nb(x.q) + "</small><b>" + texteNb(x.q) + "</b></div>";
    } else if (c) {
      h += '<div class="trade-case pleine"><button type="button" class="trade-enlever" data-cote="' + cote + '" data-i="' + i + '" aria-label="' + esc(T("Enlever")) + '">×</button>' +
        imageNom(c.n, "vignette petite") + '<button type="button" class="btn lien" data-fiche="' + esc(c.n) + '">' + esc(c.n) + "</button>" +
        "<small>" + esc(nomMut(x.m)) + "</small><b>" + esc(c.v[x.m] || "?") + "</b>" + (c.direct ? "" : '<small class="aide">' + T("copie") + "</small>") + "</div>";
    } else {
      h += '<button type="button" class="trade-case vide" data-cote="' + cote + '" data-i="' + i + '" aria-label="' + esc(T("Ajouter un perso")) + '">+</button>';
    }
  }
  el("trade-" + cote).innerHTML = h;
}

function rendreTrade() {
  rendreCases("moi"); rendreCases("lui");
  var a = totalCote("moi"), b = totalCote("lui");
  function totalTxt(t) {
    var s = (t.min === t.max ? texteNb(t.min) : texteNb(t.min) + "–" + texteNb(t.max)) + (t.plus ? "+" : "");
    return T("Total : {v} caisses", { v: s }) + (t.inconnus ? " · " + PL(t.inconnus, N("{n} sans prix"), N("{n} sans prix")) : "");
  }
  el("trade-total-moi").textContent = totalTxt(a);
  el("trade-total-lui").textContent = totalTxt(b);
  var ma = (a.min + a.max) / 2, mb = (b.min + b.max) / 2, d = mb - ma, h, cls;
  if (!ma && !mb) { h = T("Ajoute des persos ou des Crates des deux côtés pour comparer."); cls = ""; }
  else if (Math.abs(d) <= 0.1 * Math.max(ma, mb)) { h = T("Trade équilibré : à peu près la même valeur des deux côtés."); cls = "egal"; }
  else if (d > 0) { h = T("Tu gagnes environ {v} caisses : tu reçois plus que tu ne donnes.", { v: texteNb(d) }); cls = "gagne"; }
  else { h = T("Tu perds environ {v} caisses : tu donnes plus que tu ne reçois.", { v: texteNb(-d) }); cls = "perd"; }
  if (a.inconnus || b.inconnus) h += " " + T("Les persos sans prix (Too New, N/A…) ne sont pas comptés.");
  var v = el("trade-verdict"); v.textContent = h; v.className = "trade-verdict " + cls;
}

function rendreChoix() {
  el("trade-choix-titre").textContent = (tradeCote === "moi" ? T("Tu donnes") : T("Tu reçois")) + " · " + T("case {n}", { n: tradeCase + 1 });
  var q = norm(el("trade-cherche").value.trim()), groupe = "", h = "";
  // les objets : Crate (1 caisse de valeur chacune), avec une quantité
  if (!q || norm("Crate").indexOf(q) >= 0) {
    h += "<h5>" + T("Objets") + "</h5>" +
      '<button type="button" class="trade-perso" data-ouvrir="#crate" aria-expanded="' + (tradeOuvert === "#crate") + '"><span>Crate</span><b>1</b></button>';
    if (tradeOuvert === "#crate") {
      h += '<div class="trade-muts-perso"><label class="champ">' + T("Quantité") + ' <input type="number" min="1" step="1" inputmode="numeric" value="1" id="trade-qte"></label>' +
        '<button type="button" class="btn" data-crate="1">' + T("Ajouter") + "</button></div>";
    }
  }
  // les persos : un clic ouvre leurs mutations (seulement celles qui ont une valeur, pas les ATOMIZE)
  CARTES.forEach(function (c) {
    var muts = mutsDe(c);
    if (!muts.length || (q && norm(c.n).indexOf(q) < 0)) return;
    if (c.onglet !== groupe) { groupe = c.onglet; h += "<h5>" + esc(T(groupe)) + "</h5>"; }
    h += '<button type="button" class="trade-perso" data-ouvrir="' + esc(c.n) + '" aria-expanded="' + (tradeOuvert === c.n) + '"><span class="avec-ico">' + imageNom(c.n, "ico") + "<span>" + esc(c.n) + "</span></span><b>" + esc(fourchette(c)) + "</b></button>";
    if (tradeOuvert === c.n) {
      h += '<div class="trade-muts-perso">' + muts.map(function (k) {
        var v = valeurNum(c.v[k]);
        return '<button type="button" class="choix" data-n="' + esc(c.n) + '" data-mut="' + k + '"><b>' + esc(nomMut(k)) + "</b><small>" + esc(c.v[k]) + (v ? "" : " · " + T("pas de prix")) + "</small></button>";
      }).join("") + "</div>";
    }
  });
  el("trade-liste").innerHTML = h || '<p class="aide">' + T("Aucun perso trouvé.") + "</p>";
}

function ouvrirChoix(cote, i) {
  tradeCote = cote; tradeCase = i; tradeOuvert = null;
  el("trade-choix").hidden = false; el("trade-cherche").value = "";
  rendreChoix(); el("trade-choix").scrollIntoView({ block: "nearest" }); el("trade-cherche").focus();
}

// lecture en direct de la feuille (export CSV, autorisé par Google pour les sites qui le demandent)
function lireCsv(t) {
  var lignes = [], ligne = [], champ = "", g = false;
  for (var i = 0; i < t.length; i++) {
    var c = t[i];
    if (g) { if (c === '"') { if (t[i + 1] === '"') { champ += '"'; i++; } else g = false; } else champ += c; }
    else if (c === '"') g = true;
    else if (c === ",") { ligne.push(champ); champ = ""; }
    else if (c === "\n") { ligne.push(champ); lignes.push(ligne); ligne = []; champ = ""; }
    else if (c !== "\r") champ += c;
  }
  if (champ || ligne.length) { ligne.push(champ); lignes.push(ligne); }
  return lignes;
}
function lireOngletDirect(o) {
  var ctrl = window.AbortController ? new AbortController() : null;
  var minuteur = setTimeout(function () { if (ctrl) ctrl.abort(); }, 10000);
  return fetch("https://docs.google.com/spreadsheets/d/" + VAL.feuille + "/export?format=csv&gid=" + o.gid, ctrl ? { signal: ctrl.signal } : {})
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(function (t) {
      clearTimeout(minuteur);
      var g = lireCsv(t), bougees = 0, total = 0;
      function cell(l, c) { return ((g[l] || [])[c] || "").trim(); }
      for (var l = 0; l < g.length; l++) for (var c = 0; c < g[l].length; c++) if (cell(l, c) === "Genius") total++;
      CARTES.forEach(function (k) {
        if (k.gid !== o.gid) return;
        var ok = VAL.mutations.every(function (m, i) { return cell(k.l + i, k.c) === m; });
        if (ok) { k.v = VAL.mutations.map(function (m, i) { return cell(k.l + i, k.c + 1).replace(/\s+/g, " "); }); k.direct = true; }
        else bougees++;
      });
      return { ok: true, bougees: bougees, nouvelles: Math.max(0, total - o.cartes.length) };
    })
    .catch(function () { clearTimeout(minuteur); return { ok: false, bougees: 0, nouvelles: 0 }; });
}
function lireValeursDirect() {
  if (!window.fetch || !VAL.feuille) { el("trade-etat").textContent = T("Valeurs du {d} (copie du site).", { d: dateLu() }); rendreTrade(); return; }
  Promise.all(VAL.onglets.map(lireOngletDirect)).then(function (rs) {
    var ok = rs.filter(function (r) { return r.ok; }).length, bougees = 0, nouvelles = 0;
    rs.forEach(function (r) { bougees += r.bougees; nouvelles += r.nouvelles; });
    var h = ok === rs.length ? T("Valeurs en direct de la DAR Value List (lues à {h}).", { h: new Date().toLocaleTimeString(LOCALES[LANGUE], { hour: "2-digit", minute: "2-digit" }) })
      : ok ? T("Une partie de la value list n'a pas pu être lue : ces persos gardent les valeurs du {d}.", { d: dateLu() })
      : T("La value list n'a pas pu être lue (pas d'internet ?) : valeurs du {d}.", { d: dateLu() });
    if (bougees) h += " " + PL(bougees, N("{n} carte a bougé dans la feuille : elle garde sa valeur du {d}."), N("{n} cartes ont bougé dans la feuille : elles gardent leur valeur du {d}.")).replace("{d}", dateLu());
    if (nouvelles) h += " " + PL(nouvelles, N("La feuille a {n} nouvelle carte, pas encore dans le comparateur."), N("La feuille a {n} nouvelles cartes, pas encore dans le comparateur."));
    el("trade-etat").textContent = h;
    rendreTrade();
    if (!el("trade-choix").hidden) rendreChoix();
  });
}

["moi", "lui"].forEach(function (cote) {
  el("trade-" + cote).addEventListener("click", function (e) {
    var f = e.target.closest("[data-fiche]"); if (f) { ouvrirFiche(f.getAttribute("data-fiche")); return; }
    var x = e.target.closest(".trade-enlever");
    if (x) { trade[cote][+x.getAttribute("data-i")] = null; tradeSauver(); rendreTrade(); return; }
    var v = e.target.closest(".trade-case.vide"); if (v) ouvrirChoix(cote, +v.getAttribute("data-i"));
  });
});
el("trade-cherche").addEventListener("input", rendreChoix);
function poser(x) { trade[tradeCote][tradeCase] = x; tradeSauver(); el("trade-choix").hidden = true; rendreTrade(); }
el("trade-liste").addEventListener("click", function (e) {
  var o = e.target.closest("[data-ouvrir]");
  if (o) { var n = o.getAttribute("data-ouvrir"); tradeOuvert = tradeOuvert === n ? null : n; rendreChoix(); if (tradeOuvert === "#crate") el("trade-qte").focus(); return; }
  var m = e.target.closest("[data-mut]");
  if (m) { poser({ n: m.getAttribute("data-n"), m: +m.getAttribute("data-mut") }); return; }
  if (e.target.closest("[data-crate]")) poser({ objet: "Crate", q: Math.max(1, Math.round(parseFloat(String(el("trade-qte").value).replace(",", ".")) || 1)) });
});
el("trade-liste").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "trade-qte") { e.preventDefault(); el("trade-liste").querySelector("[data-crate]").click(); } });
el("trade-fermer").addEventListener("click", function () { el("trade-choix").hidden = true; });
el("trade-vider").addEventListener("click", function () { trade = { moi: [], lui: [] }; tradeSauver(); rendreTrade(); });

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreValeurs(); rendreTrade(); lireValeursDirect(); }
