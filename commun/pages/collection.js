"use strict";
/* ---------------- mes persos : la liste des persos du joueur (etat.collection, voir 2_regles.js) ---------------- */
function choixHtml(liste, val) { return liste.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
function rendreFiltreRarCol() {
  var v = el("c-rar").value;
  el("c-rar").innerHTML = '<option value="">' + T("Toutes") + "</option>" + RARETES.map(function (r) { return '<option value="' + r + '">' + esc(T(r)) + "</option>"; }).join("");
  el("c-rar").value = v;
}
function rendreChiffresCol() {
  var noms = Object.keys(etat.collection), tous = [];
  noms.forEach(function (n) { tous = tous.concat(exemplaires(n)); });
  // les doubles comptent : un perso qu'on a 3 fois en 5★ compte 3 fois
  function nbSi(f) { return tous.filter(f).length; }
  el("col-chiffres").innerHTML = [
    [T("Persos"), noms.length + " / " + PERSOS.length + (tous.length > noms.length ? " · " + PL(tous.length, N("{n} exemplaire"), N("{n} exemplaires")) : "")],
    [T("5★ ou plus"), nbSi(function (x) { return x.e >= 5; })],
    [T("Avec une mutation"), nbSi(function (x) { return x.m !== "none"; })],
    [T("Avec un trait"), nbSi(function (x) { return x.t !== "none"; })]
  ].map(function (s) { return '<div class="stat"><span>' + esc(s[0]) + "</span><b>" + esc(s[1]) + "</b></div>"; }).join("");
  el("col-vider").disabled = !noms.length;
}
function ligneCol(p) {
  var c = etat.collection[p.n];
  var tete = '<div class="col-tete"><label class="col-case"><input type="checkbox" data-c="a"' + (c ? " checked" : "") + ">" + imagePerso(p, "ico grand") + "<b>" + esc(p.n) + "</b></label>" + rarChip(p.ra) +
    '<button type="button" class="btn lien" data-fiche="' + esc(p.n) + '">' + T("Fiche") + "</button></div>";
  if (!c) return '<div class="col-perso" data-nom="' + esc(p.n) + '">' + tete + "</div>";
  // un bloc par exemplaire : le premier, puis les autres (avec un bouton pour l'enlever)
  var ex = exemplaires(p.n);
  return '<div class="col-perso a" data-nom="' + esc(p.n) + '">' + tete + ex.map(function (x, k) {
    return '<div class="col-champs' + (k ? " col-ex" : "") + '" data-k="' + k + '">' +
      (ex.length > 1 ? '<div class="col-ex-tete"><span>' + esc(T("Exemplaire {n}", { n: k + 1 })) + "</span>" +
        (k ? '<button type="button" class="btn petit" data-ex-suppr="' + k + '" aria-label="' + esc(T("Enlever l'exemplaire {n}", { n: k + 1 })) + '">✕</button>' : "") + "</div>" : "") +
      '<label class="champ">' + T("Étoiles") + '<select data-c="e">' + choixHtml(ETOILES.map(function (m, i) { return [i, i + "★"]; }), x.e) + "</select></label>" +
      '<label class="champ">' + T("Mutation") + '<select data-c="m">' + choixHtml(MUTATIONS.map(function (m) { return [m.id, T(m.nom)]; }), x.m) + "</select></label>" +
      '<label class="champ">' + T("Trait") + '<select data-c="t">' + choixHtml(TRAITS.map(function (t) { return [t.id, T(t.nom)]; }), x.t) + "</select></label>" +
      "</div>";
  }).join("") +
    (ex.length < MAX_EXEMPLAIRES ? '<button type="button" class="btn petit col-ex-plus" data-ex-plus="1">' + T("+ Un autre exemplaire") + "</button>" : "") +
    "</div>";
}
function rendreCollection() {
  rendreChiffresCol();
  var q = norm(el("c-texte").value.trim()), ra = el("c-rar").value, voir = el("c-voir").value, tri = el("c-tri").value;
  var l = PERSOS.filter(function (p) {
    if (q && norm(p.n + " " + p.v + " " + p.tg + " " + (p.al || "")).indexOf(q) < 0) return false;
    if (ra && p.ra !== ra) return false;
    if (voir === "oui" && !jeLAi(p.n)) return false;
    if (voir === "non" && jeLAi(p.n)) return false;
    return true;
  });
  var rang = {}; ORDRE_RARETES.forEach(function (r, i) { rang[r] = i; });
  l.sort(function (a, b) {
    if (tri === "max") return dpsMax(b) - dpsMax(a) || a.n.localeCompare(b.n);
    if (tri === "rar") return ((rang[a.ra] == null ? 99 : rang[a.ra]) - (rang[b.ra] == null ? 99 : rang[b.ra])) || a.n.localeCompare(b.n);
    return a.n.localeCompare(b.n);
  });
  el("compte-col").textContent = PL(l.length, N("{n} perso affiché"), N("{n} persos affichés"));
  el("col-liste").innerHTML = l.map(ligneCol).join("") || '<div class="vide">' + T("Aucun perso ne correspond. Enlève un filtre.") + "</div>";
}
/* une seule ligne refaite quand on coche ou décoche (le focus reste sur la case) */
function refaireLigne(nom) {
  var vieux = el("col-liste").querySelector('[data-nom="' + (window.CSS && CSS.escape ? CSS.escape(nom) : nom) + '"]');
  if (!vieux) return;
  var d = document.createElement("div"); d.innerHTML = ligneCol(PAR_NOM[nom]);
  var neuf = d.firstChild; vieux.replaceWith(neuf);
  var cas = neuf.querySelector('[data-c="a"]'); if (cas) cas.focus();
}
el("col-liste").addEventListener("change", function (e) {
  var ligne = e.target.closest("[data-nom]"), champ = e.target.getAttribute("data-c"); if (!ligne || !champ) return;
  var nom = ligne.getAttribute("data-nom");
  if (champ === "a") {
    if (e.target.checked) etat.collection[nom] = etat.collection[nom] || { e: 0, m: "none", t: "none" };
    else delete etat.collection[nom];
    ecrire(); rendreChiffresCol(); refaireLigne(nom); planifierAmeliorer();
    return;
  }
  var bloc = e.target.closest("[data-k]"), c = exemplaires(nom)[bloc ? +bloc.getAttribute("data-k") : 0]; if (!c) return;
  if (champ === "e") c.e = +e.target.value;
  else if (champ === "m") c.m = MUT[e.target.value] ? e.target.value : "none";
  else if (champ === "t") c.t = TR[e.target.value] ? e.target.value : "none";
  ecrire(); rendreChiffresCol(); planifierAmeliorer();
});
el("col-liste").addEventListener("click", function (e) {
  var f = e.target.closest("[data-fiche]"); if (f) { ouvrirFiche(f.getAttribute("data-fiche")); return; }
  var ligne = e.target.closest("[data-nom]"); if (!ligne) return;
  var nom = ligne.getAttribute("data-nom"), c = etat.collection[nom]; if (!c) return;
  var plus = e.target.closest("[data-ex-plus]"), moins = e.target.closest("[data-ex-suppr]");
  if (plus) { c.x = c.x || []; if (c.x.length < MAX_EXEMPLAIRES - 1) c.x.push({ e: c.e, m: c.m, t: c.t }); } // le nouvel exemplaire part comme le premier
  else if (moins) { var k = +moins.getAttribute("data-ex-suppr"); if (c.x && k >= 1) { c.x.splice(k - 1, 1); if (!c.x.length) delete c.x; } }
  else return;
  ecrire(); rendreChiffresCol(); refaireLigne(nom); planifierAmeliorer();
});
/* importer un lien du site (liste, team ou build), par exemple copié sur un autre appareil */
el("col-import").addEventListener("submit", function (e) {
  e.preventDefault();
  var ok = importerLien(el("col-import-lien").value);
  el("col-import-erreur").hidden = ok;
  if (ok) el("col-import-lien").value = "";
});
["c-texte", "c-rar", "c-voir", "c-tri"].forEach(function (id) { el(id).addEventListener("input", rendreCollection); });
el("col-lien").addEventListener("click", function () {
  if (!nbMesPersos()) { window.alert(T("Coche d'abord les persos que tu as.")); return; }
  copierLien(lienCollection(), this);
});
el("col-vider").addEventListener("click", function () {
  if (!window.confirm(T("Enlever tous les persos de ta liste ?"))) return;
  etat.collection = {}; ecrire(); rendreCollection(); planifierAmeliorer();
});

/* ---------------- quoi améliorer en premier ? ----------------
   La team : celle du créateur de team (même mode) si elle a au moins un de tes persos, sinon la team conseillée avec tes persos.
   Les persos que tu as y prennent tes étoiles, ta mutation et ton trait. Chaque amélioration est essayée seule. */
var modeAm = etat.modeTeam, toutVoirAm = false, minuteurAm = 0, NB_AM = 8;
function teamPourAmeliorer(mode) {
  var n = placesMode(mode);
  var t = teamStockee(mode).slice(0, n).map(function (b) {
    if (!b || !jeLAi(b.perso)) return b;
    // tu as ce perso plusieurs fois : on prend ton meilleur exemplaire (un seul peut être posé)
    var c = exemplaires(b.perso)[meilleurExemplaire(b.perso)], x = JSON.parse(JSON.stringify(b));
    x.etoiles = c.e; x.mut = c.m; x.trait = c.t;
    return normaliser(x);
  });
  if (t.some(function (b) { return b && jeLAi(b.perso); })) return { team: t, source: "createur" };
  var avant = etat.mesPersos; etat.mesPersos = true;
  var l = teamConseillee(mode, n);
  etat.mesPersos = avant;
  var team = [];
  for (var i = 0; i < n; i++) team.push(l[i] ? l.builds[i] : null);
  return { team: team, source: "conseil" };
}
function jaugeDe(team, res) { var s = sourcesControle(team, res); return s.some(function (x) { return !x.rio; }) ? simControle(s, etat.dureeEnnemi).bloque : 0; }
function ameliorations(team, mode) {
  var r0 = calcTeam(team), d0 = r0.total, tour = mode === "tour", j0 = tour ? jaugeDe(team, r0) : 0;
  var out = [];
  function essai(i, modif, quoi) {
    var t2 = team.slice(), b = JSON.parse(JSON.stringify(team[i]));
    modif(b); t2[i] = normaliser(b);
    var r = calcTeam(t2);
    return { perso: team[i].perso, quoi: quoi, dps: d0 > 0 ? r.total / d0 - 1 : 0, jauge: tour ? jaugeDe(t2, r) - j0 : 0 };
  }
  team.forEach(function (b, i) {
    if (!b || !jeLAi(b.perso)) return;
    if (b.etoiles < ETOILES_MAX) {
      out.push(essai(i, function (x) { x.etoiles = b.etoiles + 1; }, { type: "etoiles", de: b.etoiles, a: b.etoiles + 1 }));
      // jusqu'à 5★, puis jusqu'à 10★ avec le Limit Break
      var but = b.etoiles + 1 < ETOILES_NORMALES ? ETOILES_NORMALES : ETOILES_MAX;
      if (b.etoiles + 1 < but) out.push(essai(i, function (x) { x.etoiles = but; }, { type: "etoiles", de: b.etoiles, a: but }));
    }
    // trait et mutation : le meilleur pour les dégâts ; en Tour, aussi celui qui monte le plus le contrôle
    [["trait", TRAITS.filter(function (t) { return t.id !== "none"; }).map(function (t) { return t.id; })],
     ["mut", MUTATIONS.filter(function (m) { return m.id !== "none" && !m.special; }).map(function (m) { return m.id; })]].forEach(function (g) {
      var essais = g[1].filter(function (id) { return id !== b[g[0]]; }).map(function (id) { return essai(i, function (x) { x[g[0]] = id; }, { type: g[0], de: b[g[0]], a: id }); });
      var md = essais.slice().sort(function (a, c) { return c.dps - a.dps; })[0];
      if (md && md.dps > 0.0005) out.push(md);
      if (tour) { var mc = essais.slice().sort(function (a, c) { return c.jauge - a.jauge || c.dps - a.dps; })[0]; if (mc && mc.jauge >= 0.5 && mc !== md) out.push(mc); }
    });
  });
  // améliorations du compte (menu Upgrades) : comptent pour tous les persos
  [["nivDmg", 10], ["nivCc", 5]].forEach(function (u) {
    var de = etat[u[0]]; if (de >= u[1]) return;
    etat[u[0]] = u[1]; var r = calcTeam(team); etat[u[0]] = de;
    out.push({ perso: "", quoi: { type: u[0], de: de, a: u[1] }, dps: d0 > 0 ? r.total / d0 - 1 : 0, jauge: 0 });
  });
  out = out.filter(function (x) { return x.dps > 0.0005 || x.jauge >= 0.5; });
  out.sort(function (a, b) { return (tour ? (b.jauge >= 0.5 ? b.jauge : 0) - (a.jauge >= 0.5 ? a.jauge : 0) : 0) || b.dps - a.dps; });
  return { liste: out, d0: d0, j0: j0 };
}
function signePlus(x) { var v = Math.round(x * 1000) / 10; return (v >= 0 ? "+" : "−") + dec(Math.abs(v)) + signePct(); }
function texteAmelioration(q) {
  if (q.type === "etoiles") return q.de + "★ → " + q.a + "★";
  if (q.type === "trait") return T("Trait {a} → {b}", { a: T(TR[q.de].nom), b: TR[q.a].nom });
  if (q.type === "mut") return T("Mutation {a} → {b}", { a: T(MUT[q.de].nom), b: T(MUT[q.a].nom) });
  if (q.type === "nivDmg") return T("Unit Damage : niveau {a} → {b}", { a: q.de, b: q.a });
  return T("Unit Crit Chance : niveau {a} → {b}", { a: q.de, b: q.a });
}
function commentAmeliorer(q) {
  if (q.type === "trait") return '<a href="traits.html#shards=' + q.a + "&actuel=" + q.de + '">' + esc(T("Combien de Trait Shards ?")) + "</a>";
  if (q.type === "mut") return esc(T("Où l'avoir : {ou}", { ou: T(MUT[q.a].ou) }));
  if (q.type === "nivDmg" || q.type === "nivCc") return esc(T("Amélioration du compte : elle compte pour tous tes persos.")) + ' <a href="tree.html">' + esc(T("Ouvrir l'onglet Arbre")) + "</a>";
  return "";
}
function rendreAmeliorer() {
  clearTimeout(minuteurAm);
  var liste = el("am-liste"), info = el("am-team"), plus = el("am-plus");
  if (!nbMesPersos()) {
    info.textContent = T("Coche d'abord les persos que tu as (plus bas), avec leurs étoiles, leur mutation et leur trait.");
    liste.innerHTML = ""; plus.hidden = true; return;
  }
  var tp = teamPourAmeliorer(modeAm), tour = modeAm === "tour";
  var res = ameliorations(tp.team, modeAm);
  var noms = tp.team.filter(Boolean).map(function (b) { return b.perso; });
  var mode = T(MODE[modeAm].nom);
  var h = tp.source === "createur" ? esc(T("Team utilisée : ta team {mode} du créateur de team, avec tes étoiles, ta mutation et ton trait.", { mode: mode }))
    : esc(T("Ta team {mode} du créateur de team n'a aucun de tes persos : le site prend la team conseillée avec tes persos.", { mode: mode }));
  h += " " + esc(T("Dégâts de la team : {v}.", { v: fmt(res.d0) }));
  if (tour) h += " " + esc(T("Jauge de contrôle : {v}.", { v: pct(res.j0) }));
  h += '<br><span class="am-noms">' + esc(noms.join(", ")) + '</span> · <a href="team.html">' + esc(T("Ouvrir le créateur de team")) + "</a>";
  info.innerHTML = h;
  if (!res.liste.length) { liste.innerHTML = '<li class="vide">' + esc(T("Rien à améliorer : les persos de cette team sont déjà au mieux.")) + "</li>"; plus.hidden = true; return; }
  var vus = toutVoirAm ? res.liste : res.liste.slice(0, NB_AM);
  liste.innerHTML = vus.map(function (x) {
    var chips = '<span class="chip ' + (x.dps > 0.0005 ? "bon" : x.dps < -0.0005 ? "mal" : "") + '">' + esc(T("Dégâts de la team : {v}", { v: signePlus(x.dps) })) + "</span>";
    if (tour && Math.abs(x.jauge) >= 0.5) chips += '<span class="chip cc">' + esc(T("Jauge de contrôle : {a} → {b}", { a: pct(res.j0), b: pct(res.j0 + x.jauge) })) + "</span>";
    var c = commentAmeliorer(x.quoi);
    return '<li class="am-item"><div class="am-ligne">' + (x.perso ? imageNom(x.perso, "ico") + '<button type="button" class="btn lien" data-fiche="' + esc(x.perso) + '">' + esc(x.perso) + "</button>" : "<b>" + esc(T("Ton compte")) + "</b>") +
      '<span class="am-quoi">' + esc(texteAmelioration(x.quoi)) + '</span></div><div class="chips">' + chips + "</div>" + (c ? '<p class="aide">' + c + "</p>" : "") + "</li>";
  }).join("");
  plus.hidden = res.liste.length <= NB_AM;
  plus.textContent = toutVoirAm ? T("Voir moins") : T("Tout voir ({n})", { n: res.liste.length });
}
function planifierAmeliorer() { clearTimeout(minuteurAm); minuteurAm = setTimeout(rendreAmeliorer, 250); }
function rendreModesAm() { el("am-mode").innerHTML = MODES.map(function (m) { return '<option value="' + m.id + '"' + (m.id === modeAm ? " selected" : "") + ">" + esc(T(m.nom)) + "</option>"; }).join(""); }
el("am-mode").addEventListener("change", function () { modeAm = MODE[this.value] ? this.value : "raid"; toutVoirAm = false; rendreAmeliorer(); });
el("am-plus").addEventListener("click", function () { toutVoirAm = !toutVoirAm; rendreAmeliorer(); });
el("am-liste").addEventListener("click", function (e) { var f = e.target.closest("[data-fiche]"); if (f) ouvrirFiche(f.getAttribute("data-fiche")); });

/* la fiche d'un perso a un bouton « Je l'ai » : on refait la liste quand il change */
function surCollection() { rendreCollection(); planifierAmeliorer(); }

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreFiltreRarCol(); rendreCollection(); rendreModesAm(); planifierAmeliorer(); }
