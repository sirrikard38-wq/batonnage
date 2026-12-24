// Prije aplikacije: ona „vidi” zaslon bez donje trake, pa se sve u njoj samo posloži iznad klizača.
(function () {
  var T = (window.__traka = { h: 96 });
  var vv = window.visualViewport;
  if (vv && window.VisualViewport) {
    var d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, 'height');
    if (d && d.get) Object.defineProperty(vv, 'height', { configurable: true, get: function () { return Math.max(160, d.get.call(vv) - T.h / (vv.scale || 1)); } });
  }
  var w = Object.getOwnPropertyDescriptor(window, 'innerHeight');
  if (w && w.get && w.configurable) Object.defineProperty(window, 'innerHeight', { configurable: true, get: function () { return Math.max(160, w.get.call(window) - T.h); } });
})();
