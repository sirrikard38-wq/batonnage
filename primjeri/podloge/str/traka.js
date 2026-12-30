// Traka ispod aplikacije: koja je podloga riječi u novoj analizi i u kojem je vinu.
(function () {
  'use strict';
  var B, A, traka, crta, imena, opis, gumbi = [], vina = {}, sad = -1, korak = 0;
  var MIRNO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function h(tag, razred, tekst) { var e = document.createElement(tag); if (razred) e.className = razred; if (tekst !== undefined) e.textContent = tekst; return e; }
  function cekaj(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function stanje() { return A.getState(); }

  // ——— ogledna vina: isto pitanje, a boja stranice ide uz vino ———
  var VRSTE = [
    ['crno', 'Crno', '#8E2436', 'demo-plavac'],
    ['bijelo', 'Bijelo', '#E8CF6A', 'demo-grasevina'],
    ['rose', 'Rosé', '#F19A85', 'demo-rose'],
    ['pjenusavo', 'Pjenušavo', '#F3E3A0', 'demo-pjenusac'],
    ['desertno', 'Desertno', '#C98A2B', 'demo-muskat']
  ];
  var VINA = {}, OCJENE = {};
  function vino(vrsta) {
    var v = VRSTE.filter(function (x) { return x[0] === vrsta; })[0], w = VINA[v[3]] || {}, r = OCJENE[v[3]] || {};
    var odg = {}, n = 0;
    for (var k in r.values) if (n++ % 4 !== 3) odg[k] = r.values[k]; // (svako četvrto pitanje ostaje bez odgovora)
    return { type: vrsta, glass: B.podloga.casa(vrsta), info: { name: w.name, producer: w.producer, sort: w.sort, region: w.region, type: vrsta }, year: String(r.year || ''), alcohol: String(r.alcohol || '').replace('.', ','), price: '', priceExact: '', values: odg };
  }

  // ——— kretanje po aplikaciji ———
  function vidljiv(e) { return !!(e && e.getClientRects().length && !e.closest('[inert]') && !e.closest('#st')); }
  function nadi(sel) { return Array.prototype.filter.call(document.querySelectorAll('#root ' + sel), vidljiv)[0]; }
  function put() { return window.location.pathname; }
  function uAnalizi() { return stanje().reviewOpen && /^\/(index\.html)?$/.test(put()) || !!nadi('[data-item]'); }
  /** Ako je korisnik otišao iz analize, dodir na traci vrati ga u nju. */
  async function natragUAnalizu() {
    if (uAnalizi()) return;
    var m = ++korak;
    for (var i = 0; i < 4 && m === korak && !/^\/(trazi|podrum)?(index\.html)?$/.test(put()) && B.router.canGoBack(); i++) { B.router.back(); await cekaj(460); }
    var g = nadi('[data-savjet="kartica-index"]');
    if (g && g.getAttribute('aria-selected') !== 'true') { g.click(); await cekaj(MIRNO ? 60 : 420); }
    if (m === korak && !stanje().reviewOpen) otvori(vrstaSada());
  }
  function vrstaSada() { for (var k in vina) if (vina[k].getAttribute('aria-pressed') === 'true') return k; return 'crno'; }
  function otvori(vrsta) {
    if (stanje().draft.wineId === 'new') stanje().setReviewOpen(true); else stanje().startNewReview(null, undefined, true);
    stanje().setDraft(vino(vrsta));
    doOdgovora();
  }
  /** Glatko do prvih pitanja: tamo su riječi s podlogom. */
  async function doOdgovora() {
    var e = null, zad = null;
    for (var i = 0; i < 90; i++) {
      e = nadi('[data-item]');
      var y = e && Math.round(e.getBoundingClientRect().top);
      if (e && y === zad) break;
      zad = y; await cekaj(60);
    }
    if (!e) return;
    var p = lista(e);
    if (!p) return;
    var cilj = p.scrollTop + e.getBoundingClientRect().top - p.getBoundingClientRect().top - Math.min(96, p.clientHeight * .16);
    Element.prototype.scrollTo.call(p, { top: Math.max(0, cilj), behavior: MIRNO ? 'auto' : 'smooth' });
  }

  // ——— traka ———
  function crtaIspod(odmah) {
    var g = gumbi[sad];
    if (odmah) crta.style.transition = 'none';
    if (g) crta.style.transform = 'translateX(' + (g.offsetLeft + 11) + 'px) scaleX(' + (g.offsetWidth - 22) / 100 + ')';
    if (odmah) { crta.getBoundingClientRect(); crta.style.transition = ''; }
  }
  function stavi(i, odmah) {
    if (i === sad) return;
    var prije = sad;
    sad = i;
    gumbi.forEach(function (g, j) { g.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    crtaIspod(odmah);
    var g = gumbi[i], cilj = Math.max(0, g.offsetLeft - (imena.clientWidth - g.offsetWidth) / 2);
    imena.scrollTo({ left: cilj, behavior: odmah || MIRNO ? 'auto' : 'smooth' });
    if (odmah) opis.textContent = PODLOGE[i].opis;
    else { opis.classList.add('mijenja'); setTimeout(function () { opis.textContent = PODLOGE[sad].opis; opis.classList.remove('mijenja'); }, 170); }
    // (sadašnji izgled ima druge dijelove, pa se pitanja ugase i ponovno upale; među primjerima se pretapa sama podloga)
    if (!odmah && !MIRNO && (prije === 0 || i === 0)) prekoGasenja(); else if (!gasi) B.podloga.stavi(PODLOGE[i].id);
  }
  /** Lista analize u kojoj su pitanja. */
  function lista(e) {
    for (var p = e && e.parentElement; p; p = p.parentElement) { var o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p; }
    return null;
  }
  var gasi = false;
  async function prekoGasenja() {
    if (gasi) return; // (već se gasi: kad se ugasi, stavi se zadnje odabrano)
    var p = lista(nadi('[data-item]'));
    if (!p) return B.podloga.stavi(PODLOGE[sad].id);
    gasi = true;
    p.style.transition = 'opacity .17s ease-out'; p.style.opacity = '0';
    await cekaj(185);
    // pitanje koje je pri vrhu ostaje na istom mjestu iako se visine promijene
    var vrh = p.getBoundingClientRect().top + 8, sidro = Array.prototype.filter.call(p.querySelectorAll('[data-item]'), function (e) { return vidljiv(e) && e.getBoundingClientRect().bottom > vrh; })[0];
    var y = sidro && sidro.getBoundingClientRect().top;
    gasi = false;
    B.podloga.stavi(PODLOGE[sad].id);
    await cekaj(90);
    if (sidro && sidro.isConnected) p.scrollTop += sidro.getBoundingClientRect().top - y;
    p.style.transition = 'opacity .3s ease-out'; p.style.opacity = '1';
    await cekaj(320);
    if (!gasi) { p.style.transition = ''; p.style.opacity = ''; }
  }
  function staviVino(vrsta) {
    for (var k in vina) vina[k].setAttribute('aria-pressed', k === vrsta ? 'true' : 'false');
    if (uAnalizi()) stanje().setDraft(vino(vrsta)); else natragUAnalizu();
  }
  var PODLOGE;
  function slozi() {
    traka = document.getElementById('st');
    traka.setAttribute('role', 'region');
    traka.setAttribute('aria-label', 'Podloga riječi');
    imena = h('div', 'st-imena');
    PODLOGE.forEach(function (o, i) {
      var ime = (o.id ? o.id + '  ' : '') + o.ime, g = h('button', 'st-ime', ime);
      g.type = 'button'; g.dataset.ime = ime; g.setAttribute('aria-pressed', 'false'); g.title = o.opis;
      g.addEventListener('click', function () { stavi(i); natragUAnalizu(); });
      gumbi.push(g); imena.appendChild(g);
    });
    crta = h('div', 'st-crta'); imena.appendChild(crta);
    opis = h('p', 'st-opis'); opis.setAttribute('aria-live', 'polite');
    var red = h('div', 'st-vina');
    VRSTE.forEach(function (v) {
      var g = h('button'), t = h('i');
      g.type = 'button'; t.style.background = v[2]; g.appendChild(t); g.appendChild(h('span', '', v[1]));
      g.setAttribute('aria-pressed', v[0] === 'crno' ? 'true' : 'false');
      g.addEventListener('click', function () { staviVino(v[0]); });
      vina[v[0]] = g; red.appendChild(g);
    });
    traka.appendChild(imena); traka.appendChild(opis); traka.appendChild(red);
    document.addEventListener('keydown', function () { traka.classList.add('tipke'); });
    document.addEventListener('pointerdown', function () { traka.classList.remove('tipke'); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { crtaIspod(true); });
    window.addEventListener('resize', function () { crtaIspod(true); });
  }
  function start() {
    B = window.__bat; A = B.useApp;
    PODLOGE = [{ id: 0, ime: 'Sada', opis: 'Kako je sada u aplikaciji: odabrano je u boji vina.' }].concat(B.podloga.popis);
    A.setState({ tiltPref: false, hints: false }); // (primjer ne traži senzore, a savjeti bi zaklanjali odgovore)
    (B.DEMO_WINES || []).forEach(function (w) { VINA[w.id] = w; });
    (B.DEMO_REVIEWS || []).forEach(function (r) { if (r.wineId && r.values && !OCJENE[r.wineId]) OCJENE[r.wineId] = r; });
    slozi(); stavi(1, true); otvori('crno');
    setTimeout(function () { traka.classList.add('tu'); }, 350);
    setTimeout(B.podloga.zagrij, 2600);
    window.__podloge = { stavi: stavi, vino: staviVino, popis: PODLOGE };
  }
  (function pocni(n) {
    if (window.__bat && window.__bat.useApp && window.__bat.podloga && window.__bat.router && window.__bat.useApp.persist.hasHydrated() && document.querySelector('#root [data-savjet="kartica-trazi"]')) return start();
    if (n < 800) setTimeout(function () { pocni(n + 1); }, 25);
  })(0);
})();
