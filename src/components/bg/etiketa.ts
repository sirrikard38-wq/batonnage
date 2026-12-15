// Analiza: tamna, zrnata vinska etiketa sa živom zlatnom lozom.
// Loza raste uz rubove i dvaput prelazi zaslon; dok se popis pomiče, njezini čvorovi i listovi glatko se
// izmiču slovima i provlače između redaka. Ako nema kamo (ili se pomiče prebrzo), smiju prijeći preko teksta,
// ali tada izblijede da slova ostanu čitljiva. Listovi trepere, a lozom povremeno proputuje zlatni odsjaj.
import { layer, rgba, rnd, RGB, Scene, TextBox } from './common';

type Node = { ax: number; ay: number; x: number; y: number; leaf: number; side: number; ph: number; covered: number };
type Vine = { nodes: Node[]; start: number };

const BAND = 48;
/** Pravokutnici teksta po vodoravnim trakama, da svaki čvor gleda samo tekst u svojoj blizini. */
function binBoxes(boxes: TextBox[], h: number): TextBox[][] {
  const bands: TextBox[][] = Array.from({ length: Math.ceil(h / BAND) + 2 }, () => []);
  for (const b of boxes) {
    const i0 = Math.max(0, Math.floor(b.t / BAND));
    const i1 = Math.min(bands.length - 1, Math.floor(b.b / BAND));
    for (let i = i0; i <= i1; i++) bands[i].push(b);
  }
  return bands;
}
function near(bands: TextBox[][], y: number, R: number): TextBox[] {
  const i0 = Math.max(0, Math.floor((y - R) / BAND));
  const i1 = Math.min(bands.length - 1, Math.floor((y + R) / BAND));
  if (i0 === i1) return bands[i0] || [];
  const out: TextBox[] = [];
  for (let i = i0; i <= i1; i++) for (const b of bands[i]) out.push(b);
  return out;
}
/** Ako točka (polumjera R) pada na tekst, najkraći izlaz van; inače null. */
function pushOut(x: number, y: number, R: number, boxes: TextBox[]): [number, number] | null {
  for (const b of boxes) {
    if (x < b.l - R || x > b.r + R || y < b.t - R || y > b.b + R) continue;
    const left = b.l - R - x;
    const right = b.r + R - x;
    const up = b.t - R - y;
    const down = b.b + R - y;
    const mx = Math.abs(left) < Math.abs(right) ? left : right;
    const my = Math.abs(up) < Math.abs(down) ? up : down;
    return Math.abs(mx) < Math.abs(my) ? [x + mx, y] : [x, y + my];
  }
  return null;
}

/** Točka na glatkoj krivulji kroz čvorove (Catmull-Rom), za u od 0 do broja čvorova − 1. */
function at(ns: Node[], u: number): [number, number, number] {
  const i = Math.max(0, Math.min(ns.length - 2, Math.floor(u)));
  const f = Math.min(1, u - i);
  const p0 = ns[Math.max(0, i - 1)];
  const p1 = ns[i];
  const p2 = ns[i + 1];
  const p3 = ns[Math.min(ns.length - 1, i + 2)];
  const c = (a: number, b: number, cc: number, d: number) => {
    const t2 = f * f;
    const t3 = t2 * f;
    return 0.5 * (2 * b + (-a + cc) * f + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
  };
  const x = c(p0.x, p1.x, p2.x, p3.x);
  const y = c(p0.y, p1.y, p2.y, p3.y);
  const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
  return [x, y, ang];
}

export function etiketa(w: number, h: number, dpr: number, colour: { current: RGB }, texts: () => TextBox[]): Scene {
  const r = rnd(11);
  const [grain, gg] = layer(w, h, dpr);
  for (let k = 0; k < w * h * 0.08; k++) {
    gg.fillStyle = `rgba(255,255,255,${r() * 0.03})`;
    gg.fillRect(r() * w, r() * h, 1, 1);
  }
  // podloga je tamnija nego prije, da slova više dođu do izražaja; crta se jednom po boji vina
  const [base, bg] = layer(w, h, dpr);
  let baseKey = '';
  const paintBase = (c: RGB) => {
    const grd = bg.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, rgba(c, 1, 0.34));
    grd.addColorStop(1, rgba(c, 1, 0.17));
    bg.fillStyle = grd;
    bg.fillRect(0, 0, w, h);
    bg.drawImage(grain, 0, 0, w, h);
    bg.strokeStyle = 'rgba(240,194,123,.26)';
    bg.lineWidth = 1;
    bg.strokeRect(10, 10, w - 20, h - 20);
    bg.strokeRect(14, 14, w - 28, h - 28);
  };

  // loze: uz lijevi i desni rub odozgo prema dolje i dvije koje prelaze zaslon (provlače se između redaka)
  const vines: Vine[] = [];
  const make = (pts: [number, number][], start: number) =>
    vines.push({ nodes: pts.map(([x, y], i) => ({ ax: x, ay: y, x, y, leaf: i % 2 ? 9 + r() * 6 : 0, side: i % 4 < 2 ? 1 : -1, ph: r() * 6.28, covered: 0 })), start });
  const step = 44;
  const left: [number, number][] = [];
  for (let y = 22; y < h - 8; y += step) left.push([17 + 8 * Math.sin(y * 0.03), y]);
  const right: [number, number][] = [];
  for (let y = 40; y < h - 8; y += step) right.push([w - 17 - 8 * Math.sin(y * 0.033 + 1), y]);
  const cross = (y0: number, y1: number, flip: boolean) => {
    const a: [number, number][] = [];
    for (let x = 22; x < w - 12; x += 38) {
      const k = (x - 22) / Math.max(1, w - 34);
      a.push([flip ? w - x : x, y0 + (y1 - y0) * k + 14 * Math.sin(k * 6.3)]);
    }
    return a;
  };
  make(left, 0);
  make(right, 0.35);
  make(cross(h * 0.31, h * 0.37, false), 0.8);
  make(cross(h * 0.66, h * 0.6, true), 1.2);
  const [sheen, shg] = layer(160, 8, 1);
  const shGrad = shg.createLinearGradient(0, 0, 160, 0);
  shGrad.addColorStop(0, 'rgba(255,230,180,0)');
  shGrad.addColorStop(0.5, 'rgba(255,230,180,.07)');
  shGrad.addColorStop(1, 'rgba(255,230,180,0)');
  shg.fillStyle = shGrad;
  shg.fillRect(0, 0, 160, 8);
  const GROW = 2.6; // sekunde: loza brzo izraste
  let age = 0;

  return {
    draw(g, _w, _h, t, tilt, dt) {
      age += dt;
      const key = colour.current.join(',');
      if (key !== baseKey) {
        baseKey = key;
        paintBase(colour.current);
      }
      g.drawImage(base, 0, 0, w, h);

      // čvorovi loze se glatko izmiču tekstu (oko 0,2 s), uz lagano disanje loze
      const bands = binBoxes(texts(), h);
      const k = 1 - Math.exp(-dt / 0.2);
      for (const v of vines)
        for (const n of v.nodes) {
          let tx = n.ax + Math.sin(t * 0.6 + n.ph) * 3;
          let ty = n.ay + Math.cos(t * 0.5 + n.ph) * 2;
          const R = (n.leaf || 3) + 7;
          for (let it = 0; it < 4; it++) {
            const out = pushOut(tx, ty, R, near(bands, ty, R + 40));
            if (!out) break;
            tx = out[0];
            ty = out[1];
          }
          const dx = tx - n.ax;
          const dy = ty - n.ay;
          const d = Math.hypot(dx, dy);
          if (d > 72) {
            tx = n.ax + (dx / d) * 72;
            ty = n.ay + (dy / d) * 72;
          }
          const hit = !!pushOut(tx, ty, R * 0.55, near(bands, ty, R + 40));
          n.x += (tx - n.x) * k;
          n.y += (ty - n.y) * k;
          n.covered += ((hit ? 1 : 0) - n.covered) * k;
        }

      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const v of vines) {
        const grow = Math.max(0, Math.min(1, (age - v.start) / GROW));
        if (grow <= 0) continue;
        const ns = v.nodes;
        const upto = grow * (ns.length - 1);
        // stabljika: jedan potez po razini prozirnosti (preko teksta je blijeđa)
        let lvl = -1;
        g.lineWidth = 1.5;
        for (let u = 0; u < upto; u += 0.25) {
          const u2 = Math.min(upto, u + 0.25);
          const cov = ns[Math.min(ns.length - 1, Math.round(u))].covered;
          const L = Math.round(cov * 3);
          const [x1, y1] = at(ns, u);
          if (L !== lvl) {
            if (lvl >= 0) g.stroke();
            lvl = L;
            g.strokeStyle = `rgba(240,194,123,${0.72 * (1 - 0.65 * (L / 3))})`;
            g.beginPath();
            g.moveTo(x1, y1);
          }
          const [x2, y2] = at(ns, u2);
          g.lineTo(x2, y2);
        }
        if (lvl >= 0) g.stroke();
        // listovi trepere na vjetru; svaki iskoči kad do njega dođe loza
        ns.forEach((n, i) => {
          if (!n.leaf || i > upto) return;
          const sc = Math.min(1, (upto - i) * 1.6 + 0.05);
          const [, , ang] = at(ns, Math.min(i, ns.length - 1.001));
          const a = ang + n.side * 1.15 + Math.sin(t * 1.8 + n.ph) * 0.22;
          const flip = 0.75 + 0.25 * Math.cos(t * 0.9 + n.ph * 2);
          const alpha = 1 - 0.65 * n.covered;
          const rr = n.leaf * sc;
          g.save();
          g.translate(n.x, n.y);
          g.rotate(a);
          g.scale(1, flip);
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(rr * 0.3, -rr * 0.9, rr * 1.2, -rr * 0.6, rr * 1.1, 0);
          g.bezierCurveTo(rr * 1.2, rr * 0.6, rr * 0.3, rr * 0.9, 0, 0);
          g.fillStyle = `rgba(240,194,123,${0.22 * alpha})`;
          g.fill();
          g.strokeStyle = `rgba(240,194,123,${0.8 * alpha})`;
          g.lineWidth = 1.1;
          g.stroke();
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(rr * 1.05, 0);
          g.stroke();
          g.restore();
        });
        // vitica (spirala) na svakom petom čvoru
        ns.forEach((n, i) => {
          if (i % 5 !== 3 || i > upto - 0.5) return;
          const alpha = 0.6 * (1 - 0.65 * n.covered);
          g.strokeStyle = `rgba(240,194,123,${alpha})`;
          g.lineWidth = 1;
          g.beginPath();
          for (let q = 0; q < 22; q++) {
            const a = q * 0.5 + n.ph;
            const rr = 7 - q * 0.28;
            const x = n.x - n.side * 8 + Math.cos(a) * rr;
            const y = n.y + Math.sin(a) * rr;
            if (q) g.lineTo(x, y);
            else g.moveTo(x, y);
          }
          g.stroke();
        });
        // zlatni odsjaj putuje lozom
        if (grow >= 1) {
          const u = ((t * 1.4 + v.start * 5) % (ns.length + 6)) - 3;
          if (u > 0 && u < ns.length - 1) {
            const [x, y] = at(ns, u);
            const cov = ns[Math.round(u)].covered;
            const rg = g.createRadialGradient(x, y, 0, x, y, 12);
            rg.addColorStop(0, `rgba(255,236,190,${0.55 * (1 - 0.7 * cov)})`);
            rg.addColorStop(1, 'rgba(255,236,190,0)');
            g.fillStyle = rg;
            g.fillRect(x - 12, y - 12, 24, 24);
          }
        }
      }
      // zlatni sjaj koji klizi s nagibom (unaprijed nacrtana traka)
      g.drawImage(sheen, w * (0.5 + tilt / 45) - 80, 0, 160, h);
    },
  };
}
