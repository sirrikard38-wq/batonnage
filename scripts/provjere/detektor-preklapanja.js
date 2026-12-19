// Detektor preklapanja „sitnica” (ubacuje se u stranicu: await page.addScriptTag({ path: '.../detektor.js' }),
// zatim: const f = await page.evaluate(() => window.__preklapanja())). Vraća popis sumnjivih mjesta:
//  tekst-tekst  – dva različita natpisa se preklapaju (vidljivi, neprozirni)
//  svg-prekriven – SVG natpis prekriva crtež nacrtan POSLIJE njega (točno, po pikselima oblika: isPointInFill/Stroke)
//  svg-ispod     – SVG natpis leži preko crteža nacrtanog PRIJE njega (krivulja/kapljica ispod slova – teže čitljivo)
//  odrezan       – tekst izlazi iz roditelja koji reže (overflow) ili je skraćen (…)
//  izvan-zaslona – tekst ili crtež izlazi preko lijevog/desnog ruba zaslona (a nije u vodoravnom popisu za listanje)
// Svaki nalaz ima: vrsta, tekst, rect [x,y,w,h], drugo (s čim se preklapa), put (kratki opis mjesta u DOM-u).
(function () {
  const R = (q) => [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)];
  const inter = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const shown = (el) => {
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      if (e.hasAttribute && (e.hasAttribute('inert') || e.getAttribute('aria-hidden') === 'true' && e.tagName !== 'svg' && !e.closest('svg'))) return false;
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.15) return false;
    }
    return true;
  };
  const path = (el) => {
    const out = [];
    for (let e = el, i = 0; e && e !== document.body && i < 5; e = e.parentElement, i++) {
      const lab = e.getAttribute && (e.getAttribute('aria-label') || e.getAttribute('data-testid'));
      out.push(e.tagName.toLowerCase() + (lab ? `[${lab.slice(0, 24)}]` : ''));
    }
    return out.join(' < ');
  };
  const scroller = (el) => {
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1) return e;
    }
    return null;
  };
  const floating = (el) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.position === 'fixed' || s.position === 'sticky') return e;
    }
    return null;
  };
  // je li preklapanje sakriveno neprozirnom pozadinom plutajućeg sloja (traka, zaglavlje) u kojem je `el`
  const covered = (el, box) => {
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      const m = s.backgroundColor.match(/rgba?\(([^)]+)\)/);
      const a = m ? (m[1].split(',').length > 3 ? parseFloat(m[1].split(',')[3]) : 1) : 0;
      const blur = s.backdropFilter && s.backdropFilter !== 'none' || s.webkitBackdropFilter && s.webkitBackdropFilter !== 'none';
      if (a > 0.85 || blur) {
        const q = e.getBoundingClientRect();
        if (q.left <= box.left + 1 && q.right >= box.right - 1 && q.top <= box.top + 1 && q.bottom >= box.bottom - 1) return true;
      }
      if (s.position === 'fixed' || s.position === 'sticky') break;
    }
    return false;
  };
  window.__preklapanja = function (opts) {
    const o = opts || {};
    const vw = innerWidth, vh = innerHeight;
    const onScreen = (q) => q.width > 1 && q.height > 1 && q.bottom > 0 && q.top < vh && q.right > 0 && q.left < vw;
    const items = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode;
      const txt = n.textContent.replace(/\s+/g, ' ').trim();
      if (!txt) continue;
      const el = n.parentElement;
      if (!el || el.closest('svg') || el.closest('#bt-guard') && !o.guard) continue;
      if (!shown(el)) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      for (const q of rg.getClientRects()) if (onScreen(q)) items.push({ el, txt: txt.slice(0, 50), q, svg: false });
    }
    for (const t of document.querySelectorAll('svg text')) {
      const txt = (t.textContent || '').trim();
      if (!txt || !shown(t)) continue;
      const q = t.getBoundingClientRect();
      if (onScreen(q)) items.push({ el: t, txt: txt.slice(0, 50), q, svg: true });
    }
    const found = [];
    const seen = new Set();
    const add = (f) => {
      const k = f.vrsta + '|' + f.tekst + '|' + (f.drugo || '') + '|' + f.rect.join(',');
      if (seen.has(k)) return;
      seen.add(k);
      found.push(f);
    };
    // 1) tekst-tekst
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const ov = inter(a.q, b.q);
        const small = Math.min(a.q.width * a.q.height, b.q.width * b.q.height);
        if (ov < 0.12 * small || ov < 6) continue;
        // isti natpis gotovo na istom mjestu = namjerni slojevi (sjena, staklo, sjaj) – ne broji se
        if (a.txt === b.txt && Math.abs(a.q.left - b.q.left) < 4 && Math.abs(a.q.top - b.q.top) < 4) continue;
        const fa = floating(a.el), fb = floating(b.el);
        if (fa !== fb) {
          const box = { left: Math.max(a.q.left, b.q.left), right: Math.min(a.q.right, b.q.right), top: Math.max(a.q.top, b.q.top), bottom: Math.min(a.q.bottom, b.q.bottom) };
          if ((fa && covered(a.el, box)) || (fb && covered(b.el, box))) continue;
        }
        add({ plutajuce: !!(fa || fb) && fa !== fb, vrsta: 'tekst-tekst', tekst: a.txt, drugo: b.txt, rect: R(a.q), rect2: R(b.q), udio: +(ov / small).toFixed(2), put: path(a.el), put2: path(b.el) });
      }
    }
    // 2) SVG natpisi i oblici oko njih (po pikselima oblika)
    for (const it of items.filter((x) => x.svg)) {
      const t = it.el, svg = t.ownerSVGElement;
      if (!svg) continue;
      const all = [...svg.querySelectorAll('path, circle, ellipse, rect, polygon, polyline, line')];
      const order = [...svg.querySelectorAll('*')];
      const ti = order.indexOf(t);
      const q = it.q;
      // točke u „jezgri” slova (bez praznog ruba okvira)
      const pts = [];
      for (let ix = 1; ix <= 7; ix++) for (let iy = 1; iy <= 3; iy++) pts.push([q.left + (q.width * ix) / 8, q.top + q.height * (0.25 + 0.25 * iy) - q.height * 0.1]);
      for (const sh of all) {
        if (sh.closest('defs, clipPath, mask, pattern')) continue;
        if (!shown(sh)) continue;
        const s = getComputedStyle(sh);
        const fillOn = s.fill && s.fill !== 'none' && parseFloat(s.fillOpacity) > 0.25;
        const strokeOn = s.stroke && s.stroke !== 'none' && parseFloat(s.strokeOpacity) > 0.25 && parseFloat(s.strokeWidth) > 0.5;
        if (!fillOn && !strokeOn) continue;
        const sq = sh.getBoundingClientRect();
        if (!inter(sq, q)) continue;
        // pozadinski pravokutnik preko cijelog natpisa (ploča, pojas) – nije preklapanje
        if (sh.tagName === 'rect' && sq.left <= q.left + 1 && sq.right >= q.right - 1 && sq.top <= q.top + 1 && sq.bottom >= q.bottom - 1 && parseFloat(s.fillOpacity) * parseFloat(s.opacity || '1') < 0.35) continue;
        const m = sh.getScreenCTM && sh.getScreenCTM();
        if (!m) continue;
        const inv = m.inverse();
        let hits = 0;
        for (const [x, y] of pts) {
          const p = new DOMPoint(x, y).matrixTransform(inv);
          try {
            if ((fillOn && sh.isPointInFill(p)) || (strokeOn && sh.isPointInStroke(p))) hits++;
          } catch (e) { /* stariji preglednik */ }
        }
        if (hits >= 2) {
          const after = order.indexOf(sh) > ti;
          add({ vrsta: after ? 'svg-prekriven' : 'svg-ispod', tekst: it.txt, drugo: sh.tagName + (sh.getAttribute('d') ? ' d=' + sh.getAttribute('d').slice(0, 30) : ''), rect: R(q), pogodaka: hits + '/21', put: path(t) });
        }
      }
    }
    // 3) odrezan / skraćen tekst
    for (const it of items) {
      if (it.svg) continue;
      const el = it.el;
      const cs = getComputedStyle(el);
      if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) add({ vrsta: 'odrezan', tekst: it.txt, drugo: 'skraćeno s …', rect: R(it.q), put: path(el) });
      for (let e = el.parentElement, k = 0; e && e !== document.body && k < 6; e = e.parentElement, k++) {
        const s = getComputedStyle(e);
        if (s.overflow === 'visible' && s.overflowX === 'visible' && s.overflowY === 'visible') continue;
        if ((s.overflowX === 'auto' || s.overflowX === 'scroll' || s.overflowY === 'auto' || s.overflowY === 'scroll')) break;
        const p = e.getBoundingClientRect();
        if (it.q.right > p.right + 1.5 || it.q.left < p.left - 1.5 || it.q.bottom > p.bottom + 1.5 || it.q.top < p.top - 1.5) {
          // skrivena kopija (sasvim izvan) ili gotovo cijeli tekst unutra – nije vidljivo rezanje
          const frac = inter(it.q, p) / Math.max(1, it.q.width * it.q.height);
          if (frac > 0.1 && frac < 0.9) add({ vrsta: 'odrezan', tekst: it.txt, drugo: 'vidi se samo ' + Math.round(frac * 100) + ' % – reže ga ' + e.tagName.toLowerCase(), rect: R(it.q), roditelj: R(p), put: path(el) });
          break;
        }
      }
    }
    // 4) izvan zaslona (vodoravno), osim u popisima za listanje
    for (const it of items) {
      if ((it.q.right > vw + 1 || it.q.left < -1) && !scroller(it.el)) add({ vrsta: 'izvan-zaslona', tekst: it.txt, rect: R(it.q), put: path(it.el) });
    }
    for (const s of document.querySelectorAll('svg')) {
      if (!shown(s)) continue;
      const q = s.getBoundingClientRect();
      if (q.width < 8 || q.height < 8 || q.bottom < 0 || q.top > vh) continue;
      if ((q.right > vw + 1 || q.left < -1) && !scroller(s) && q.width < vw * 1.5) add({ vrsta: 'izvan-zaslona', tekst: '(svg ' + Math.round(q.width) + '×' + Math.round(q.height) + ')', rect: R(q), put: path(s) });
    }
    return found;
  };
})();
