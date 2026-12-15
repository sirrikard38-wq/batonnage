// Podrum: dugačak kameni podrum (oko 10 ekrana) s bačvama naslaganima po dvije, po tri, u piramide
// i u velike redove, između njih stupovi sa svijećama i police s bocama.
// Okret mobitela kao volana (samo ta os) vozi kroz podrum, polako i glatko, i to ukrug:
// na kraju zida opet je njegov početak. Stražnji zid sa svodovima ide sporije (dubina).
import { layer, rnd, Scene } from './common';

type Candle = { x: number; y: number; ph: number };

/** Glava bačve gledana sprijeda (bačva leži na boku). */
function barrel(g: CanvasRenderingContext2D, cx: number, cy: number, rad: number, tone: number, mark: string | null) {
  // sjena na podu ili bačvi ispod
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.ellipse(cx + rad * 0.08, cy + rad * 0.95, rad * 0.95, rad * 0.16, 0, 0, Math.PI * 2);
  g.fill();
  const c0 = `rgb(${Math.round(84 * tone)},${Math.round(50 * tone)},${Math.round(32 * tone)})`;
  const c1 = `rgb(${Math.round(36 * tone)},${Math.round(20 * tone)},${Math.round(14 * tone)})`;
  const grd = g.createRadialGradient(cx - rad * 0.32, cy - rad * 0.34, 2, cx, cy, rad);
  grd.addColorStop(0, c0);
  grd.addColorStop(1, c1);
  g.beginPath();
  g.arc(cx, cy, rad, 0, Math.PI * 2);
  g.fillStyle = grd;
  g.fill();
  // daske dna bačve
  g.save();
  g.beginPath();
  g.arc(cx, cy, rad * 0.84, 0, Math.PI * 2);
  g.clip();
  g.strokeStyle = 'rgba(0,0,0,.32)';
  g.lineWidth = 1;
  for (let k = -4; k <= 4; k++) {
    g.beginPath();
    g.moveTo(cx + k * rad * 0.2, cy - rad);
    g.lineTo(cx + k * rad * 0.2, cy + rad);
    g.stroke();
  }
  g.restore();
  // obruč i rub
  g.strokeStyle = 'rgba(22,14,10,.95)';
  g.lineWidth = rad * 0.1;
  g.beginPath();
  g.arc(cx, cy, rad * 0.95, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(140,116,92,.45)';
  g.lineWidth = 1.4;
  [0.84, 0.99].forEach((k) => {
    g.beginPath();
    g.arc(cx, cy, rad * k, 0, Math.PI * 2);
    g.stroke();
  });
  // odsjaj svijeće na obruču
  g.strokeStyle = 'rgba(255,210,150,.22)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, rad * 0.95, Math.PI * 1.1, Math.PI * 1.45);
  g.stroke();
  // čep
  g.fillStyle = '#120a08';
  g.beginPath();
  g.arc(cx, cy + rad * 0.38, rad * 0.08, 0, Math.PI * 2);
  g.fill();
  // natpis kredom (vino, godina)
  if (mark) {
    g.save();
    g.translate(cx, cy - rad * 0.12);
    g.rotate(-0.06);
    g.font = `${Math.round(rad * 0.36)}px Georgia, serif`;
    g.textAlign = 'center';
    g.fillStyle = 'rgba(235,228,214,.55)';
    g.fillText(mark, 0, 0);
    g.restore();
  }
}

export function podrum(w: number, h: number): Scene {
  const r = rnd(3);
  // jedan krug podruma: 10 ekrana (na vrlo širokim zaslonima manje, da platno ne bude preveliko)
  const PW = Math.round(Math.min(w * 10, 9000));
  const floor = Math.round(h * 0.9);
  const marks = ['2019', 'PM 21', 'T 3', '2016', 'Graš.', '№ 7', 'Pošip', '2020', 'B 12', 'Teran'];

  // --- stražnji zid: svodovi i kamen (ide sporije od bačava) ---
  const WK = 0.6;
  const WW = Math.round(PW * WK);
  const [wall, wg] = layer(WW, h, 1);
  const bgr = wg.createLinearGradient(0, 0, 0, h);
  bgr.addColorStop(0, '#140d0b');
  bgr.addColorStop(0.7, '#0f0a09');
  bgr.addColorStop(1, '#090606');
  wg.fillStyle = bgr;
  wg.fillRect(0, 0, WW, h);
  wg.strokeStyle = 'rgba(255,236,210,.045)';
  wg.lineWidth = 1;
  for (let y = 0, row = 0; y < floor; y += 20, row++) for (let x = (row % 2) * 21; x < WW; x += 42) wg.strokeRect(x + (r() - 0.5) * 2, y, 42, 20);
  const nArch = Math.max(3, Math.round(WW / 360));
  const aw = WW / nArch;
  for (let i = 0; i < nArch; i++) {
    const cx = aw * (i + 0.5);
    const inner = wg.createRadialGradient(cx, floor * 0.55, 10, cx, floor * 0.55, aw * 0.6);
    inner.addColorStop(0, 'rgba(0,0,0,.55)');
    inner.addColorStop(1, 'rgba(0,0,0,0)');
    wg.fillStyle = inner;
    wg.beginPath();
    wg.ellipse(cx, floor * 0.62, aw * 0.42, floor * 0.5, 0, Math.PI, 0);
    wg.lineTo(cx + aw * 0.42, floor);
    wg.lineTo(cx - aw * 0.42, floor);
    wg.closePath();
    wg.fill();
    wg.strokeStyle = 'rgba(255,225,190,.08)';
    wg.lineWidth = 9;
    wg.beginPath();
    wg.ellipse(cx, floor * 0.62, aw * 0.46, floor * 0.54, 0, Math.PI, 0);
    wg.stroke();
    // kameni klinovi luka
    wg.strokeStyle = 'rgba(0,0,0,.35)';
    wg.lineWidth = 1;
    for (let k = 1; k < 14; k++) {
      const a = Math.PI + (k / 14) * Math.PI;
      wg.beginPath();
      wg.moveTo(cx + Math.cos(a) * aw * 0.42, floor * 0.62 + Math.sin(a) * floor * 0.5);
      wg.lineTo(cx + Math.cos(a) * aw * 0.5, floor * 0.62 + Math.sin(a) * floor * 0.58);
      wg.stroke();
    }
  }

  // --- prednji plan: bačve, stupovi sa svijećama, police s bocama ---
  const [front, fg] = layer(PW, h, 1);
  // pod
  const fl = fg.createLinearGradient(0, floor, 0, h);
  fl.addColorStop(0, '#120c0a');
  fl.addColorStop(1, '#070505');
  fg.fillStyle = fl;
  fg.fillRect(0, floor, PW, h - floor);
  fg.strokeStyle = 'rgba(255,230,200,.05)';
  for (let x = 0; x < PW; x += 56) {
    fg.beginPath();
    fg.moveTo(x, floor);
    fg.lineTo(x - 18, h);
    fg.stroke();
  }
  const candles: Candle[] = [];
  const mark = () => (r() < 0.32 ? marks[Math.floor(r() * marks.length)] : null);
  const tone = () => 0.82 + r() * 0.36;
  const pillar = (x: number) => {
    const pw = 34;
    const pg = fg.createLinearGradient(x, 0, x + pw, 0);
    pg.addColorStop(0, '#2a1f1a');
    pg.addColorStop(0.5, '#3a2c24');
    pg.addColorStop(1, '#1c1411');
    fg.fillStyle = pg;
    fg.fillRect(x, 0, pw, floor);
    fg.strokeStyle = 'rgba(0,0,0,.4)';
    for (let y = 14; y < floor; y += 26) {
      fg.beginPath();
      fg.moveTo(x, y);
      fg.lineTo(x + pw, y);
      fg.stroke();
    }
    // željezni svijećnjak
    const cy = Math.round(h * 0.42);
    fg.fillStyle = '#1a1210';
    fg.fillRect(x + pw / 2 - 9, cy + 16, 18, 4);
    fg.fillStyle = '#e8dcc0';
    fg.fillRect(x + pw / 2 - 3, cy, 6, 16);
    candles.push({ x: x + pw / 2, y: cy, ph: r() * 6.28 });
    return pw;
  };
  const stack = (x: number, cols: number, rows: number, rad: number) => {
    for (let j = 0; j < rows; j++) {
      // drvena greda ispod svakog reda
      fg.fillStyle = '#24170f';
      fg.fillRect(x - 4, floor - j * rad * 2 * 0.98 - 5, cols * rad * 2.04 + 8, 5);
      for (let i = 0; i < cols; i++) barrel(fg, x + rad + i * rad * 2.04, floor - rad - 5 - j * rad * 2 * 0.98, rad, tone(), mark());
    }
    return cols * rad * 2.04;
  };
  const pyramid = (x: number, base: number, rad: number) => {
    for (let k = 0; k < base; k++) for (let i = 0; i < base - k; i++) barrel(fg, x + rad + k * rad + i * rad * 2.02, floor - rad - k * rad * 1.74, rad, tone(), mark());
    return base * rad * 2.02;
  };
  const bigRow = (x: number, n: number, rad: number) => {
    for (let i = 0; i < n; i++) {
      const cx = x + rad + i * rad * 2.1;
      fg.fillStyle = '#2a1a10';
      fg.fillRect(cx - rad * 0.7, floor - 10, rad * 1.4, 10);
      barrel(fg, cx, floor - rad - 8, rad, tone(), mark());
    }
    return n * rad * 2.1;
  };
  const rack = (x: number, cols: number) => {
    const cell = 26;
    const rows = Math.max(5, Math.floor((floor - h * 0.3) / cell));
    const top = floor - rows * cell;
    fg.fillStyle = '#1f140d';
    fg.fillRect(x, top - 6, cols * cell + 6, rows * cell + 6);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const bx = x + 3 + i * cell + cell / 2;
        const by = top + j * cell + cell / 2;
        fg.strokeStyle = 'rgba(0,0,0,.6)';
        fg.strokeRect(bx - cell / 2, by - cell / 2, cell, cell);
        // dno boce
        const bg2 = fg.createRadialGradient(bx - 2, by - 2, 1, bx, by, 9);
        bg2.addColorStop(0, '#2f4a30');
        bg2.addColorStop(1, '#0b130c');
        fg.fillStyle = bg2;
        fg.beginPath();
        fg.arc(bx, by, 9, 0, Math.PI * 2);
        fg.fill();
        fg.fillStyle = 'rgba(255,240,210,.35)';
        fg.beginPath();
        fg.arc(bx - 3, by - 3, 1.6, 0, Math.PI * 2);
        fg.fill();
      }
    return cols * cell + 6;
  };

  // raspored: stup, pa skupine bačava i polica, pa opet stup…; na kraju razmak do početka (krug)
  let x = 0;
  x += pillar(x) + 22;
  let sinceP = 0;
  while (x < PW - w * 0.55) {
    const kind = r();
    if (sinceP >= 2 && r() < 0.6) {
      x += pillar(x) + 22;
      sinceP = 0;
      continue;
    }
    if (kind < 0.24) x += stack(x, 2 + Math.floor(r() * 2), 2, 32);
    else if (kind < 0.46) x += stack(x, 2 + Math.floor(r() * 2), 3, 29);
    else if (kind < 0.7) x += pyramid(x, 3 + Math.floor(r() * 2), 30);
    else if (kind < 0.86) x += bigRow(x, 2 + Math.floor(r() * 2), 44);
    else x += rack(x, 3 + Math.floor(r() * 2));
    x += 18 + r() * 26;
    sinceP++;
  }
  pillar(PW - w * 0.4);
  stack(PW - w * 0.4 + 56, 2, 2, 30);

  const [shade, sg] = layer(w, h, 1);
  // cijeli podrum malo prigušen, da slova na njemu budu čitljiva
  sg.fillStyle = 'rgba(0,0,0,.22)';
  sg.fillRect(0, 0, w, h);
  const vg = sg.createRadialGradient(w * 0.5, h * 0.55, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.6)');
  sg.fillStyle = vg;
  sg.fillRect(0, 0, w, h);

  const slice = (g: CanvasRenderingContext2D, img: HTMLCanvasElement, total: number, o: number) => {
    const sx = ((o % total) + total) % total;
    const first = Math.min(w, total - sx);
    g.drawImage(img, sx, 0, first, h, 0, 0, first, h);
    if (first < w) g.drawImage(img, 0, 0, w - first, h, first, 0, w - first, h);
  };

  let off = PW * 0.02;
  let vel = 0;
  const dust = Array.from({ length: 40 }, () => ({ x: r() * w, y: r() * h, v: 2 + r() * 4, p: r() * 6 }));
  return {
    draw(g, _w, _h, t, tilt, dt) {
      // okret mobitela kao volana vozi kroz podrum: mali okret (do 8°) ništa, pa sve brže, najviše trećina
      // ekrana u sekundi; brzina se mijenja polako i glatko
      const DEAD = 8;
      const a = Math.abs(tilt) <= DEAD ? 0 : Math.min(1, (Math.abs(tilt) - DEAD) / 30);
      const target = Math.sign(tilt) * a * a * w * 0.32;
      vel += (target - vel) * (1 - Math.exp(-dt / 0.9));
      off = (((off + vel * dt) % PW) + PW) % PW;
      slice(g, wall, WW, off * WK);
      slice(g, front, PW, off);
      // svijeće: plamen i toplo svjetlo (samo one koje se vide)
      g.globalCompositeOperation = 'lighter';
      for (const c of candles) {
        let cx = c.x - off;
        if (cx < -w) cx += PW;
        if (cx > PW - w) cx -= PW;
        if (cx < -160 || cx > w + 160) continue;
        const f = 0.85 + Math.sin(t * 9 + c.ph) * 0.06 + Math.sin(t * 23 + c.ph) * 0.04;
        const lg = g.createRadialGradient(cx, c.y, 2, cx, c.y, 170);
        lg.addColorStop(0, `rgba(255,180,100,${0.26 * f})`);
        lg.addColorStop(0.45, `rgba(255,140,70,${0.08 * f})`);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = lg;
        g.fillRect(cx - 170, c.y - 170, 340, 340);
        g.fillStyle = `rgba(255,212,130,${0.9 * f})`;
        g.beginPath();
        g.ellipse(cx, c.y - 5, 2.6 * f, 6 * f, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      for (const d of dust) {
        d.y -= d.v * dt;
        d.x += Math.sin(t + d.p) * 0.2 - vel * dt * 0.15;
        if (d.y < 0) {
          d.y = h;
          d.x = r() * w;
        }
        if (d.x < 0) d.x += w;
        if (d.x > w) d.x -= w;
        g.fillStyle = 'rgba(255,220,170,.28)';
        g.fillRect(d.x, d.y, 1.3, 1.3);
      }
      g.drawImage(shade, 0, 0, w, h);
    },
  };
}
