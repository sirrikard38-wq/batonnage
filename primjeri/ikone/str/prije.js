// Prije aplikacije: ona „vidi” zaslon bez donje trake, pa se sve u njoj samo posloži iznad nje. Uvod se preskače.
(function () {
  try { sessionStorage.setItem('bt-skip-intro', '1'); } catch (e) { /* bez spremišta uvod se vidi */ }
  var T = (window.__traka = { h: 124, puna: 124, mala: 48 });
  var vv = window.visualViewport;
  if (vv && window.VisualViewport) {
    var d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, 'height');
    if (d && d.get) Object.defineProperty(vv, 'height', { configurable: true, get: function () { return Math.max(160, d.get.call(vv) - T.h / (vv.scale || 1)); } });
  }
  var w = Object.getOwnPropertyDescriptor(window, 'innerHeight');
  if (w && w.get && w.configurable) Object.defineProperty(window, 'innerHeight', { configurable: true, get: function () { return Math.max(160, w.get.call(window) - T.h); } });
  // Ono što se radi na traci (dodir, listanje naziva, tipke) aplikacija ne vidi. Ona poteze prsta sluša na cijelom
  // prozoru, pa bi inače listanje naziva ujedno listalo kartice.
  var RADNJE = /^(touch|pointer|mouse|wheel|click|dblclick|contextmenu|key|drag)/;
  var naTraci = function (e) { var c = e.target; if (c && c.nodeType === 3) c = c.parentNode; return !!(c && c.closest && c.closest('#st')); };
  var omoti = new WeakMap();
  [window, document].forEach(function (gdje) {
    var dodaj = gdje.addEventListener, makni = gdje.removeEventListener;
    gdje.addEventListener = function (vrsta, f, o) {
      if (!f || !RADNJE.test(vrsta)) return dodaj.call(gdje, vrsta, f, o);
      var g = omoti.get(f);
      if (!g) omoti.set(f, (g = function (e) { if (!naTraci(e)) return typeof f === 'function' ? f.call(this, e) : f.handleEvent(e); }));
      return dodaj.call(gdje, vrsta, g, o);
    };
    gdje.removeEventListener = function (vrsta, f, o) { return makni.call(gdje, vrsta, (f && RADNJE.test(vrsta) && omoti.get(f)) || f, o); };
  });
})();
