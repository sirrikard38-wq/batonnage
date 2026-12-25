// Traka s jednim klizačem: bira se što se mijenja, a klizač to mijenja odmah u cijeloj aplikaciji iznad njega.
// Izgled se može spremiti kao predložak (zbirka „predlosci” ovog artefakta).
(function () {
  'use strict';
  var K = document.documentElement;
  var MIRNO = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var B = null; // most prema aplikaciji

  // ——— fontovi (svi imaju č, ć, š, đ i ž): ime, najtanja i najdeblja inačica ———
  var FN = [['DM Serif Display', 400, 400], ['Playfair Display', 400, 900], ['Marcellus', 400, 400], ['Forum', 400, 400], ['Yeseva One', 400, 400], ['Kurale', 400, 400], ['Josefin Sans', 100, 700], ['Comfortaa', 300, 700], ['Baloo 2', 400, 800], ['Rowdies', 300, 700], ['Berkshire Swash', 400, 400], ['Courgette', 400, 400], ['Marck Script', 400, 400], ['Caveat', 400, 700], ['Metamorphous', 400, 400], ['Big Shoulders Stencil', 100, 900], ['Manrope', 200, 800]];
  var FT = [['Manrope', 200, 800], ['Rubik', 300, 900], ['Gabarito', 400, 900], ['Josefin Sans', 100, 700], ['Comfortaa', 300, 700], ['Baloo 2', 400, 800], ['Shantell Sans', 300, 800], ['Bellota Text', 300, 700], ['Alegreya', 400, 900], ['Vollkorn', 400, 900], ['Zilla Slab', 300, 700]];

  // ——— što se mijenja: [oznaka, natpis, najmanje, najviše, korak, zadano, ispis] ———
  var post = function (v) { return Math.round(v) + '\u00a0%'; };
  var pred = function (v) { v = Math.round(v); return (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v); };
  var dec = function (v, n) { return v.toFixed(n).replace('.', ','); };
  var STO = [
    ['boja', 'Boja', 0, 360, 1, 36, function (v) { return Math.round(v) + '\u00b0'; }],
    ['jac', 'Jačina boje', 0, 100, 1, 80, post],
    ['svj', 'Svjetlina boje', 35, 92, 1, 71, post],
    ['bslova', 'Boja slova', 0, 100, 1, 0, post],
    ['bpoz', 'Boja pozadine', 0, 100, 1, 0, function (v) { return v < 0.5 ? 'kao sada' : Math.round(nijansa(v)) + '\u00b0'; }],
    ['poz', 'Svjetlina pozadine', 0, 160, 2, 100, post],
    ['fn', 'Font naslova', 0, FN.length - 1, 1, 0, function (v) { return FN[Math.round(v)][0]; }],
    ['ft', 'Font teksta', 0, FT.length - 1, 1, 0, function (v) { return FT[Math.round(v)][0]; }],
    ['slova', 'Veličina slova', -15, 35, 1, 10, function (v) { return pred(v) + '\u00a0%'; }],
    ['deb', 'Debljina slova', -200, 300, 20, 0, pred],
    ['vel', 'Veličina elemenata', 85, 120, 1, 100, post],
    ['zaob', 'Zaobljenost', 0, 100, 1, 60, post],
    ['nepr', 'Nepravilnost', 0, 100, 1, 0, post],
    ['obr', 'Obrub', 0, 4, 0.1, 1, function (v) { return dec(v, 1) + '\u00a0px'; }],
    ['isp', 'Ispuna', 0, 100, 1, 0, post],
    ['sjaj', 'Sjaj', 0, 300, 5, 100, post],
    ['raz', 'Razmak', 40, 200, 2, 100, post],
    ['plut', 'Plutanje', 0, 5, 0.1, 5, function (v) { return dec(v, 1) + '\u00a0%'; }],
    ['brz', 'Brzina plutanja', 20, 300, 5, 100, post]
  ];
  var PO = {}; // oznaka → opis
  STO.forEach(function (o) { PO[o[0]] = { id: o[0], ime: o[1], min: o[2], max: o[3], kor: o[4], zad: o[5], ispis: o[6] }; });
  var KORAK = { fn: 1, ft: 1 }; // ovo se ne može pretopiti, mijenja se skokom s koraka na korak
  var ZADANO = {};
  STO.forEach(function (o) { ZADANO[o[0]] = o[5]; });

  var V = Object.assign({}, ZADANO); // što je zadano klizačem
  var P = Object.assign({}, ZADANO); // što se trenutno vidi (glatko ide prema V)

  // ——— boje ———
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    var a = s * Math.min(l, 1 - l);
    var f = function (n) { var k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
    return '#' + f(0) + f(8) + f(4);
  }
  function uHsl(hex) {
    var c = [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16) / 255; });
    var hi = Math.max.apply(0, c), lo = Math.min.apply(0, c), d = hi - lo, l = (hi + lo) / 2;
    var h = !d ? 0 : hi === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : hi === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    return [h * 60, d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0, l * 100];
  }
  function nijansa(v) { return ((v - 4) / 96) * 360 < 0 ? 0 : ((v - 4) / 96) * 360; }
  var stavi = function (ime, v) { K.style.setProperty(ime, v); };
  var oznaci = function (ime, da) { if (da) K.setAttribute(ime, ''); else K.removeAttribute(ime); };
  var tinta = null; // 1 = tamna slova na boji, 0 = bijela (glatko prelazi)
  var tintaCilj = 1;

  function primijeniBoje() {
    var T = B.boje;
    // (početna boja je točno ona iz aplikacije)
    var hex = Math.abs(P.boja - 36) < 0.05 && Math.abs(P.jac - 80) < 0.05 && Math.abs(P.svj - 71) < 0.05 ? '#F0C27B' : hsl(P.boja, P.jac, P.svj);
    var pod = T.podlogeZa(hex);
    var isp = P.isp / 100;
    var b = P.bslova / 100;
    var svijetla = T.readable(hex, pod.fill, 7);
    var acc = T.mix(hex, T.readable(hex, pod.fill), isp);
    tintaCilj = T.contrast('#1A0E12', hex) >= T.contrast('#FFFFFF', hex) ? 1 : 0;
    if (tinta === null) tinta = tintaCilj;
    var ink = T.mix('#FFFFFF', '#1A0E12', tinta);
    var txt = T.mix('#F5EDE6', T.mix(svijetla, '#FFFFFF', 0.25), b);
    var txt2 = T.mix('#E9DDE4', svijetla, b);
    var mut = T.mix('#B8A7B3', T.readable(T.mix(hex, '#8C7484', 0.25), pod.fill, 4.6), b);
    stavi('--st-acc', hex); stavi('--st-accna', acc); stavi('--st-ink', ink);
    stavi('--st-fill', pod.fill); stavi('--st-box', pod.box);
    stavi('--st-txt', txt); stavi('--st-txt2', txt2); stavi('--st-mut', mut);
    // ukrasno prvo slovo: ista zlatna dok je boja kao sada, a inače isti sjaj u odabranoj boji
    var z = hex === '#F0C27B' ? null : [T.mix(hex, '#000000', 0.32), T.mix(hex, '#000000', 0.08), T.mix(hex, '#FFFFFF', 0.42), T.mix(hex, '#FFFFFF', 0.78)];
    for (var i = 0; i < 4; i++) { if (z) stavi('--st-g' + i, z[i]); else K.style.removeProperty('--st-g' + i); }
    var J = B.BOJE;
    J.acc = hex; J.accna = acc; J.ink = ink; J.fill = pod.fill; J.box = pod.box; J.txt = txt; J.txt2 = txt2; J.mut = mut;
    B.setBgAccent(hex);
    B.javiPromjenu();
  }
  var osvjezi = 0; // kad su se zadnji put iznova mjerila slova
  var cekaMjeru = 0;
  function mjeri(odmah) {
    // natpisi koji se smanjuju da stanu mjere se iznova (ne u svakoj sličici, nego koliko uređaj stigne)
    clearTimeout(cekaMjeru);
    cekaMjeru = setTimeout(function () { osvjezi = performance.now(); B.bumpFonts(); }, odmah ? 0 : 90);
  }
  var cijenaSlova = 40;
  var zadnjaSlova = 0;
  var cekaSlova = 0;
  function staviSlova() {
    var v = Math.round(P.slova);
    if (B.useApp.getState().textScale === v) return;
    var sad = performance.now();
    var ceka = Math.max(40, cijenaSlova * 1.6) - (sad - zadnjaSlova);
    clearTimeout(cekaSlova);
    if (ceka > 0) { cekaSlova = setTimeout(staviSlova, ceka); return; }
    nasa = true;
    B.useApp.setState({ textScale: v });
    nasa = false;
    requestAnimationFrame(function () { cijenaSlova = Math.min(400, 0.5 * cijenaSlova + 0.5 * (performance.now() - sad)); });
    zadnjaSlova = sad;
  }
  function staviFont(koji) {
    var f = koji === 'fn' ? FN[Math.round(P.fn)] : FT[Math.round(P.ft)];
    var ime = "'" + f[0] + "'";
    if (koji === 'fn') { stavi('--st-fn', ime); B.ST.naslov = ime; } else { stavi('--st-ft', ime); B.ST.tekst = ime; }
    staviDebljinu();
    if (document.fonts && document.fonts.load) {
      var w = koji === 'fn' ? tez(f, 400) : 600;
      document.fonts.load(w + ' 18px ' + ime, 'Aačćšđž').then(function () { mjeri(true); }, function () {});
    }
    mjeri();
  }
  function tez(f, w) { return Math.max(f[1], Math.min(f[2], w)); }
  function staviDebljinu() {
    var ft = FT[Math.round(P.ft)], fn = FN[Math.round(P.fn)], d = Math.round(P.deb);
    [400, 500, 600, 700].forEach(function (w) { stavi('--st-w' + w, String(tez(ft, w + d))); });
    stavi('--st-fnw', String(tez(fn, 400 + d)));
    B.ST.deb = d;
  }
  var bilaPuna = false;
  var PRIMJENA = {
    boja: primijeniBoje, jac: primijeniBoje, svj: primijeniBoje, bslova: primijeniBoje,
    isp: function () {
      stavi('--st-isp', P.isp.toFixed(1));
      primijeniBoje();
      B.ST.puna = P.isp > 50;
      if (B.ST.puna !== bilaPuna) {
        bilaPuna = B.ST.puna;
        nasa = true;
        B.useApp.setState({ traziPlain: !bilaPuna });
        nasa = false;
        mjeri(true);
      }
    },
    bpoz: function () {
      var a = Math.min(1, P.bpoz / 4) * 0.42;
      var c = hsl(nijansa(P.bpoz), 72, 23);
      stavi('--st-pb', a < 0.005 ? 'transparent' : c + Math.round(a * 255).toString(16).padStart(2, '0'));
      stavi('--st-bg', B.boje.mix('#140B14', c, a)); stavi('--st-page', B.boje.mix('#0D070D', c, a));
    },
    poz: function () {
      oznaci('data-poz', Math.abs(P.poz - 100) > 0.4);
      stavi('--st-po', Math.min(1, P.poz / 100).toFixed(3));
      stavi('--st-pf', P.poz > 100.4 ? 'brightness(' + (P.poz / 100).toFixed(2) + ')' : 'none');
    },
    fn: function () { staviFont('fn'); }, ft: function () { staviFont('ft'); },
    deb: function () { staviDebljinu(); mjeri(); },
    slova: staviSlova,
    vel: function () { B.ST.vel = P.vel / 100; oznaci('data-vel', Math.abs(P.vel - 100) > 0.3); stavi('--st-vel', (P.vel / 100).toFixed(3)); mjeri(); },
    zaob: oblici, nepr: oblici,
    obr: function () { oznaci('data-obr', Math.abs(P.obr - 1) > 0.03); stavi('--st-obr', P.obr.toFixed(2)); },
    sjaj: function () { stavi('--st-sj', (P.sjaj / 100).toFixed(2)); stavi('--st-sjr', (0.4 + 0.006 * P.sjaj).toFixed(2)); },
    raz: function () { B.ST.raz = P.raz / 100; stavi('--st-raz', (P.raz / 100).toFixed(2)); mjeri(); },
    plut: function () { plutanje.kreni(); }, brz: function () {}
  };
  function oblici() {
    var z1 = Math.min(1, P.zaob / 60), z2 = Math.max(0, (P.zaob - 60) / 40) * 26, n = P.nepr / 100;
    B.ST.z1 = z1; B.ST.z2 = z2; B.ST.n = n;
    stavi('--st-z1', z1.toFixed(3)); stavi('--st-z2', z2.toFixed(2) + 'px'); stavi('--st-n', n.toFixed(3));
    oznaci('data-obl', n > 0.004 || Math.abs(P.zaob - 60) > 0.3);
    B.javiPromjenu();
    mjeri(); // tekst u započetim analizama stoji prema njihovu obliku
  }

  // ——— glatko prema zadanom ———
  var vrti = 0, prije = 0, sporo = 0;
  // Palac mora pratiti prst i kad mobitel jednu promjenu aplikacije slaže dulje od dviju sličica: tada aplikacija između
  // dviju promjena predahne koliko joj je trebalo, a palac se crta u svakoj sličici.
  var zadnjaSl = 0, mijenjao = false, odmor = 0;
  function korak(t) {
    var sl = zadnjaSl ? t - zadnjaSl : 0;
    zadnjaSl = t;
    if (mijenjao && sl > 38) odmor = t + Math.min(160, sl);
    mijenjao = false;
    if (drzi && t < odmor) { nacrtajKlizac(); vrti = requestAnimationFrame(korak); return; }
    var dt = prije ? Math.min(0.12, (t - prije) / 1000) : 0.016;
    prije = t;
    var tau = t < sporo ? 0.17 : 0.045;
    var k = MIRNO ? 1 : 1 - Math.exp(-dt / tau);
    var jos = false, radi = [];
    for (var id in V) {
      var d = V[id] - P[id];
      if (!d) continue;
      if (id === 'boja') d = ((d % 360) + 540) % 360 - 180; // kraćim putem oko kruga
      var o = PO[id];
      if (KORAK[id]) { P[id] = V[id]; radi.push(id); continue; }
      if (Math.abs(d) < (o.max - o.min) * 0.0008) P[id] = V[id];
      else { P[id] = P[id] + d * k; if (id === 'boja') P[id] = ((P[id] % 360) + 360) % 360; jos = true; }
      radi.push(id);
    }
    if (tinta !== null && tinta !== tintaCilj) {
      tinta = tinta < tintaCilj ? Math.min(tintaCilj, tinta + dt / 0.22) : Math.max(tintaCilj, tinta - dt / 0.22);
      if (radi.indexOf('boja') < 0) radi.push('boja');
      jos = true;
    }
    var bilo = [];
    radi.forEach(function (id) { var f = PRIMJENA[id]; if (bilo.indexOf(f) < 0) { bilo.push(f); f(); } });
    mijenjao = radi.length > 0;
    if (tinta !== tintaCilj) jos = true;
    nacrtajKlizac();
    if (jos) vrti = requestAnimationFrame(korak);
    else { vrti = 0; prije = 0; zadnjaSl = 0; plutanje.pregled(120); zapamti(); }
  }
  function kreni() { if (!vrti) { prije = 0; zadnjaSl = 0; vrti = requestAnimationFrame(korak); } }
  function postavi(novo, polako) {
    if (polako) sporo = performance.now() + 900;
    for (var id in novo) if (PO[id] && typeof novo[id] === 'number' && isFinite(novo[id])) V[id] = Math.max(PO[id].min, Math.min(PO[id].max, novo[id]));
    kreni();
  }
  var nasa = false; // promjena u spremištu aplikacije koju je napravila ova traka

  // ——— zadnje stanje (samo da se isto vidi nakon ponovnog otvaranja) ———
  var KLJUC = 'studio-izgled-1';
  function zapamti() { try { localStorage.setItem(KLJUC, JSON.stringify({ v: V, sto: odabrano })); } catch (e) { /* bez spremanja */ } }
  function sjetiSe() { try { return JSON.parse(localStorage.getItem(KLJUC) || 'null'); } catch (e) { return null; } }

  /*PLUTANJE*/

  /*TRAKA*/

  /*PODACI*/

  // ——— početak: čim je aplikacija učitana ———
  function start() {
    B = window.__bat;
    podaci();
    // početno stanje bez prijelaza (aplikacija se tek iscrtava)
    var s = sjetiSe();
    if (s && s.v) for (var id in ZADANO) if (typeof s.v[id] === 'number' && isFinite(s.v[id])) V[id] = Math.max(PO[id].min, Math.min(PO[id].max, s.v[id]));
    if (s && (s.sto === 'izgledi' || PO[s.sto])) odabrano = s.sto;
    for (var k in V) P[k] = V[k];
    B.ST.puna = bilaPuna = P.isp > 50;
    nasa = true;
    B.useApp.setState({ textScale: Math.round(P.slova), traziPlain: !bilaPuna });
    nasa = false;
    var bilo = [];
    for (k in PRIMJENA) if (bilo.indexOf(PRIMJENA[k]) < 0 && k !== 'fn' && k !== 'ft' && k !== 'plut') { bilo.push(PRIMJENA[k]); PRIMJENA[k](); }
    if (P.fn) staviFont('fn');
    if (P.ft) staviFont('ft');
    // izbor u postavkama aplikacije pomiče i klizač
    B.useApp.subscribe(function (n, p) {
      if (nasa) return;
      if (n.accent !== p.accent || n.accentHue !== p.accentHue) {
        var h = uHsl(B.boje.bojaIzbora(n.accent, n.accentHue));
        postavi({ boja: h[0], jac: h[1], svj: h[2] }, true);
      }
      if (n.traziPlain !== p.traziPlain) postavi({ isp: n.traziPlain ? 0 : 100 }, true);
      if (n.textScale !== p.textScale) postavi({ slova: n.textScale });
    });
    slozi();
    B.pomak = plutanje.pomak;
    plutanje.start();
    window.__studio = { postavi: postavi, V: V, P: P, plutanje: plutanje, odaberi: odaberi, visina: visina };
    var pokazi = function () { setTimeout(function () { traka.classList.add('tu'); }, 250); };
    if (B.uvodGotov) pokazi(); else { B.naUvod = pokazi; setTimeout(pokazi, 9000); }
    B.naPut = function () { plutanje.pregled(300); };
    baza();
  }
  (function cekaj(n) {
    if (window.__bat && window.__bat.ST && window.__bat.useApp && document.getElementById('root')) return start();
    if (n < 400) setTimeout(function () { cekaj(n + 1); }, 25);
  })(0);
})();
