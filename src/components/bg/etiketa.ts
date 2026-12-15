// Analiza: tamna, zrnata vinska etiketa, elegantna kao razglednica – zlatna loza samo u dva kuta.
// Život je spor i tih, da pozadina ostane pozadina: listići polako narastu, neko vrijeme stoje, pa
// izblijede ili se otkinu i lagano padnu; mali grozdići zrno po zrno narastu i nakon nekog vremena nestanu.
// Listić ili grozdić koji se nađe pod slovima izblijedi, da tekst ostane čitljiv.
import { layer, rgba, rnd, RGB, Scene, TextBox } from './common';

type Pt = [number, number];
type Life = { phase: 0 | 1 | 2 | 3 | 4; t: number; dur: number };
type Leaf = { x: number; y: number; a: number; r: number; life: Life; fall: { x: number; y: number; a: number; v: number } | null; cover: number };
type Bunch = { x: number; y: number; n: number; life: Life; cover: number };

// faze: 0 skriven, 1 raste, 2 stoji, 3 nestaje (blijedi), 4 pada
const GROW = 3.2;
const FADE = 2.6;
const FALL = 6;

/** Točka i smjer na krivulji loze (kubne Bezierove dionice). */
function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): [number, number, number] {
  const u = 1 - t;
  const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
  const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  return [x, y, Math.atan2(dy, dx)];
}
// loza kao prvi put: M0 0 C40 10 60 40 90 50 S150 60 170 100 S190 160 230 170
const SEGS: [Pt, Pt, Pt, Pt][] = [
  [[0, 0], [40, 10], [60, 40], [90, 50]],
  [[90, 50], [120, 60], [150, 60], [170, 100]],
  [[170, 100], [190, 140], [190, 160], [230, 170]],
];
const VINE = new Path2D('M0 0 C40 10 60 40 90 50 S150 60 170 100 S190 160 230 170');
const along = (u: number) => {
  const i = Math.min(2, Math.floor(u * 3));
  const s = SEGS[i];
  return cubic(s[0], s[1], s[2], s[3], u * 3 - i);
};

export function etiketa(w: number, h: number, dpr: number, colour: { current: RGB }, texts: () => TextBox[]): Scene {
  const r = rnd(11);
  const [grain, gg] = layer(w, h, dpr);
  for (let k = 0; k < w * h * 0.08; k++) {
    gg.fillStyle = `rgba(255,255,255,${r() * 0.03})`;
    gg.fillRect(r() * w, r() * h, 1, 1);
  }
  // podloga je tamna, da slova dođu do izražaja; crta se jednom po boji vina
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
  const [sheen, shg] = layer(160, 8, 1);
  const shGrad = shg.createLinearGradient(0, 0, 160, 0);
  shGrad.addColorStop(0, 'rgba(255,230,180,0)');
  shGrad.addColorStop(0.5, 'rgba(255,230,180,.05)');
  shGrad.addColorStop(1, 'rgba(255,230,180,0)');
  shg.fillStyle = shGrad;
  shg.fillRect(0, 0, 160, 8);

  // dvije loze: gore lijevo i dolje desno (zrcaljena), kao prvi put
  const corners = [
    { x0: 18, y0: 18, dir: 1, sc: 0.9 },
    { x0: w - 18, y0: h - 60, dir: -1, sc: 0.8 },
  ];
  const toScreen = (c: (typeof corners)[number], p: Pt): Pt => [c.x0 + c.dir * c.sc * p[0], c.y0 + c.sc * p[1]];
  const life = (): Life => ({ phase: 0, t: -(2 + r() * 14), dur: 0 });
  const leaves: Leaf[] = [];
  const bunches: Bunch[] = [];
  for (const c of corners) {
    [0.14, 0.27, 0.4, 0.52, 0.64, 0.76, 0.88].forEach((u, i) => {
      const [x, y, ang] = along(u);
      const side = i % 2 ? 1 : -1;
      const [sx, sy] = toScreen(c, [x, y]);
      const a = c.dir > 0 ? ang + side * 0.9 : Math.PI - ang - side * 0.9;
      leaves.push({ x: sx, y: sy, a, r: (11 + r() * 8) * c.sc, life: life(), fall: null, cover: 0 });
    });
    // grozdići vise s loze na dva mjesta
    [0.47, 0.83].forEach((u) => {
      const [x, y] = along(u);
      const [sx, sy] = toScreen(c, [x, y + 6]);
      bunches.push({ x: sx, y: sy, n: 6 + Math.floor(r() * 4), life: life(), cover: 0 });
    });
  }
  // na početku su svi listići odmah tu (ne kreće prazno), a grozdići se tek pojave
  leaves.forEach((l, i) => {
    if (i % 3 !== 2) l.life = { phase: 2, t: 0, dur: 6 + r() * 16 };
  });
  /** Životni ciklus: rast, stajanje (dugo), pa nestajanje ili pad, odmor; sve sporo. */
  const step = (L: Life, dt: number, canFall: boolean) => {
    L.t += dt;
    if (L.phase === 0 && L.t >= 0) L.phase = 1;
    else if (L.phase === 1 && L.t >= GROW) {
      L.phase = 2;
      L.t = 0;
      L.dur = 12 + r() * 20;
    } else if (L.phase === 2 && L.t >= L.dur) {
      L.phase = canFall && r() < 0.5 ? 4 : 3;
      L.t = 0;
    } else if ((L.phase === 3 && L.t >= FADE) || (L.phase === 4 && L.t >= FALL)) {
      L.phase = 0;
      L.t = -(6 + r() * 14);
    }
  };
  const covered = (x: number, y: number, R: number, boxes: TextBox[]) => boxes.some((b) => x > b.l - R && x < b.r + R && y > b.t - R && y < b.b + R);
  const drawLeaf = (g: CanvasRenderingContext2D, x: number, y: number, a: number, rr: number, alpha: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(rr * 0.3, -rr * 0.9, rr * 1.2, -rr * 0.6, rr * 1.1, 0);
    g.bezierCurveTo(rr * 1.2, rr * 0.6, rr * 0.3, rr * 0.9, 0, 0);
    g.fillStyle = `rgba(240,194,123,${0.13 * alpha})`;
    g.fill();
    g.strokeStyle = `rgba(240,194,123,${0.55 * alpha})`;
    g.lineWidth = 1.1;
    g.stroke();
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(rr * 1.05, 0);
    g.stroke();
    g.restore();
  };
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
      const boxes = texts();
      const k = 1 - Math.exp(-dt / 0.35);
      // loza (stabljika i vitica) – na početku polako izraste, poslije se jedva primjetno njiše
      const grow = Math.min(1, age / 4);
      g.lineCap = 'round';
      for (const c of corners) {
        g.save();
        g.translate(c.x0, c.y0);
        g.scale(c.dir * c.sc, c.sc);
        g.rotate(Math.sin(t * 0.35 + c.dir) * 0.02);
        g.strokeStyle = 'rgba(240,194,123,.5)';
        g.lineWidth = 1.6;
        g.setLineDash([400]);
        g.lineDashOffset = 400 * (1 - grow);
        g.stroke(VINE);
        g.setLineDash([]);
        if (grow > 0.5) {
          g.lineWidth = 1.1;
          g.beginPath();
          for (let q = 0; q < 30; q++) {
            const a = q * 0.45;
            const rr = 2 + q * 0.5;
            const x = 110 + Math.cos(a) * rr;
            const y = 70 + Math.sin(a) * rr;
            if (q) g.lineTo(x, y);
            else g.moveTo(x, y);
          }
          g.stroke();
        }
        g.restore();
      }
      if (grow < 1) return void g.drawImage(sheen, w * (0.5 + tilt / 45) - 80, 0, 160, h);
      // listići: rastu, stoje, pa izblijede ili se otkinu i polako padnu
      for (const l of leaves) {
        step(l.life, dt, true);
        const L = l.life;
        if (L.phase === 4 && !l.fall) l.fall = { x: l.x, y: l.y, a: l.a, v: 6 + r() * 6 };
        if (L.phase !== 4) l.fall = null;
        let x = l.x;
        let y = l.y;
        let a = l.a + Math.sin(t * 0.8 + l.x) * 0.06;
        let alpha = 1;
        let sc = 1;
        if (L.phase === 0) continue;
        if (L.phase === 1) sc = Math.max(0.05, L.t / GROW);
        if (L.phase === 3) alpha = 1 - L.t / FADE;
        if (L.phase === 4 && l.fall) {
          const f = l.fall;
          const q = L.t / FALL;
          x = f.x + Math.sin(L.t * 0.9) * 10;
          y = f.y + f.v * L.t + 4 * L.t * L.t * 0.5;
          a = f.a + L.t * 0.5;
          alpha = 1 - q * q;
        }
        l.cover += ((covered(x, y, l.r, boxes) ? 1 : 0) - l.cover) * k;
        drawLeaf(g, x, y, a, l.r * sc, alpha * (1 - 0.75 * l.cover));
      }
      // grozdići: zrno po zrno narastu, stoje, pa izblijede
      for (const b of bunches) {
        step(b.life, dt, false);
        const L = b.life;
        if (L.phase === 0) continue;
        const shown = L.phase === 1 ? Math.ceil((L.t / GROW) * b.n) : b.n;
        const alpha = L.phase === 3 ? 1 - L.t / FADE : 1;
        b.cover += ((covered(b.x, b.y + 8, 14, boxes) ? 1 : 0) - b.cover) * k;
        const al = alpha * (1 - 0.75 * b.cover);
        let n = 0;
        for (let row = 0; row < 4 && n < shown; row++)
          for (let i = 0; i < 4 - row && n < shown; i++, n++) {
            const gx = b.x + (i - (3 - row) / 2) * 5;
            const gy = b.y + row * 4.4;
            g.beginPath();
            g.arc(gx, gy, 2.3, 0, Math.PI * 2);
            g.fillStyle = `rgba(240,194,123,${0.22 * al})`;
            g.fill();
            g.strokeStyle = `rgba(240,194,123,${0.6 * al})`;
            g.lineWidth = 0.9;
            g.stroke();
          }
      }
      // zlatni sjaj koji klizi s nagibom (unaprijed nacrtana traka)
      g.drawImage(sheen, w * (0.5 + tilt / 45) - 80, 0, 160, h);
    },
  };
}
