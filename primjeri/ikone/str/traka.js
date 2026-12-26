// Traka ispod aplikacije: ikona 10 ili 20 svuda, a nazivi vode ravno na mjesta na kojima ona stoji.
(function () {
  'use strict';
  var B, A, traka, crta, imena, gumbi = [], izbor = {}, odabrano = -1, korak = 0, ocekujem = '';
  var MIRNO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D = 86400000;
  function h(tag, razred, tekst) { var e = document.createElement(tag); if (razred) e.className = razred; if (tekst !== undefined) e.textContent = tekst; return e; }
  function cekaj(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // ——— ogledni podaci: svako mjesto uvijek ima što obrisati ———
  var OCJENE = {}, IMENA = {}; // uzorak odgovora i naziv za svako ogledno vino
  function stanje() { return A.getState(); }
  // „Obrisano · Vrati” koje još stoji: vrati ga sama aplikacija, na isto mjesto (inače bi ista analiza bila dvaput);
  // dok se ikona tek miče, „Vrati” još ne radi – tada se to vino preskoči
  function obrisane() { return [].slice.call(document.querySelectorAll('#root [aria-label^="Vrati analizu: "]')); }
  function zapocete() {
    obrisane().forEach(function (g) { g.click(); });
    var ima = [].concat(stanje().draft, stanje().drafts).map(function (d) { return d && d.wineId; });
    var ceka = obrisane().map(function (g) { return g.getAttribute('aria-label').slice(15); });
    ['demo-malvazija', 'demo-plavac', 'demo-rose'].forEach(function (id) {
      if (ima.indexOf(id) >= 0 || ceka.indexOf(IMENA[id]) >= 0) return;
      var s = stanje();
      s.startReview(id, null, false);
      var v = {}, n = 0, r = OCJENE[id];
      if (r) for (var k in r.values) if (n++ < 9) v[k] = r.values[k];
      stanje().setDraft({ values: v, level: 2, year: '2022' });
    });
  }
  function spremljene() {
    var moje = stanje().myReviews;
    var nove = ['demo-plavac', 'demo-grasevina', 'demo-rose', 'demo-teran', 'demo-muskat'].map(function (id, i) {
      var r = OCJENE[id];
      return r && Object.assign({}, r, { id: 'primjer-' + i, mine: true, public: i % 2 === 0, rating: [4.35, 3.8, 3.25, 4.6, 3.9][i], createdAt: Date.now() - (i * 9 + 2) * D, updatedAt: Date.now() - (i * 9 + 2) * D });
    }).filter(function (r) { return r && !moje.some(function (m) { return m.id === r.id; }); });
    if (nove.length) A.setState({ myReviews: moje.concat(nove) });
  }
  var KRITERIJ = 'svjezina', PREDLOZAK = 'primjer-predlozak';
  function trazilica(sto) {
    var s = stanje().search, n = Object.assign({}, s);
    if (sto.polja) n.f = Object.assign({}, s.f, { name: '', sort: 'Plavac mali', type: 'crno', producer: '', year: '2019', alc: '', rating: '', price: '40' });
    if (sto.kriterij || sto.predlozak) {
      if (n.active.indexOf(KRITERIJ) < 0) n.active = n.active.concat([KRITERIJ]);
      n.vals = Object.assign({}, n.vals); n.vals[KRITERIJ] = ['umjerena'];
    }
    if (sto.predlozak) {
      var pr = stanje().myTemplates;
      if (!pr.some(function (t) { return t.id === PREDLOZAK; })) A.setState({ myTemplates: [{ id: PREDLOZAK, name: '#1', active: [KRITERIJ], vals: { svjezina: ['umjerena'] }, modes: {} }].concat(pr) });
      n.tpl = null; n.tpls = [PREDLOZAK];
    }
    A.setState({ search: n });
  }
  // slikana etiketa (nacrtana, da primjer ne treba kameru)
  function etiketa(ime, vinarija, godina, boja) {
    var c = document.createElement('canvas'); c.width = 420; c.height = 560;
    var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 420, 560);
    g.addColorStop(0, '#6d5541'); g.addColorStop(1, '#2b2019'); x.fillStyle = g; x.fillRect(0, 0, 420, 560);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(214, 540, 150, 22, 0, 0, 7); x.fill();
    g = x.createLinearGradient(96, 0, 324, 0); g.addColorStop(0, '#0d100c'); g.addColorStop(.18, '#3a4236'); g.addColorStop(.3, '#171b15'); g.addColorStop(.8, '#0f120d'); g.addColorStop(1, '#262c22');
    x.fillStyle = g; x.beginPath(); x.moveTo(180, 0); x.lineTo(240, 0); x.lineTo(240, 58); x.bezierCurveTo(244, 112, 324, 118, 324, 190); x.lineTo(324, 540); x.lineTo(96, 540); x.lineTo(96, 190); x.bezierCurveTo(96, 118, 176, 112, 180, 58); x.closePath(); x.fill();
    x.fillStyle = boja; x.fillRect(178, 0, 64, 42);
    g = x.createLinearGradient(96, 0, 324, 0); g.addColorStop(0, '#cfc3ab'); g.addColorStop(.2, '#f8f1e1'); g.addColorStop(.75, '#efe5d0'); g.addColorStop(1, '#bfb299'); x.fillStyle = g; x.fillRect(96, 222, 228, 236);
    x.strokeStyle = boja; x.lineWidth = 3; x.strokeRect(108, 234, 204, 212);
    x.fillStyle = '#2a1a14'; x.textAlign = 'center';
    var vel = 44; do { x.font = '400 ' + vel + "px 'DM Serif Display',Georgia,serif"; vel -= 1; } while (x.measureText(ime).width > 186 && vel > 16);
    x.fillText(ime, 210, 322); x.font = '600 20px Manrope,system-ui,sans-serif'; x.fillText(vinarija, 210, 362); x.font = "400 30px 'DM Serif Display',Georgia,serif"; x.fillStyle = boja; x.fillText(godina, 210, 418);
    return c.toDataURL('image/jpeg', .86);
  }
  function slike() {
    B.keepPhoto('primjer-etiketa', etiketa('Zlatna kap', 'Vinarija Brijeg', '2021', '#8a6a1f'));
    B.keepPhoto('primjer-slika', etiketa('Plavac mali', 'Kuća Rt', '2019', '#7b1e33'));
  }
  function sve() {
    A.setState({ tiltPref: false, hints: false }); // (primjer ne traži senzore, a savjeti bi zaklanjali ikone)
    (B.DEMO_WINES || []).forEach(function (w) { IMENA[w.id] = w.name; });
    (B.DEMO_REVIEWS || []).forEach(function (r) { if (r.wineId && !OCJENE[r.wineId] && r.values) OCJENE[r.wineId] = r; });
    spremljene(); zapocete();
    A.setState({ reviewOpen: false });
    trazilica({ polja: 1, predlozak: 1 });
    slike(); stanje().setScanPhoto('primjer-etiketa', null);
    stanje().setPodrumView({ sel: { type: ['crno', 'rose'] } });
  }

  // ——— kretanje po aplikaciji ———
  function vidljiv(e) { return !!(e && e.getClientRects().length && !e.closest('[inert]') && !e.closest('#st')); }
  function nadi(sel, uvjet) { return Array.prototype.filter.call(document.querySelectorAll('#root ' + sel), function (e) { return vidljiv(e) && (!uvjet || uvjet(e)); })[0]; }
  function put() { return window.location.pathname; }
  function doc(ime) { return function () { return nadi('[aria-label="' + ime + '"]'); }; }
  async function ceka(f, moj, ms) { // element koji postoji i miruje
    var kraj = performance.now() + (ms || 5000), zad = null;
    while (performance.now() < kraj && moj === korak) {
      var e = f(), r = e && e.getBoundingClientRect(), m = r && Math.round(r.left) + ',' + Math.round(r.top);
      if (e && m === zad) return e;
      zad = m || null;
      await cekaj(70);
    }
    return null;
  }
  function klizac(e) { for (var p = e.parentElement; p; p = p.parentElement) { var o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p; } return null; }
  /** Glatko dovedi ikonu u sredinu zaslona (ako već nije na dobrom mjestu). */
  async function dovedi(f, moj) {
    var e = await ceka(f, moj); if (!e) return;
    var s = klizac(e); if (!s) return;
    var r = e.getBoundingClientRect(), o = s.getBoundingClientRect(), sred = r.top + r.height / 2 - o.top;
    if (sred > o.height * .22 && sred < o.height * .72) return;
    // (aplikacija na svojim listama ima vlastiti `scrollTo` s drugim parametrima)
    Element.prototype.scrollTo.call(s, { top: Math.max(0, s.scrollTop + sred - o.height * .5), behavior: MIRNO ? 'auto' : 'smooth' });
  }
  async function zatvoriStranicu(moj) {
    for (var i = 0; i < 4 && moj === korak && !/^\/(trazi|podrum)?(index\.html)?$/.test(put()) && B.router.canGoBack(); i++) { B.router.back(); await cekaj(460); }
  }
  async function zatvoriAnalizu(moj) {
    if (!stanje().reviewOpen) return;
    if (window.history.state && window.history.state.__bat) window.history.back(); else stanje().setReviewOpen(false);
    for (var i = 0; i < 20 && stanje().reviewOpen && moj === korak; i++) await cekaj(40);
  }
  async function kartica(ime, moj) {
    await zatvoriStranicu(moj); if (moj !== korak) return;
    var g = nadi('[data-savjet="kartica-' + ime + '"]');
    if (g && g.getAttribute('aria-selected') !== 'true') { g.click(); await cekaj(MIRNO ? 60 : 420); }
  }

  var MJESTA = [
    ['Započete analize', async function (m) { zapocete(); if (stanje().reviewOpen && !/^\/(index\.html)?$/.test(put())) stanje().setReviewOpen(false); await kartica('index', m); await zatvoriAnalizu(m); await dovedi(function () { return nadi('[aria-label^="Obriši započetu"]'); }, m); }],
    ['Tražilica', async function (m) { trazilica({ polja: 1 }); await kartica('trazi', m); await dovedi(function () { return nadi('[aria-label="× Vrsta"]'); }, m); }],
    ['Kriterij', async function (m) { trazilica({ kriterij: 1 }); await kartica('trazi', m); await dovedi(function () { return nadi('[aria-label^="×  "]'); }, m); }],
    ['Predložak', async function (m) { trazilica({ predlozak: 1 }); await kartica('trazi', m); await dovedi(function () { return nadi('[data-mjesto=predlozak]'); }, m); }],
    ['Slikana etiketa', async function (m) { slike(); stanje().setScanPhoto('primjer-etiketa', null); await kartica('trazi', m); await dovedi(doc('Ukloni sliku'), m); }],
    ['Fotografija', async function (m) { slike(); await kartica('index', m); if (m !== korak) return; stanje().startReview('demo-plavac', null, true); stanje().setDraft({ photo: 'primjer-slika', year: '2019' }); await dovedi(doc('Ukloni sliku'), m); }],
    ['Moja analiza', async function (m) {
      spremljene(); await kartica('podrum', m); if (m !== korak) return;
      B.openPage({ pathname: '/analiza/[id]', params: { id: 'primjer-0' } });
      var z = await ceka(function () { return /analiza/.test(put()) && nadi('[aria-label="Zaključno"]'); }, m); if (!z) return;
      if (z.getAttribute('aria-pressed') !== 'true') { z.click(); await cekaj(620); }
      await dovedi(function () { return nadi('[aria-label="Obriši analizu"],[aria-label^="Sigurno obrisati"]'); }, m);
    }],
    ['Filteri', async function (m) { spremljene(); stanje().setPodrumView({ sel: { type: ['crno', 'rose'] } }); await kartica('podrum', m); await dovedi(doc('Očisti filtere'), m); }],
    ['Svi podaci', async function (m) {
      spremljene(); zapocete(); await kartica('podrum', m); if (m !== korak) return;
      var p = await ceka(function () { return nadi('[data-savjet="postavke"]'); }, m); if (!p) return;
      if (p.getAttribute('aria-expanded') !== 'true') { p.click(); await cekaj(700); }
      await dovedi(function () { return nadi('[aria-label="Obriši sve moje podatke"],[aria-label^="Sigurno? Dodirni"]'); }, m);
    }],
  ];

  // ——— traka ———
  function crtaIspod(odmah) {
    var g = gumbi[odabrano];
    if (odmah) crta.style.transition = 'none';
    crta.style.opacity = g ? 1 : 0;
    if (g) crta.style.transform = 'translateX(' + (g.offsetLeft + 11) + 'px) scaleX(' + (g.offsetWidth - 22) / 100 + ')';
    if (odmah) { crta.getBoundingClientRect(); crta.style.transition = ''; }
  }
  function oznaci(i, odmah) {
    odabrano = i;
    gumbi.forEach(function (g, j) { g.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    crtaIspod(odmah);
    if (i < 0) return;
    var g = gumbi[i], cilj = Math.max(0, g.offsetLeft - (imena.clientWidth - g.offsetWidth) / 2);
    imena.scrollTo({ left: cilj, behavior: odmah || MIRNO ? 'auto' : 'smooth' });
  }
  async function idi(i) {
    var m = ++korak;
    oznaci(i);
    ocekujem = '';
    await MJESTA[i][1](m);
    if (m === korak) ocekujem = put() + '|' + stanje().reviewOpen;
  }
  function staviIkonu(k) {
    B.ikona.stavi(k);
    for (var j in izbor) izbor[j].setAttribute('aria-pressed', +j === k ? 'true' : 'false');
  }
  var IK = {
    10: '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="#E5565C" stroke-width="2.5"><path d="M5.2 5.1c4.3 3.6 9 8.9 13.4 14.1"/><path d="M19 4.7C13.9 9 9 13.9 5.3 19.4"/></svg>',
    20: '<svg viewBox="0 0 24 24" aria-hidden="true"><clipPath id="st-mb"><path clip-rule="evenodd" d="M-4-4h32v32H-4zM21.06 16.3L21.88 17.12A2.8 2.8 0 0 1 17.92 21.08L17.1 20.26L16.28 21.08A2.8 2.8 0 0 1 12.32 17.12L13.14 16.3L12.32 15.48A2.8 2.8 0 0 1 16.28 11.52L17.1 12.34L17.92 11.52A2.8 2.8 0 0 1 21.88 15.48z"/></clipPath><g clip-path="url(#st-mb)" stroke="currentColor" stroke-width="1.6"><path d="M8.6 2.8h2.8v5.1c0 1.7 2.6 2.1 2.6 4.6v7.2a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 6 19.7v-7.2c0-2.5 2.6-2.9 2.6-4.6z"/><path d="M8.6 5.4h2.8M6.2 13.4h7.4v4.2H6.2z"/></g><path d="M14.3 13.5l5.6 5.6M19.9 13.5l-5.6 5.6" stroke="#E5565C" stroke-width="2.5"/></svg>'
  };
  function slozi() {
    traka = document.getElementById('st');
    traka.setAttribute('role', 'region');
    traka.setAttribute('aria-label', 'Ikona za brisanje');
    imena = h('div', 'st-imena');
    MJESTA.forEach(function (o, i) {
      var g = h('button', 'st-ime', o[0]);
      g.type = 'button'; g.dataset.ime = o[0]; g.setAttribute('aria-pressed', 'false');
      g.addEventListener('click', function () { idi(i); });
      gumbi.push(g); imena.appendChild(g);
    });
    crta = h('div', 'st-crta'); imena.appendChild(crta);
    var red = h('div', 'st-izbor');
    [[10, 'Križić perom'], [20, 'Boca s križićem']].forEach(function (o) {
      var g = h('button');
      g.type = 'button'; g.innerHTML = IK[o[0]]; g.appendChild(h('span', '', String(o[0])));
      g.setAttribute('aria-label', o[0] + ': ' + o[1]); g.title = o[1];
      g.addEventListener('click', function () { staviIkonu(o[0]); });
      izbor[o[0]] = g; red.appendChild(g);
    });
    traka.appendChild(imena); traka.appendChild(red);
    document.addEventListener('keydown', function () { traka.classList.add('tipke'); });
    document.addEventListener('pointerdown', function () { traka.classList.remove('tipke'); });
    // kad se u aplikaciji sam/a premjestiš drugamo, naziv mjesta više nije označen
    setInterval(function () { if (odabrano >= 0 && ocekujem && put() + '|' + stanje().reviewOpen !== ocekujem) { ocekujem = ''; korak++; oznaci(-1); } }, 250);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { crtaIspod(true); });
    window.addEventListener('resize', function () { crtaIspod(true); });
  }
  function start() {
    B = window.__bat; A = B.useApp;
    sve(); slozi(); staviIkonu(10); oznaci(0, true);
    ocekujem = put() + '|false';
    // (etikete iznova kad se učitaju fontovi)
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("400 40px 'DM Serif Display'"), document.fonts.load('600 20px Manrope')]).then(slike, function () {});
    setTimeout(function () { traka.classList.add('tu'); }, 350);
    window.__ikone = { idi: idi, stavi: staviIkonu, MJESTA: MJESTA };
  }
  (function pocni(n) {
    if (window.__bat && window.__bat.useApp && window.__bat.ikona && window.__bat.router && window.__bat.useApp.persist.hasHydrated() && document.querySelector('#root [data-savjet="kartica-trazi"]')) return start();
    if (n < 800) setTimeout(function () { pocni(n + 1); }, 25);
  })(0);
})();
