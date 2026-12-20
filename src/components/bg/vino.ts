// Pozadina otvorenog vina (stranica vina, analiza): velika čaša baš tog vina, kako je opisano u analizi – boja,
// obojenost, bistroća, rubna nijansa, suze, mjehurići i pjena (vidi logic/wineLook.ts). Kad se promijeni odgovor
// (ili prosjek analiza), čaša se glatko prelije u novi izgled; u analizi vino raste s brojem odgovora. Vino prati
// nagib i pokret mobitela (zavrti se kao čaša u ruci), a svakih desetak sekundi se samo lagano zavrti, da se vide
// suze kakve piše u analizi. Iza čaše je tamna podloga s blagim sjajem u boji vina.
import type { WineType } from '../../data/form';
import { readAccel, readFullRoll, readFullRollRaw, readRollRate } from '../../logic/tilt';
import type { WineLook } from '../../logic/wineLook';
import { accentRgba, RGB, Scene } from './common';
import { drawGlass, drawWine, GlassKind, glassShape, inWine, makeWine, setLevel, setTears, stepWine } from './wine';

const KIND: Record<WineType, GlassKind> = { crno: 'bordeaux', bijelo: 'bijelo', rose: 'bijelo', pjenusavo: 'flute', desertno: 'desert' };
// puna mjera vina: oko tri četvrtine posude (nikad do ruba)
const FULL = 0.72;

const hex = (s: string): RGB => {
  const m = /^#?([0-9a-f]{6})$/i.exec(s.trim());
  if (!m) return [122, 31, 43];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const css = (c: RGB, a: number) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a.toFixed(3)})`;
const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const HAZE: RGB = [214, 204, 196];

export function vinoScene(w: number, h: number, look: { current: WineLook }): Scene {
  const kind = KIND[look.current.type] || 'bordeaux';
  const sh = glassShape(kind);
  // čaša u sredini zaslona, oko dvije trećine visine
  const tall = sh.sl + sh.bh + 8;
  const S = Math.min((w * 0.8) / (2 * sh.mw), (h * 0.66) / tall);
  const fx = w / 2;
  const fy = h / 2 + (tall * S) / 2;
  let level = FULL * look.current.fill;
  const wine = makeWine(sh, level);
  setTears(wine, look.current.tears);
  // izgled koji se glatko približava traženom
  let col = hex(look.current.colour);
  let rim: RGB = look.current.rim ? hex(look.current.rim) : mixc(col, [255, 255, 255], 0.35);
  let depth = look.current.depth;
  let haze = look.current.haze;
  let foam = look.current.foam;
  const bubbles: { x: number; y: number; ph: number }[] = [];
  // sama vrtnja: svakih 11–16 s lagano zavrti čašu ~2,4 s
  let nextSwirl = 3 + Math.random() * 3;
  let swirlT = -1;
  // podloga: tamna, s blagim sjajem u boji vina iza čaše
  const base = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, css(mixc(col, [12, 6, 10], 0.86), 1));
    bg.addColorStop(1, css(mixc(col, [8, 4, 6], 0.92), 1));
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const r = Math.max(w, h) * 0.55;
    const gl = g.createRadialGradient(fx, h * 0.46, 10, fx, h * 0.46, r);
    gl.addColorStop(0, css(col, 0.16 + 0.1 * depth));
    gl.addColorStop(0.55, css(col, 0.05));
    gl.addColorStop(1, css(col, 0));
    g.fillStyle = gl;
    g.fillRect(0, 0, w, h);
  };
  return {
    draw(g, _w, _h, t, _tilt, dt) {
      const L = look.current;
      // izgled se prelije u novi (pola sekunde), vino dolijeva ili odlijeva (~1 s)
      const k = dt > 0 ? 1 - Math.exp(-dt / 0.5) : 1;
      col = mixc(col, hex(L.colour), k);
      rim = mixc(rim, L.rim ? hex(L.rim) : mixc(hex(L.colour), [255, 255, 255], 0.35), k);
      depth += (L.depth - depth) * k;
      haze += (L.haze - haze) * k;
      foam += (L.foam - foam) * k;
      const want = FULL * L.fill;
      if (Math.abs(want - level) > 0.001) {
        level += (want - level) * (dt > 0 ? 1 - Math.exp(-dt / 0.9) : 1);
        setLevel(wine, level);
      }
      setTears(wine, L.tears);
      base(g);
      // pokret: nagib, ubrzanje mobitela i povremena sama vrtnja
      const acc = readAccel();
      let ax = acc.x;
      let az = acc.z;
      nextSwirl -= dt;
      if (nextSwirl <= 0 && swirlT < 0) swirlT = 0;
      if (swirlT >= 0) {
        swirlT += dt;
        const env = Math.sin(Math.min(1, swirlT / 2.4) * Math.PI);
        const om = 2 * Math.PI * 1.25;
        ax += 2.6 * env * Math.cos(om * swirlT);
        az += 2.6 * env * Math.sin(om * swirlT);
        if (swirlT > 2.4) {
          swirlT = -1;
          nextSwirl = 11 + Math.random() * 5;
        }
      }
      const roll = (readFullRoll() * Math.PI) / 180;
      const raw = (readFullRollRaw() * Math.PI) / 180;
      const rate = (readRollRate() * Math.PI) / 180;
      const sub = Math.max(1, Math.ceil(dt / 0.017));
      for (let q = 0; q < sub; q++) stepWine(wine, roll, dt / sub, 1.2, 0, rate, raw, ax, az);
      // vino: tamnije i punije što je obojenije, mliječnije što je mutnije
      const body = mixc(mixc(col, [0, 0, 0], 0.28 * depth), HAZE, haze * 0.75);
      const fill = css(body, 0.5 + 0.42 * depth);
      const edge = foam > 0.05 ? css([255, 250, 236], 0.55 + 0.35 * foam) : css(rim, 0.9);
      g.save();
      g.translate(fx, fy);
      g.scale(S, S);
      drawWine(g, wine, fill, edge, t, 0.5, S, 1.2 + 4.5 * foam);
      // mjehurići (pjenušac): s dna prema stvarnom gore
      if (L.bubbles) {
        if (dt > 0 && Math.random() < dt * L.bubbles.rate) bubbles.push({ x: (Math.random() - 0.5) * sh.mw * 0.5, y: sh.bowlY - 3, ph: Math.random() * 6 });
        g.strokeStyle = 'rgba(255,246,220,.75)';
        g.lineWidth = 0.9 / S;
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.x += (-wine.gx * 42 + Math.sin(t * 6 + b.ph) * 2.4) * dt;
          b.y += -wine.gy * 42 * dt;
          if (!inWine(wine, b.x, b.y)) {
            bubbles.splice(i, 1);
            continue;
          }
          g.beginPath();
          g.arc(b.x, b.y, L.bubbles.size * (1.4 / Math.max(0.6, S)), 0, Math.PI * 2);
          g.stroke();
        }
      } else bubbles.length = 0;
      // čaša: jasan obrub (naglašeno, ali iza teksta)
      drawGlass(g, sh, 0.62, S);
      g.restore();
      // tanka zlatna crta okvira, kao na ostalim pozadinama
      g.strokeStyle = accentRgba(0.16);
      g.lineWidth = 1;
      g.strokeRect(10, 10, w - 20, h - 20);
    },
  };
}
