  // ——— plutanje: sve što se može odabrati lagano pluta, svaki element svojim ritmom ———
  // Pomak je najviše zadani postotak veličine elementa (i najviše 9 px), a uz to nikad toliko da dodirne susjeda, rub
  // zaslona ili rub popisa u kojem je. Kreće iz mirovanja (nema skoka) i svaka promjena granice je postupna.
  var plutanje = (function () {
    var IZBOR = '[role=button],[role=tab],[role=radio],[role=checkbox],[role=switch],[role=link],a[href],input,textarea';
    var SVE = '[data-p],' + IZBOR;
    // dijelovi kojima klizač „Veličina elemenata” mijenja mjerilo (pomak se tada računa u njihovu mjerilu)
    var ZUM = '[data-f="1"],[data-f="2"],[data-f="3"],[data-f="a"],[data-f="b"],[data-z]';
    var korijen = null, oko = null;
    var ST = new Map(); // element → stanje plutanja
    var radi = 0, bilo = 0, faza = 0, ceka = 0, zadnji = 0;
    var lomi = new WeakMap(); // element → roditelji koji režu sadržaj

    function novo(el) {
      var r = Math.random;
      var smjer = function () { return r() < 0.5 ? -1 : 1; };
      return {
        el: el, x: 0, y: 0, ax: 0, ay: 0, cx: 0, cy: 0, vidi: false, udio: 0.72 + r() * 0.28,
        // dva spora vala po osi: glavni 9–17 s, sitniji 5–9 s
        wx: (smjer() * 2 * Math.PI) / (9 + r() * 8), wy: (smjer() * 2 * Math.PI) / (9 + r() * 8),
        vx: (smjer() * 2 * Math.PI) / (5 + r() * 4), vy: (smjer() * 2 * Math.PI) / (5 + r() * 4),
        px: r() * 6.283, py: r() * 6.283, qx: r() * 6.283, qy: r() * 6.283
      };
    }
    // jedinice koje plutaju: najvanjskiji odabirivi element ili dio označen kao cjelina (data-p)
    function jedinice() {
      var nadene = new Set();
      var svi = korijen.querySelectorAll(SVE);
      for (var i = 0; i < svi.length; i++) {
        var el = svi[i];
        if (!el.hasAttribute('data-p') && el.querySelector('[data-p]')) continue;
        var nad = false;
        for (var p = el.parentElement; p && p !== korijen; p = p.parentElement) if (nadene.has(p)) { nad = true; break; }
        if (!nad) nadene.add(el);
      }
      return nadene;
    }
    function rezaci(el) {
      var l = lomi.get(el);
      if (l) return l;
      l = [];
      var hvata = getComputedStyle(el).scrollSnapAlign; // kotačić hvata sredinu stavke, a stranice koje se listaju njezin početak
      for (var p = el.parentElement; p && p !== korijen; p = p.parentElement) {
        var c = getComputedStyle(p);
        if (c.scrollSnapType && c.scrollSnapType !== 'none' && c.scrollSnapType.indexOf('x') === 0 && c.overflowX !== 'visible' && hvata.indexOf('center') >= 0) l.kotac = true;
        if (c.scrollSnapAlign && c.scrollSnapAlign !== 'none') hvata = c.scrollSnapAlign;
        var ox = c.overflowX, oy = c.overflowY;
        if (ox !== 'visible' || oy !== 'visible') l.push({ el: p, x: ox === 'hidden' || ox === 'clip', y: oy === 'hidden' || oy === 'clip', sx: ox === 'auto' || ox === 'scroll', sy: oy === 'auto' || oy === 'scroll' });
      }
      lomi.set(el, l);
      return l;
    }
    // tekst je širok koliko slova, a ne koliko redak u kojem stoji
    var domet = document.createRange();
    function slova(el) {
      if (!el.firstChild) return el.getBoundingClientRect();
      domet.selectNodeContents(el);
      return domet.getBoundingClientRect();
    }
    // vidljivi okvir: uokvireni element ili unija onoga što se u njemu crta (gumb bez okvira ima veću površinu za dodir)
    function okvir(el) {
      var r = el.getBoundingClientRect();
      if (el.hasAttribute('data-f') || el.hasAttribute('data-z') || /^(INPUT|TEXTAREA)$/.test(el.tagName)) return r;
      var d = el.querySelectorAll('svg,img,canvas,[dir=auto],[data-f]');
      if (!d.length) return r;
      var q = null;
      for (var i = 0; i < d.length && i < 40; i++) {
        var b = d[i].getAttribute('dir') === 'auto' ? slova(d[i]) : d[i].getBoundingClientRect();
        if (b.width < 2 || b.height < 2) continue;
        if (!q) q = { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
        else { q.left = Math.min(q.left, b.left); q.top = Math.min(q.top, b.top); q.right = Math.max(q.right, b.right); q.bottom = Math.max(q.bottom, b.bottom); }
      }
      if (!q) return r;
      // (crtež smije biti veći od gumba – npr. kapljice oko čaša – ali računa se samo do ruba gumba)
      return { left: Math.max(q.left, r.left), top: Math.max(q.top, r.top), right: Math.min(q.right, r.right), bottom: Math.min(q.bottom, r.bottom) };
    }
    // granice: koliko se svaki element smije pomaknuti
    function izmjeri() {
      ceka = 0;
      zadnji = performance.now();
      if (!korijen || !oko) return;
      var jed = jedinice();
      ST.forEach(function (s, el) { if (!jed.has(el) || !el.isConnected) ukloni(el, s); });
      var W = korijen.clientWidth, H = korijen.clientHeight, k0 = korijen.getBoundingClientRect();
      var lijevo = Math.max(k0.left, k0.left + (W - 480) / 2), desno = Math.min(k0.right, lijevo + 480);
      var popis = [];
      jed.forEach(function (el) {
        var s = ST.get(el);
        if (!s) { s = novo(el); ST.set(el, s); oko.observe(el); }
        var r = okvir(el);
        s.z = !!el.closest(ZUM);
        if (r.right - r.left < 4 || r.bottom < k0.top - 60 || r.top > k0.top + H + 60 || r.right < lijevo - 40 || r.left > desno + 40) { s.cx = s.cy = 0; return; }
        popis.push({ s: s, el: el, l: r.left - s.x, r: r.right - s.x, t: r.top - s.y, b: r.bottom - s.y, pluta: true });
      });
      var n = popis.length;
      // tekst i crteži koji miruju, a stoje blizu
      var mir = korijen.querySelectorAll('[dir=auto]');
      for (var i = 0; i < mir.length; i++) {
        var m = mir[i], u = false;
        for (var p = m; p && p !== korijen; p = p.parentElement) if (jed.has(p)) { u = true; break; }
        if (u) continue;
        var q = slova(m);
        if (q.width < 2 || q.bottom < k0.top - 20 || q.top > k0.top + H + 20 || q.right < lijevo || q.left > desno) continue;
        popis.push({ l: q.left, r: q.right, t: q.top, b: q.bottom, pluta: false });
      }
      var snaga = P.plut / 100;
      for (i = 0; i < n; i++) {
        var a = popis[i], s = a.s;
        var rez = rezaci(a.el);
        if (rez.kotac || a.el.hasAttribute('data-mir') || a.el.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) { s.cx = s.cy = 0; continue; }
        var vel = Math.max(a.r - a.l, a.b - a.t);
        var A = Math.min(9, vel * snaga * s.udio);
        var gx = Math.min(A, a.l - lijevo - 1, desno - a.r - 1), gy = Math.min(A, a.t - k0.top - 1, k0.top + H - a.b - 1);
        for (var j = 0; j < rez.length; j++) {
          var e = rez[j], c = e.r || e.el.getBoundingClientRect();
          if (e.x) gx = Math.min(gx, a.l - c.left - 0.5, c.right - a.r - 0.5);
          if (e.y) gy = Math.min(gy, a.t - c.top - 0.5, c.bottom - a.b - 0.5);
          // na početku i na kraju onoga što se lista nema kamo: preko ruba bi bio odrezan
          if (e.sx) { var pl = c.left - e.el.scrollLeft; gx = Math.min(gx, a.l - pl - 0.5, pl + Math.max(e.el.scrollWidth, e.el.clientWidth) - a.r - 0.5); }
          if (e.sy) { var pt = c.top - e.el.scrollTop; gy = Math.min(gy, a.t - pt - 0.5, pt + Math.max(e.el.scrollHeight, e.el.clientHeight) - a.b - 0.5); }
        }
        for (j = 0; j < popis.length; j++) {
          if (j === i) continue;
          var o = popis[j];
          if (o.l - a.r > 20 || a.l - o.r > 20 || o.t - a.b > 20 || a.t - o.b > 20) continue;
          var dx = Math.max(o.l - a.r, a.l - o.r), dy = Math.max(o.t - a.b, a.t - o.b);
          if (dx < -2 && dy < -2) continue; // već su jedno preko drugoga (tako je složeno)
          var dio = o.pluta ? 0.5 : 1;
          if (dx >= dy) gx = Math.min(gx, (dx - 1) * dio);
          else gy = Math.min(gy, (dy - 1) * dio);
        }
        s.cx = Math.max(0, gx);
        s.cy = Math.max(0, gy);
      }
      kreni();
    }
    function ukloni(el, s) {
      oko.unobserve(el);
      ST.delete(el);
      if (el.isConnected) { el.style.translate = ''; el.style.willChange = ''; }
      s.x = s.y = 0;
    }
    function korakP(t) {
      radi = 0;
      var dt = bilo ? Math.min(0.05, (t - bilo) / 1000) : 0.016;
      bilo = t;
      faza += dt * (P.brz / 100);
      var ka = 1 - Math.exp(-dt / 0.8), zivo = false, z = P.vel / 100;
      ST.forEach(function (s, el) {
        if (!s.vidi) return;
        s.ax += (s.cx - s.ax) * ka;
        s.ay += (s.cy - s.ay) * ka;
        if (s.ax < 0.02 && s.ay < 0.02) {
          if (s.x || s.y) { s.x = s.y = 0; el.style.translate = ''; el.style.willChange = ''; }
          if (s.cx > 0.05 || s.cy > 0.05) zivo = true;
          return;
        }
        zivo = true;
        var x = s.ax * (0.7 * Math.sin(faza * s.wx + s.px) + 0.3 * Math.sin(faza * s.vx + s.qx));
        var y = s.ay * (0.7 * Math.sin(faza * s.wy + s.py) + 0.3 * Math.sin(faza * s.vy + s.qy));
        if (!s.x && !s.y) el.style.willChange = 'translate';
        s.x = x || 0.001;
        s.y = y;
        var m = s.z ? z : 1;
        el.style.translate = (x / m).toFixed(2) + 'px ' + (y / m).toFixed(2) + 'px';
      });
      if (B && B.naPomak) B.naPomak(t); // traka lekcija: kapljica ide točno sa svojim nazivom
      if (zivo) radi = requestAnimationFrame(korakP);
      else bilo = 0;
    }
    function kreni() { if (!radi && !MIRNO) radi = requestAnimationFrame(korakP); }
    function pregled(ms) { if (!ceka) ceka = setTimeout(izmjeri, ms || 150); }
    function start() {
      korijen = document.getElementById('root');
      if (MIRNO) return;
      oko = new IntersectionObserver(function (l) {
        var novi = false;
        l.forEach(function (e) {
          var s = ST.get(e.target);
          if (!s) return;
          if (e.isIntersecting && !s.vidi) novi = true;
          s.vidi = e.isIntersecting;
        });
        if (novi) pregled(60);
      }, { rootMargin: '40px' });
      new MutationObserver(function () { pregled(160); }).observe(korijen, { childList: true, subtree: true });
      ['focusin', 'focusout'].forEach(function (d) { korijen.addEventListener(d, function () { pregled(30); }); });
      // (raspored se zna promijeniti i bez novih elemenata, npr. kad se nešto rastvori)
      setInterval(function () { if (!document.hidden && P.plut > 0.01 && performance.now() - zadnji > 900) izmjeri(); }, 1000);
      izmjeri();
    }
    // koliko je element upravo otplutao (u svojem mjerilu)
    function pomak(el) {
      var s = ST.get(el), m = s && s.z ? P.vel / 100 : 1;
      return s && (s.x || s.y) ? [s.x / m, s.y / m] : null;
    }
    return { start: start, pomak: pomak, kreni: function () { izmjeri(); }, pregled: function (ms) { if (korijen) pregled(ms); }, stanje: ST, izmjeri: izmjeri };
  })();
