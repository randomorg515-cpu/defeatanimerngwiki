"use strict";
function rendreTableTraits() {
  var faux = persoTest(), d0 = calc(faux, buildVide("")).dps;
  el("table-traits").innerHTML = TRAITS.slice(1).map(function (t) {
    var b = buildVide(""); b.trait = t.id;
    var gain = calc(faux, b).dps / d0;
    return "<tr><td><b>" + esc(t.nom) + "</b></td><td>" + rarChip(t.rar) + '</td><td class="num">' + pctChance(t.chance) + '</td><td class="num">' + (t.pitie ? t.pitie.toLocaleString(LOCALES[LANGUE]) : "—") + "</td><td>" + esc(effetsTrait(t) || "—") + (t.autre ? '<br><span class="aide">' + esc(T(t.autre)) + "</span>" : "") + '</td><td class="num">' + fois(gain) + "</td></tr>";
  }).join("");
}

/* ---------------- combien de Trait Shards ? ----------------
   Un tirage = 1 Trait Shard. Chances du tableau (fixes). Le tirage ne redonne jamais le trait que le perso a :
   les autres chances montent d'autant (chance ÷ (1 − chance du trait actuel)). Le trait actuel change à chaque tirage,
   donc on suit, tirage après tirage, la chance d'avoir chaque trait. Pitié : au bout de N tirages, le trait est donné. */
var shCibles = ["instinct"];
function calculShards(cibles, actuel, deja) {
  var tr = TRAITS.slice(1), n = tr.length;
  var tot = tr.reduce(function (s, t) { return s + t.chance; }, 0);
  var P = tr.map(function (t) { return t.chance / tot; });
  var voulu = tr.map(function (t) { return cibles.indexOf(t.id) >= 0; });
  var pitie = Infinity, nomPitie = "";
  tr.forEach(function (t, i) { if (voulu[i] && t.pitie > 0) { var r = Math.max(1, t.pitie - deja); if (r < pitie) { pitie = r; nomPitie = t.nom; } } });
  var dist = new Float64Array(n + 1); // trait actuel du perso (n = aucun)
  var ia = -1; tr.forEach(function (t, i) { if (t.id === actuel) ia = i; });
  dist[ia >= 0 ? ia : n] = 1;
  var survie = 1, moyenne = 0, F = [0], premier = 0, k = 0;
  var limite = isFinite(pitie) ? pitie : 5000000;
  while (k < limite && survie > 1e-10) {
    moyenne += survie;
    var nd = new Float64Array(n + 1), touche = 0, reste = 0;
    for (var c = 0; c <= n; c++) {
      var m = dist[c]; if (!m) continue;
      var div = c < n ? 1 - P[c] : 1;
      for (var j = 0; j < n; j++) { if (j === c) continue; var q = m * P[j] / div; if (voulu[j]) touche += q; else { nd[j] += q; reste += q; } }
    }
    if (k === 0) premier = touche;
    dist = nd; survie = reste; k++;
    if (k >= pitie) survie = 0;
    F.push(1 - survie);
  }
  return { F: F, moyenne: moyenne, parTirage: premier, pitie: pitie, nomPitie: nomPitie };
}
function tiragesPour(F, q) { for (var k = 1; k < F.length; k++) if (F[k] >= q - 1e-12) return k; return F.length - 1; }
/* pourcentage lisible, même tout petit : 0,01 % ; 3,3 % ; 99,9 % */
function pctFin(v) {
  if (v >= 99.95 && v < 100) return dec("99.9") + signePct();
  if (v >= 1 || v === 0) return dec(Math.round(v * 10) / 10) + signePct();
  return dec(Number(v.toPrecision(2))) + signePct();
}
function rendreCiblesShards() {
  el("sh-cibles").innerHTML = TRAITS.slice(1).map(function (t) {
    var on = shCibles.indexOf(t.id) >= 0;
    return '<label class="case-chip' + (on ? " on" : "") + '"><input type="checkbox" data-sh="' + t.id + '"' + (on ? " checked" : "") + "><b>" + esc(t.nom) + "</b><small>" + pctChance(t.chance) + "</small></label>";
  }).join("");
  var a = el("sh-actuel").value || "none";
  el("sh-actuel").innerHTML = TRAITS.map(function (t) { return '<option value="' + t.id + '">' + esc(T(t.nom)) + "</option>"; }).join("");
  el("sh-actuel").value = a;
}
function rendreShards() {
  var actuel = el("sh-actuel").value || "none";
  var deja = Math.max(0, parseInt(el("sh-pitie").value, 10) || 0);
  var mes = Math.max(0, parseInt(el("sh-n").value, 10) || 0);
  var cibles = shCibles.filter(function (id) { return id !== actuel; });
  var note = [];
  if (shCibles.indexOf(actuel) >= 0) note.push(T("Ton perso a déjà {nom} : un tirage ne peut pas le redonner.", { nom: TR[actuel].nom }));
  if (!cibles.length) {
    el("sh-res").innerHTML = "";
    if (!shCibles.length) note.push(T("Coche au moins un trait."));
    el("sh-note").textContent = note.join(" ");
    return;
  }
  var r = calculShards(cibles, actuel, deja);
  function tuile(et, v) { return '<div class="stat"><span>' + esc(et) + "</span><b>" + esc(v) + "</b></div>"; }
  var avecMes = mes >= r.F.length - 1 ? 1 : r.F[mes];
  el("sh-res").innerHTML =
    tuile(T("Chance au 1er tirage"), pctFin(r.parTirage * 100)) +
    tuile(T("Tirages en moyenne"), nb(Math.max(1, Math.round(r.moyenne)))) +
    tuile(T("Pour 50 % de chance"), nb(tiragesPour(r.F, 0.5))) +
    tuile(T("Pour 90 % de chance"), nb(tiragesPour(r.F, 0.9))) +
    tuile(T("Sûr (pitié)"), isFinite(r.pitie) ? nb(r.pitie) : "—") +
    tuile(T("Avec tes Trait Shards"), pctFin(avecMes * 100));
  if (isFinite(r.pitie)) note.push(T("Au plus tard au tirage {n}, la pitié te donne {nom}.", { n: nb(r.pitie), nom: r.nomPitie }));
  else note.push(T("Pas de pitié pour ces traits : la chance reste la même à chaque tirage."));
  el("sh-note").textContent = note.join(" ");
}
el("sh-cibles").addEventListener("change", function (e) {
  var id = e.target.getAttribute("data-sh"); if (!id) return;
  shCibles = shCibles.filter(function (x) { return x !== id; });
  if (e.target.checked) shCibles.push(id);
  e.target.closest(".case-chip").classList.toggle("on", e.target.checked);
  rendreShards();
});
["sh-actuel", "sh-pitie", "sh-n"].forEach(function (id) { el(id).addEventListener("input", rendreShards); });
/* traits.html#shards=instinct (ou instinct,psychic) &actuel=swift : depuis la recherche ou « Mes persos » */
function shardsDepuisAdresse() {
  var h = decodeURIComponent(location.hash || ""), m = h.match(/shards=([a-z,]+)/);
  if (!m) return;
  var l = m[1].split(",").filter(function (id) { return TR[id] && id !== "none"; });
  if (!l.length) return;
  shCibles = l;
  var a = h.match(/actuel=([a-z]+)/);
  rendreCiblesShards();
  el("sh-actuel").value = a && TR[a[1]] ? a[1] : "none";
  rendreShards();
  el("calcul-shards").scrollIntoView({ block: "start" });
}
window.addEventListener("hashchange", shardsDepuisAdresse);

/* rendu de la page (appelé par commun/js/9_demarrage.js) */
function rendreCettePage() { rendreTableTraits(); rendreCiblesShards(); rendreShards(); shardsDepuisAdresse(); }
