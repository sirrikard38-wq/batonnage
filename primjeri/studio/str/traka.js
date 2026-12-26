  // ——— traka ———
  var traka, glava, imena, crta, kliz, vrati, staza, puno, dugi, zad, prst, prstI, vrij, dioK, dioI, izgledi, javi;
  var odabrano = 'boja';
  var gumbi = {};
  function h(tag, razred, tekst) { var e = document.createElement(tag); if (razred) e.className = razred; if (tekst !== undefined) e.textContent = tekst; return e; }
  function ikona(d, debljina) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', '22'); s.setAttribute('height', '22'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', debljina); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
    s.appendChild(p);
    return s;
  }
  var strelica = function (gore) { return ikona(gore ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7', '2'); };
  function slozi() {
    traka = document.getElementById('st');
    traka.setAttribute('role', 'region');
    traka.setAttribute('aria-label', 'Namjesti izgled');
    imena = h('div', 'st-imena');
    imena.setAttribute('role', 'tablist');
    [['izgledi', 'Moji izgledi']].concat(STO).forEach(function (o) {
      var g = h('button', 'st-ime', o[1]);
      g.type = 'button';
      g.setAttribute('role', 'tab');
      g.addEventListener('click', function () { odaberi(o[0]); });
      gumbi[o[0]] = g;
      imena.appendChild(g);
    });
    crta = h('div', 'st-crta');
    imena.appendChild(crta);
    glava = h('div', 'st-glava');
    glava.appendChild(imena);
    var red = h('div', 'st-red');
    dioK = h('div', 'st-dio');
    kliz = h('div', 'st-kliz');
    kliz.setAttribute('role', 'slider');
    kliz.tabIndex = 0;
    staza = h('div', 'st-staza');
    puno = h('div', 'st-puno');
    dugi = h('div', 'st-dugi');
    staza.appendChild(puno);
    staza.appendChild(dugi);
    zad = h('div', 'st-zad');
    prst = h('div', 'st-prst');
    kliz.appendChild(staza); kliz.appendChild(zad); kliz.appendChild(prst);
    vrij = h('div', 'st-vrij');
    dioK.appendChild(kliz); dioK.appendChild(vrij);
    dioI = h('div', 'st-dio st-lis');
    izgledi = h('div', 'st-izgledi');
    dioI.appendChild(izgledi);
    red.appendChild(dioK); red.appendChild(dioI);
    var skupi = h('button', 'st-skupi');
    skupi.type = 'button';
    skupi.setAttribute('aria-label', 'Sakrij klizač');
    skupi.appendChild(strelica(false));
    skupi.addEventListener('click', function () { visina(true); });
    glava.appendChild(skupi);
    // „restart”: vrati samo ovu stavku na početno (ista strelica kao za poništavanje tražilice u aplikaciji)
    vrati = h('button', 'st-vrati');
    vrati.type = 'button';
    vrati.title = 'Vrati na početno';
    vrati.appendChild(ikona('M4.24 13.22A7.8 7.8 0 1 0 6.49 6.89L4.23 9.15M4.23 4.6V9.15H8.8', '1.8'));
    vrati.addEventListener('click', vratiStavku);
    red.appendChild(vrati);
    var otvori = h('button', 'st-otvori', 'Namjesti izgled');
    otvori.type = 'button';
    otvori.appendChild(strelica(true));
    otvori.addEventListener('click', function () { visina(false); });
    javi = h('div', 'st-javi');
    javi.appendChild(h('span'));
    traka.appendChild(glava); traka.appendChild(red); traka.appendChild(otvori); traka.appendChild(javi);
    povlacenje();
    window.addEventListener('resize', function () { crtaIspod(true); nacrtajKlizac(); });
    odaberi(odabrano, true);
    crtajIzglede();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { crtaIspod(true); nacrtajKlizac(); });
  }
  function odaberi(id, odmah) {
    odabrano = id;
    for (var k in gumbi) gumbi[k].setAttribute('aria-selected', k === id ? 'true' : 'false');
    var klizac = id !== 'izgledi';
    dioK.classList.toggle('tu', klizac);
    dioI.classList.toggle('tu', !klizac);
    vrati.classList.toggle('tu', klizac);
    var g = gumbi[id];
    var cilj = Math.max(0, g.offsetLeft - (imena.clientWidth - g.offsetWidth) / 2);
    if (odmah || MIRNO) imena.scrollLeft = cilj; else imena.scrollTo({ left: cilj, behavior: 'smooth' });
    crtaIspod(odmah);
    if (klizac) {
      var o = PO[id];
      kliz.setAttribute('aria-label', o.ime);
      kliz.setAttribute('aria-valuemin', o.min);
      kliz.setAttribute('aria-valuemax', o.max);
      vrij.classList.toggle('ime', !!KORAK[id]);
      vrati.setAttribute('aria-label', 'Vrati na početno: ' + o.ime);
      zad.style.left = ((o.zad - o.min) / (o.max - o.min)) * 100 + '%';
      prelaz = odmah ? 1 : 0;
      prelazOd = polozaj;
      if (!odmah) pokreniPrelaz();
    }
    nacrtajKlizac();
    if (id === 'fn' || id === 'ft') (id === 'fn' ? FN : FT).forEach(function (f) { if (document.fonts && document.fonts.load) document.fonts.load("400 18px '" + f[0] + "'", 'Ač').catch(function () {}); });
    zapamti();
  }
  // je li stavka pomaknuta s početnog (boja uzeta iz postavki aplikacije dođe s decimalama)
  function pomaknuto(id) { return Math.abs(V[id] - PO[id].zad) > PO[id].kor * 0.6; }
  function vratiStavku() {
    if (odabrano === 'izgledi' || !pomaknuto(odabrano)) return;
    var n = {};
    n[odabrano] = PO[odabrano].zad;
    oznaciIzgled(null);
    if (KORAK[odabrano]) { prelazOd = polozaj; prelaz = 0; pokreniPrelaz(420); } // font se mijenja odjednom, a palac svejedno sklizne
    postavi(n, true);
    nacrtajKlizac();
  }
  function crtaIspod(odmah) {
    var g = gumbi[odabrano];
    if (!g) return;
    if (odmah) crta.style.transition = 'none';
    crta.style.transform = 'translateX(' + (g.offsetLeft + 11) + 'px) scaleX(' + (g.offsetWidth - 22) / 100 + ')';
    if (odmah) requestAnimationFrame(function () { requestAnimationFrame(function () { crta.style.transition = ''; }); });
  }
  // na stranici vina i analize boja je boja vina (izbor korisnika), pa ondje te četiri stvari ne mijenjaju ništa
  function napomena() {
    var put = B.put || '';
    var vino = /\/(vino|analiza)\//.test(put) || (put === '/' && B.useApp.getState().reviewOpen);
    if (vino && /^(boja|jac|svj|bslova)$/.test(odabrano)) kazi('Ovdje vrijedi boja vina, a ova boja na ostalim stranicama.');
    else if (!vidiSe(odabrano)) kazi(odabrano === 'sjaj' ? 'Sjaje samo odabrani gumbi, npr. u Postavkama.' : 'Na ovom se zaslonu ne vidi. Pogledaj Traži ili Moj podrum.');
  }
  // ima li na zaslonu išta što odabrana stvar mijenja (inače bi klizač izgledao pokvareno)
  var MIJENJA = { zaob: '[data-f],[data-wave]', nepr: '[data-f],[data-wave]', obr: '[data-f],[data-o]', isp: '[data-f],[data-wave]', vel: '[data-f],[data-z]', sjaj: '[data-f],[role=button],[role=radio]' };
  function vidiSe(id) {
    if (!MIJENJA[id]) return true;
    var kor = document.getElementById('root'), k = kor.getBoundingClientRect(), svi = kor.querySelectorAll(MIJENJA[id]);
    for (var i = 0; i < svi.length; i++) {
      var r = svi[i].getBoundingClientRect();
      if (r.width < 6 || r.right < k.left + 8 || r.left > k.right - 8 || r.bottom < k.top + 8 || r.top > k.bottom - 8) continue;
      if (svi[i].checkVisibility && !svi[i].checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (id !== 'sjaj' || getComputedStyle(svi[i]).boxShadow !== 'none') return true;
    }
    return false;
  }
  // palac prati vrijednost; kad se odabere druga stvar, glatko sklizne na njezino mjesto
  var polozaj = 0, prelaz = 1, prelazOd = 0, prelazId = 0, natpis = '', zadDugi = '';
  function pokreniPrelaz(trajanje) {
    cancelAnimationFrame(prelazId);
    var t0 = 0;
    (function ide(t) {
      if (t && !t0) t0 = t;
      prelaz = MIRNO ? 1 : t ? Math.min(1, (t - t0) / (trajanje || 260)) : 0;
      nacrtajKlizac();
      if (prelaz < 1) prelazId = requestAnimationFrame(ide);
    })(0);
  }
  function nacrtajKlizac() {
    if (!kliz || odabrano === 'izgledi') return;
    var o = PO[odabrano];
    var u = drzi && sirovo !== null ? sirovo : (P[odabrano] - o.min) / (o.max - o.min); // dok se drži, palac je točno pod prstom
    if (prelaz < 1) { var e = 1 - Math.pow(1 - prelaz, 3); u = prelazOd + (u - prelazOd) * e; }
    polozaj = u;
    var w = kliz.clientWidth;
    prst.style.transform = 'translateX(' + (u * w).toFixed(1) + 'px)';
    puno.style.transform = 'scaleX(' + u.toFixed(4) + ')';
    var t = o.ispis(V[odabrano]);
    if (t !== natpis) {
      natpis = t;
      vrij.textContent = t;
      kliz.setAttribute('aria-valuenow', String(Math.round(V[odabrano] * 10) / 10));
      kliz.setAttribute('aria-valuetext', t);
      vrij.style.fontFamily = odabrano === 'fn' || odabrano === 'ft' ? "'" + t + "'" : '';
    }
    var ima = pomaknuto(odabrano);
    if (vrati.ima !== ima) { vrati.ima = ima; vrati.classList.toggle('ima', ima); vrati.setAttribute('aria-disabled', ima ? 'false' : 'true'); }
    var d = '';
    if (odabrano === 'boja') { var l = []; for (var i = 0; i <= 12; i++) l.push(hsl(i * 30, P.jac, P.svj)); d = 'linear-gradient(90deg,' + l.join(',') + ')'; }
    else if (odabrano === 'jac') d = 'linear-gradient(90deg,' + hsl(P.boja, 0, P.svj) + ',' + hsl(P.boja, 100, P.svj) + ')';
    else if (odabrano === 'svj') d = 'linear-gradient(90deg,' + hsl(P.boja, P.jac, 35) + ',' + hsl(P.boja, P.jac, 63) + ',' + hsl(P.boja, P.jac, 92) + ')';
    else if (odabrano === 'bpoz') { var q = ['#140B14 0%', '#140B14 2%']; for (i = 0; i <= 12; i++) q.push(hsl(i * 30, 72, 34) + ' ' + (4 + i * 8) + '%'); d = 'linear-gradient(90deg,' + q.join(',') + ')'; }
    if (d !== zadDugi) { zadDugi = d; if (d) dugi.style.background = d; dugi.style.opacity = d ? 1 : 0; }
  }
  // povlačenje: bilo gdje na stazi; uz zadanu vrijednost klizač malo „zapne”
  var drzi = false, sirovo = null;
  function povlacenje() {
    // koliko je prst bio od sredine palca kad ga je uhvatio: kroz prvih 60 px povlačenja palac dođe točno pod prst
    var pomak = 0, odakle = 0, proslo = 0;
    var vrijednost = function (x) {
      var r = kliz.getBoundingClientRect(), o = PO[odabrano];
      proslo = Math.max(proslo, Math.abs(x - odakle));
      sirovo = Math.max(0, Math.min(1, (x - pomak * Math.max(0, 1 - proslo / 60) - r.left) / r.width));
      var v = o.min + sirovo * (o.max - o.min);
      if (!KORAK[odabrano] && Math.abs(v - o.zad) < (o.max - o.min) * 0.013) v = o.zad;
      return Math.round(v / o.kor) * o.kor;
    };
    var stavi1 = function (x) { var n = {}; n[odabrano] = vrijednost(x); if (n[odabrano] !== V[odabrano]) { oznaciIzgled(null); postavi(n); } nacrtajKlizac(); };
    var uhvati = function (x) {
      drzi = true;
      kliz.classList.add('drzi');
      // dodir na palac ga ne pomakne; dodir drugdje ga glatko dovede pod prst
      var r = kliz.getBoundingClientRect();
      var od = x - r.left - polozaj * r.width;
      var naPalcu = Math.abs(od) < 16;
      pomak = naPalcu ? od : 0;
      odakle = x;
      proslo = 0;
      prelazOd = polozaj;
      cancelAnimationFrame(prelazId);
      prelaz = naPalcu ? 1 : 0;
      stavi1(x);
      if (!naPalcu) pokreniPrelaz(140);
      napomena();
    };
    var pusti = function () { drzi = false; sirovo = null; kliz.classList.remove('drzi'); prelazOd = polozaj; pokreniPrelaz(180); kreni(); };
    // Prst: događaji dodira, a ne pokazivača. Tako preglednik i aplikacija oko primjera ne mogu preuzeti potez (listanje
    // stranice, povlačenje prozora, „natrag” s ruba) i klizač ne ispadne iz ruke dok se prst ne digne.
    var IMA_DODIR = 'ontouchstart' in window, dodir = null;
    var moj = function (e) { for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === dodir) return e.changedTouches[i]; return null; };
    kliz.addEventListener('touchstart', function (e) {
      if (e.cancelable) e.preventDefault();
      if (dodir !== null && [].some.call(e.touches, function (t) { return t.identifier === dodir; })) return; // drugi prst ne smeta
      dodir = e.changedTouches[0].identifier;
      uhvati(e.changedTouches[0].clientX);
    }, { passive: false });
    kliz.addEventListener('touchmove', function (e) {
      if (e.cancelable) e.preventDefault();
      var t = moj(e);
      if (t) stavi1(t.clientX);
    }, { passive: false });
    ['touchend', 'touchcancel'].forEach(function (d) { kliz.addEventListener(d, function (e) { if (!moj(e)) return; dodir = null; pusti(); }); });
    // miš i olovka
    kliz.addEventListener('pointerdown', function (e) {
      if (e.button || (IMA_DODIR && e.pointerType === 'touch')) return;
      try { kliz.setPointerCapture(e.pointerId); } catch (x) { /* bez hvatanja */ }
      uhvati(e.clientX);
      e.preventDefault();
      kliz.focus({ preventScroll: true });
    });
    kliz.addEventListener('pointermove', function (e) { if (drzi && dodir === null) stavi1(e.clientX); });
    ['pointerup', 'pointercancel'].forEach(function (d) { kliz.addEventListener(d, function () { if (drzi && dodir === null) pusti(); }); });
    // što se radi na traci ne ide dalje; povlačenje po njoj ne pomiče ni stranicu oko primjera (nazivi i izgledi se listaju)
    ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click', 'wheel'].forEach(function (d) { traka.addEventListener(d, function (e) { e.stopPropagation(); }); });
    traka.addEventListener('touchmove', function (e) { if (e.cancelable && !e.target.closest('.st-imena,.st-izgledi')) e.preventDefault(); }, { passive: false });
    // okvir oko klizača samo kad se radi tipkovnicom
    K.addEventListener('keydown', function () { traka.classList.add('tipke'); }, true);
    traka.addEventListener('pointerdown', function () { traka.classList.remove('tipke'); }, true);
    kliz.addEventListener('keydown', function (e) {
      var o = PO[odabrano], s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key], n = {};
      if (e.key === 'Home') n[odabrano] = o.min; else if (e.key === 'End') n[odabrano] = o.max; else if (s) n[odabrano] = V[odabrano] + s * o.kor; else return;
      e.preventDefault();
      oznaciIzgled(null);
      postavi(n);
      nacrtajKlizac();
    });
  }
  // sklopljena traka: ostane tanak redak, a aplikacija glatko dobije to mjesto
  var T = window.__traka, vis = 0;
  function visina(malo) {
    traka.classList.add('vodi');
    traka.classList.toggle('malo', malo);
    javi.classList.remove('tu');
    glava.inert = malo;
    traka.querySelector('.st-red').inert = malo;
    cancelAnimationFrame(vis);
    var od = T.h, doK = malo ? T.mala : T.puna, pros = 0, zadnje = 0;
    (function ide(t) {
      // (sličica koja kasni ne preskače put)
      if (t && zadnje) pros += Math.min(34, t - zadnje);
      zadnje = t;
      var k = MIRNO ? 1 : Math.min(1, pros / 560);
      var e = k * k * (3 - 2 * k);
      T.h = od + (doK - od) * e;
      stavi('--traka', T.h.toFixed(1) + 'px');
      if (window.visualViewport) window.visualViewport.dispatchEvent(new Event('resize'));
      window.dispatchEvent(new Event('resize'));
      if (k < 1) vis = requestAnimationFrame(ide); else plutanje.pregled(200);
    })(0);
  }
  function kazi(t) {
    javi.firstChild.textContent = t;
    javi.classList.add('tu');
    clearTimeout(javi.t);
    javi.t = setTimeout(function () { javi.classList.remove('tu'); }, 2600);
  }

  // ——— spremljeni izgledi ———
  var LISTA = [];
  var aktivan = null;
  var baz = null; // zbirka u bazi artefakta
  var stanje = 'ucitava';
  function oznaciIzgled(id) {
    if (aktivan === id) return;
    aktivan = id;
    crtajIzglede();
  }
  function crtajIzglede() {
    if (!izgledi) return;
    var x = izgledi.scrollLeft;
    izgledi.textContent = '';
    var g = function (razred, tekst, f, boja, oznaka) {
      var o = h('div', 'st-izg' + (razred ? ' ' + razred : ''));
      var b = h('button');
      b.type = 'button';
      if (boja) { var t = h('i'); t.style.background = boja; b.appendChild(t); }
      b.appendChild(document.createTextNode(tekst));
      if (oznaka) b.setAttribute('aria-label', oznaka);
      b.addEventListener('click', f);
      o.appendChild(b);
      izgledi.appendChild(o);
      return o;
    };
    g('st-spremi', 'Spremi ovaj izgled', spremi);
    g(aktivan === 'zadano' ? 'on' : '', 'Kao sada', function () { oznaciIzgled('zadano'); postavi(ZADANO, true); }, '#F0C27B', 'Izgled kakav je sada u aplikaciji');
    LISTA.forEach(function (p) {
      var v = p.v || {};
      var o = g(aktivan === p.id ? 'on' : '', p.ime, function () { oznaciIzgled(p.id); postavi(Object.assign({}, ZADANO, v), true); }, hsl(+v.boja || 0, +v.jac || 0, +v.svj || 50));
      if (aktivan === p.id) {
        // (kad spremljeno ostane samo u ovom pregledniku, izgled se može poslati kao tekst)
        if (stanje === 'lokalno') {
          var kop = h('button', 'st-kanta', 'Kopiraj');
          kop.type = 'button';
          kop.setAttribute('aria-label', 'Kopiraj ' + p.ime);
          kop.addEventListener('click', function () { kopiraj(p); });
          o.appendChild(kop);
        }
        var k = h('button', 'st-kanta');
        k.type = 'button';
        k.setAttribute('aria-label', 'Obriši ' + p.ime);
        k.textContent = 'Obriši';
        k.addEventListener('click', function () {
          if (k.dataset.sigurno) return obrisi(p);
          k.dataset.sigurno = '1';
          k.textContent = 'Sigurno?';
          setTimeout(function () { if (k.isConnected) { delete k.dataset.sigurno; k.textContent = 'Obriši'; } }, 3500);
        });
        o.appendChild(k);
      }
    });
    izgledi.scrollLeft = x;
  }
