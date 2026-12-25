// Dira li svijetli obrub (savjeti, vodič) ono što obgrli? Mjeri najmanji razmak obruba od gumba s obrubom i od slova u
// osvijetljenom dijelu `at`. Koriste ga vodic.js i savjeti.js (p.addInitScript); vraća popis onoga što je preblizu.
module.exports = () => {
  window.__obrub = (z, at, min = 2) => {
    const g = z.querySelector('[data-svjetlo="sjaj"] path');
    if (!g || !g.getAttribute('d')) return [];
    const o = g.ownerSVGElement.getBoundingClientRect(), len = g.getTotalLength(), n = Math.ceil(len / 2);
    const pts = Array.from({ length: n }, (_, i) => { const q = g.getPointAtLength((len * i) / n); return [q.x + o.left, q.y + o.top]; });
    const [L, R] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))], [T, B] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
    // razmak točke od okvira zaobljenih kutova (unutra je negativan)
    const away = (b, r) => {
      const cx = (b.l + b.r) / 2, cy = (b.t + b.b) / 2, hw = (b.r - b.l) / 2 - r, hh = (b.b - b.t) / 2 - r;
      return Math.min(...pts.map(([x, y]) => { const dx = Math.abs(x - cx) - hw, dy = Math.abs(y - cy) - hh; return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r; }));
    };
    const inside = (b) => b.r - b.l > 2 && b.b - b.t > 2 && b.l > L - 3 && b.r < R + 3 && b.t > T - 3 && b.b < B + 3;
    const bad = [];
    const see = (what, b, r) => { if (!inside(b)) return; const d = away(b, r); if (d < min) bad.push(`${what} ${d.toFixed(1)} px`); };
    for (const el of document.querySelectorAll(`[data-savjet="${at}"]`)) {
      if (el.closest('[inert]')) continue;
      for (const e of [el, ...el.querySelectorAll('[role="button"], [role="tab"]')]) {
        const cs = getComputedStyle(e), q = e.getBoundingClientRect();
        if (e.matches('[role="button"], [role="tab"]') && parseFloat(cs.borderTopWidth) > 0.4) see('gumb „' + e.innerText.trim().slice(0, 14) + '”', { l: q.left, r: q.right, t: q.top, b: q.bottom }, Math.min(q.height / 2, parseFloat(cs.borderTopLeftRadius) || 0));
      }
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
      while (w.nextNode()) {
        if (!w.currentNode.nodeValue.trim() || w.currentNode.parentElement.closest('[aria-hidden="true"]')) continue;
        range.selectNodeContents(w.currentNode);
        // (slova bez praznog prostora retka iznad i ispod)
        for (const q of range.getClientRects()) see('slova „' + w.currentNode.nodeValue.trim().slice(0, 14) + '”', { l: q.left, r: q.right, t: q.top + q.height * 0.24, b: q.bottom - q.height * 0.2 }, 3);
      }
    }
    return [...new Set(bad)];
  };
};
