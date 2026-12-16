// Traži: pri svakom otvaranju aplikacije jedna od 13 tema, nasumično (nikad ista dvaput zaredom),
// a i vrsta vina u čašama (crno, bijelo, rosé, pjenušavo s mjehurićima, desertno – sve jednako moguće)
// i to hoće li se iznad čaša dizati miris.
// Sve su u tankim crtama i prigušene, da se popis vina čita:
//  · čaše koje vise na stalku (case.ts), čep koji pluta u vinu, vrtnja vina i stol za degustaciju (odozgo);
//  · čaše s vinom (jedna čaša, valovi, flûte, miris, talog, čaša iz jedne crte, točenje, živjeli, toranj):
//    vino uvijek sjedi prema stvarnom dolje; kad se mobitel okrene naopako, iz čaše kapa (wine.ts).
import { readFullRoll } from '../../logic/tilt';
import { glasses } from './case';
import { layer, rnd, Scene } from './common';
import { dripClock, Drop, dropFromRim, drawGlass, drawWine, GlassKind, glassShape, inWine, makeWine, Pt, setLevel, stepDrops, stepWine, upsideDown, Wine } from './wine';

/** Vrsta vina u čašama: bira se nasumično pri otvaranju aplikacije, sve jednako moguće. */
type Style = { id: string; fill: string; edge: string; drop: string; stream: string; fizz: boolean };
const STYLES: Style[] = [
  { id: 'crno', fill: 'rgba(139,35,67,.55)', edge: 'rgba(190,70,100,.9)', drop: 'rgba(190,60,95,.95)', stream: 'rgba(160,45,80,.75)', fizz: false },
  { id: 'bijelo', fill: 'rgba(222,196,110,.36)', edge: 'rgba(240,220,150,.85)', drop: 'rgba(240,215,140,.95)', stream: 'rgba(230,205,130,.75)', fizz: false },
  { id: 'rose', fill: 'rgba(222,120,130,.42)', edge: 'rgba(245,160,170,.9)', drop: 'rgba(240,150,160,.95)', stream: 'rgba(230,140,150,.75)', fizz: false },
  { id: 'pjenusavo', fill: 'rgba(226,206,140,.34)', edge: 'rgba(245,232,175,.85)', drop: 'rgba(245,228,170,.95)', stream: 'rgba(235,215,150,.75)', fizz: true },
  { id: 'desertno', fill: 'rgba(190,118,40,.55)', edge: 'rgba(225,160,70,.9)', drop: 'rgba(225,155,65,.95)', stream: 'rgba(205,135,55,.75)', fizz: false },
];
const GOLD = (a: number) => `rgba(226,190,128,${a})`;

/** Tamna podloga, koprena preko gornjeg dijela (naslov, tražilica) i blaga vinjeta – crta se jednom. */
function frame(w: number, h: number, dpr: number) {
  const [base, bg] = layer(w, h, dpr);
  const gr = bg.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0d0809');
  gr.addColorStop(1, '#160d0c');
  bg.fillStyle = gr;
  bg.fillRect(0, 0, w, h);
  const [over, og] = layer(w, h, dpr);
  const vg = og.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0, 'rgba(10,5,6,.4)');
  vg.addColorStop(0.45, 'rgba(10,5,6,.2)');
  vg.addColorStop(1, 'rgba(10,5,6,.1)');
  og.fillStyle = vg;
  og.fillRect(0, 0, w, h);
  const rg = og.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  rg.addColorStop(0, 'rgba(0,0,0,0)');
  rg.addColorStop(1, 'rgba(0,0,0,.5)');
  og.fillStyle = rg;
  og.fillRect(0, 0, w, h);
  return { base, over };
}

/** Čaša na zaslonu: stopa (fx, fy) i mjerilo S (piksela po jedinici čaše). */
type Placed = { wine: Wine; fx: number; fy: number; S: number; rot: number };
const rimOf = (p: Placed): [Pt, Pt] => {
  const s = p.wine.shape;
  const c = Math.cos(p.rot);
  const sn = Math.sin(p.rot);
  const at = (x: number, y: number): Pt => [p.fx + (x * c - y * sn) * p.S, p.fy + (x * sn + y * c) * p.S];
  return [at(-s.rw, s.rimY), at(s.rw, s.rimY)];
};
function bigGlass(w: number, h: number, kind: GlassKind, level: number, room = 0): Placed {
  const sh = glassShape(kind);
  const S = Math.min((w * 0.86) / (2 * sh.mw), (h * (0.8 - room)) / (sh.sl + sh.bh + 6));
  return { wine: makeWine(sh, level), fx: w / 2, fy: h * 0.9, S, rot: 0 };
}
/** Nacrtaj čašu s vinom (wave = koliko se vide valovi). */
function paintGlass(g: CanvasRenderingContext2D, p: Placed, t: number, fill = session().style.fill, edge = session().style.edge, wave = 0.4, alpha = 0.7) {
  g.save();
  g.translate(p.fx, p.fy);
  g.rotate(p.rot);
  g.scale(p.S, p.S);
  drawWine(g, p.wine, fill, edge, t, wave, p.S);
  drawGlass(g, p.wine.shape, alpha, p.S);
  g.restore();
}

/** Kapanje: zajednički sat za scenu (15 kapljica u minuti dok je mobitel naopako), kapljice s ruba jedne od čaša. */
function dripper() {
  const clock = dripClock(15);
  let drops: Drop[] = [];
  return (g: CanvasRenderingContext2D, glasses: Placed[], rollDeg: number, dt: number, w: number, h: number) => {
    const n = clock(dt, upsideDown(rollDeg));
    const r = (rollDeg * Math.PI) / 180;
    const gx = Math.sin(r);
    const gy = Math.cos(r);
    for (let i = 0; i < n; i++) {
      const p = glasses[Math.floor(Math.random() * glasses.length)];
      const [a, b] = rimOf(p);
      drops.push(dropFromRim(a, b, gx, gy));
    }
    drops = stepDrops(g, drops, gx, gy, dt, w, h, session().style.drop);
  };
}

/** Mjehurići s dna čaše, uvijek prema stvarnom gore (pjenušac). */
function fizz() {
  const list: { x: number; y: number; ph: number }[] = [];
  return (g: CanvasRenderingContext2D, p: Placed, t: number, dt: number, rate = 18) => {
    const wine = p.wine;
    if (Math.random() < dt * rate) list.push({ x: (Math.random() - 0.5) * 5, y: wine.shape.bowlY - 3, ph: Math.random() * 6 });
    g.save();
    g.translate(p.fx, p.fy);
    g.rotate(p.rot);
    g.scale(p.S, p.S);
    g.strokeStyle = 'rgba(255,246,220,.7)';
    g.lineWidth = 0.8 / p.S;
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      b.x += (-wine.gx * 40 + Math.sin(t * 6 + b.ph) * 2) * dt;
      b.y += -wine.gy * 40 * dt;
      if (!inWine(wine, b.x, b.y)) {
        list.splice(i, 1);
        continue;
      }
      g.beginPath();
      g.arc(b.x, b.y, 1.2 * Math.min(1.6, 2.4 / p.S + 0.6), 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  };
}

/** Pramenovi mirisa iznad ruba čaše, prema stvarnom gore. */
function aroma() {
  const wisps = Array.from({ length: 5 }, (_, i) => ({ ph: i / 5, x: (i - 2) * 0.25 }));
  return (g: CanvasRenderingContext2D, p: Placed, t: number, dt: number, len: number) => {
    const [a, b] = rimOf(p);
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
    const roll = (readFullRoll() * Math.PI) / 180;
    const gx = Math.sin(roll);
    const gy = Math.cos(roll);
    wisps.forEach((q, i) => {
      q.ph = (q.ph + dt * 0.07) % 1;
      g.beginPath();
      for (let j = 0; j <= 24; j++) {
        const u = j / 24;
        const along = u * len * q.ph * 1.4;
        const side = q.x * r * 1.6 + Math.sin(u * 5 + t * 0.8 + i) * 14 * u * Math.min(1, r / 60);
        const x = mx - gx * along + gy * side;
        const y = my - gy * along - gx * side;
        if (j) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.strokeStyle = `rgba(244,230,206,${0.22 * Math.sin(Math.PI * q.ph)})`;
      g.lineWidth = 1.4;
      g.stroke();
    });
  };
}

type Variant = 'jedna' | 'valovi' | 'pjenusac' | 'miris' | 'talog' | 'crta';

/** Jedna velika čaša i njezine inačice. */
function oneGlass(w: number, h: number, dpr: number, v: Variant): Scene {
  const F = frame(w, h, dpr);
  const kind: GlassKind = v === 'pjenusac' ? 'flute' : 'bordeaux';
  const p = bigGlass(w, h, kind, v === 'pjenusac' ? 0.75 : v === 'talog' ? 0.5 : 0.42, v === 'miris' ? 0.18 : 0);
  const drip = dripper();
  const r = rnd(9);
  const st = session();
  const bubbles = fizz();
  const smell = aroma();
  const withAroma = v === 'miris' || st.aroma;
  const withFizz = v === 'pjenusac' || st.style.fizz;
  const sediment = Array.from({ length: 80 }, () => ({ x: (r() - 0.5) * 16, y: p.wine.shape.bowlY - 3 - r() * 6, vx: 0, vy: 0 }));
  let lastAng = 0;
  return {
    draw(g, _w, _h, t, _tilt, dt) {
      const rollDeg = readFullRoll();
      stepWine(p.wine, (rollDeg * Math.PI) / 180, dt, v === 'valovi' ? 1 : 0.3);
      g.drawImage(F.base, 0, 0, w, h);
      const wine = p.wine;
      if (v === 'crta') {
        // čaša se nacrta jednom crtom, napuni, pa izblijedi i kreće ispočetka
        const T = (t % 24) / 24;
        const draw = Math.min(1, T / 0.22);
        const fill = Math.max(0, Math.min(1, (T - 0.22) / 0.2));
        setLevel(wine, 0.42 * fill);
        const fade = T > 0.9 ? 1 - (T - 0.9) / 0.1 : 1;
        g.save();
        g.globalAlpha = fade;
        g.translate(p.fx, p.fy);
        g.scale(p.S, p.S);
        if (fill > 0) drawWine(g, wine, st.style.fill, st.style.edge, t, 0.4, p.S);
        const s = wine.shape;
        const path = new Path2D();
        s.bowl.forEach((q, i) => (i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1])));
        path.moveTo(0, s.bowlY);
        path.lineTo(0, 0);
        path.moveTo(-s.fw, 0);
        path.lineTo(s.fw, 0);
        g.setLineDash([900]);
        g.lineDashOffset = 900 * (1 - draw);
        g.strokeStyle = GOLD(0.75);
        g.lineWidth = 1.4 / p.S;
        g.stroke(path);
        g.setLineDash([]);
        if (draw >= 1) {
          g.beginPath();
          g.ellipse(0, s.rimY, s.rw, s.rw * 0.12, 0, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();
        if (fill > 0.2 && withFizz) bubbles(g, p, t, dt);
        if (fill > 0.5 && withAroma) smell(g, p, t, dt, h * 0.3);
        if (fill > 0.2) drip(g, [p], rollDeg, dt, w, h);
        g.drawImage(F.over, 0, 0, w, h);
        return;
      }
      paintGlass(g, p, t, v === 'talog' && st.style.id === 'crno' ? 'rgba(110,26,50,.62)' : st.style.fill, st.style.edge, v === 'valovi' ? 1 : v === 'pjenusac' ? 0.3 : 0.4);
      if (withFizz) bubbles(g, p, t, dt);
      if (v === 'talog') {
        // talog se slegne prema stvarnom dolje; trzaj mobitelom ga podigne
        const kick = Math.abs(wine.ang.a - lastAng) / Math.max(dt, 0.001);
        lastAng = wine.ang.a;
        g.save();
        g.translate(p.fx, p.fy);
        g.scale(p.S, p.S);
        g.fillStyle = 'rgba(214,170,130,.7)';
        for (const q of sediment) {
          q.vx += (wine.gx * 30 + (Math.random() - 0.5) * kick * 400) * dt;
          q.vy += (wine.gy * 30 + (Math.random() - 0.5) * kick * 400) * dt;
          q.vx *= 1 - 2.5 * dt;
          q.vy *= 1 - 2.5 * dt;
          const nx = q.x + q.vx * dt;
          const ny = q.y + q.vy * dt;
          if (inWine(wine, nx, ny)) {
            q.x = nx;
            q.y = ny;
          } else {
            q.vx *= -0.3;
            q.vy *= -0.3;
          }
          g.fillRect(q.x, q.y, 1.8 / p.S, 1.8 / p.S);
        }
        g.restore();
      }
      if (withAroma) smell(g, p, t, dt, h * (v === 'miris' ? 0.36 : 0.3));
      drip(g, [p], rollDeg, dt, w, h);
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

/** Točenje u čašu: boca toči, razina raste, pa sve kreće ispočetka. */
function tocenje(w: number, h: number, dpr: number): Scene {
  const F = frame(w, h, dpr);
  const p = bigGlass(w, h, 'bordeaux', 0, 0.06);
  const drip = dripper();
  const st = session();
  const bubbles = fizz();
  const smell = aroma();
  const bottle = new Path2D('M-5 0L-5 -46C-5 -60 -19 -66 -19 -88L-19 -320L19 -320L19 -88C19 -66 5 -60 5 -46L5 0Z');
  return {
    draw(g, _w, _h, t, _tilt, dt) {
      const rollDeg = readFullRoll();
      const T = (t % 16) / 16;
      setLevel(p.wine, Math.min(1, T / 0.55) * 0.48);
      stepWine(p.wine, (rollDeg * Math.PI) / 180, dt, 0.5);
      g.drawImage(F.base, 0, 0, w, h);
      const fade = T > 0.86 ? 1 - (T - 0.86) / 0.14 : 1;
      g.save();
      g.globalAlpha = fade;
      paintGlass(g, p, t);
      // boca i mlaz samo dok se toči (i dok je mobitel otprilike uspravan)
      if (T < 0.55 && Math.abs(rollDeg) < 40) {
        const bx = p.fx + 30 * p.S;
        const by = h * 0.16;
        g.save();
        g.translate(bx, by);
        g.rotate(Math.PI * 0.78);
        g.scale(p.S * 0.9, p.S * 0.9);
        g.fillStyle = 'rgba(20,30,18,.5)';
        g.fill(bottle);
        g.strokeStyle = 'rgba(244,230,206,.55)';
        g.lineWidth = 1.2 / (p.S * 0.9);
        g.stroke(bottle);
        g.restore();
        const sy = p.fy + p.wine.c * p.S * p.wine.gy;
        g.strokeStyle = st.style.stream;
        g.lineWidth = 2.2 * p.S;
        g.beginPath();
        g.moveTo(bx, by);
        g.quadraticCurveTo(bx - 6 * p.S, (by + sy) / 2, p.fx + 4 * p.S, sy);
        g.stroke();
      }
      g.restore();
      if (T > 0.15 && T < 0.86 && st.style.fizz) bubbles(g, p, t, dt);
      if (T > 0.3 && T < 0.86 && st.aroma) smell(g, p, t, dt, h * 0.22);
      if (T > 0.1 && T < 0.86) drip(g, [p], rollDeg, dt, w, h);
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

/** Živjeli: dvije čaše se kucnu na sredini i vrate se. */
function zivjeli(w: number, h: number, dpr: number): Scene {
  const F = frame(w, h, dpr);
  const sh = glassShape('bordeaux');
  const S = Math.min(w / 260, (h * 0.55) / (sh.sl + sh.bh));
  const L: Placed = { wine: makeWine(sh, 0.42), fx: 0, fy: h * 0.82, S, rot: 0 };
  const R: Placed = { wine: makeWine(sh, 0.42), fx: 0, fy: h * 0.82, S, rot: 0 };
  const drip = dripper();
  const st = session();
  const fz = [fizz(), fizz()];
  const sm = [aroma(), aroma()];
  let ring = -1;
  return {
    draw(g, _w, _h, t, _tilt, dt) {
      const rollDeg = readFullRoll();
      const roll = (rollDeg * Math.PI) / 180;
      const T = (t % 7) / 7;
      const k = T < 0.4 ? Math.sin((T / 0.4) * (Math.PI / 2)) : T < 0.5 ? 1 : Math.cos(((T - 0.5) / 0.5) * (Math.PI / 2));
      const gap = (1 - k) * w * 0.16;
      if (T > 0.4 && T < 0.42 && ring < 0) ring = 0;
      if (ring >= 0 && (ring += dt) > 1.2) ring = -1;
      L.fx = w / 2 - (sh.rw + 4) * S - gap;
      R.fx = w / 2 + (sh.rw + 4) * S + gap;
      L.rot = 0.3 * k;
      R.rot = -0.3 * k;
      // vino u nagnutoj čaši: gravitacija u koordinatama čaše
      stepWine(L.wine, roll + L.rot, dt, 0.5);
      stepWine(R.wine, roll + R.rot, dt, 0.5);
      g.drawImage(F.base, 0, 0, w, h);
      paintGlass(g, L, t);
      paintGlass(g, R, t);
      [L, R].forEach((q, i) => {
        if (st.style.fizz) fz[i](g, q, t, dt, 10);
        if (st.aroma) sm[i](g, q, t, dt, h * 0.18);
      });
      if (ring >= 0) {
        g.beginPath();
        g.arc(w / 2, L.fy - (sh.sl + sh.bh) * S, ring * 90, 0, Math.PI * 2);
        g.strokeStyle = `rgba(244,230,206,${0.4 * (1 - ring / 1.2)})`;
        g.lineWidth = 1;
        g.stroke();
      }
      drip(g, [L, R], rollDeg, dt, w, h);
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

/** Toranj od plitkih čaša: vino curi u gornju i prelijeva se red po red. */
function toranj(w: number, h: number, dpr: number): Scene {
  const F = frame(w, h, dpr);
  const sh = glassShape('coupe');
  const S = Math.min(0.95, w / 420) * 1;
  const G: (Placed & { row: number })[] = [];
  [4, 3, 2, 1].forEach((n, j) => {
    for (let i = 0; i < n; i++) G.push({ wine: makeWine(sh, 0), fx: w / 2 + (i - (n - 1) / 2) * 92 * S, fy: h * 0.92 - j * 86 * S, S, rot: 0, row: j });
  });
  const drip = dripper();
  const st = session();
  const fz = G.map(() => fizz());
  const smell = aroma();
  return {
    draw(g, _w, _h, t, _tilt, dt) {
      const rollDeg = readFullRoll();
      const T = (t % 16) / 16;
      g.drawImage(F.base, 0, 0, w, h);
      const top = G[G.length - 1];
      if (T < 0.7 && Math.abs(rollDeg) < 40) {
        g.strokeStyle = st.style.stream;
        g.lineWidth = 2 * S;
        g.beginPath();
        g.moveTo(top.fx, 0);
        g.lineTo(top.fx, top.fy - 80 * S);
        g.stroke();
      }
      const filled: Placed[] = [];
      for (const q of G) {
        const start = (3 - q.row) * 0.16;
        const f = Math.max(0, Math.min(1, (T - start) / 0.16)) * (T > 0.82 ? Math.max(0, 1 - (T - 0.82) / 0.15) : 1);
        setLevel(q.wine, f * 0.85);
        stepWine(q.wine, (rollDeg * Math.PI) / 180, dt, 0.3);
        if (f > 0.3) filled.push(q);
        paintGlass(g, q, t, st.style.fill, st.style.edge, 0.3, 0.5);
        if (st.style.fizz && f > 0.3) fz[G.indexOf(q)](g, q, t, dt, 4);
      }
      if (st.aroma && filled.includes(top)) smell(g, top, t, dt, h * 0.15);
      if (filled.length) drip(g, filled, rollDeg, dt, w, h);
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

/** Vrtnja vina u čaši, odozgo: nagib lijevo-desno određuje smjer i brzinu. */
function vrtnja(w: number, h: number, dpr: number): Scene {
  const F = frame(w, h, dpr);
  let ph = 0;
  let sp = 0;
  return {
    draw(g, _w, _h, _t, tilt, dt) {
      g.drawImage(F.base, 0, 0, w, h);
      const cx = w / 2;
      const cy = h * 0.5;
      const R = Math.min(w, h) * 0.38;
      sp += ((tilt / 30) * 3.2 - sp) * Math.min(1, dt * 1.5);
      ph += sp * dt;
      const off = Math.min(1, Math.abs(sp) / 2.4) * R * 0.3;
      const wx = cx + Math.cos(ph) * off;
      const wy = cy + Math.sin(ph) * off;
      g.strokeStyle = 'rgba(244,230,206,.55)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = 'rgba(244,230,206,.15)';
      g.beginPath();
      g.arc(cx, cy, R * 0.93, 0, Math.PI * 2);
      g.stroke();
      for (let k = 0; k < 26; k++) {
        const a = (k / 26) * Math.PI * 2;
        const l = R * (0.08 + 0.05 * Math.sin(k * 3.1)) * Math.min(1, Math.abs(sp) + 0.3);
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * R * 0.9, cy + Math.sin(a) * R * 0.9);
        g.lineTo(cx + Math.cos(a) * (R * 0.9 - l), cy + Math.sin(a) * (R * 0.9 - l));
        g.strokeStyle = 'rgba(160,45,80,.3)';
        g.lineWidth = 1.5;
        g.stroke();
      }
      g.beginPath();
      g.ellipse(wx, wy, R * 0.58 + off * 0.2, R * 0.58 - off * 0.15, ph, 0, Math.PI * 2);
      const wg = g.createRadialGradient(wx - R * 0.15, wy - R * 0.15, 4, wx, wy, R * 0.6);
      wg.addColorStop(0, session().style.edge);
      wg.addColorStop(1, session().style.fill);
      g.fillStyle = wg;
      g.fill();
      g.beginPath();
      g.arc(cx, cy, R * 0.97, 3.7, 4.5);
      g.strokeStyle = 'rgba(255,255,255,.3)';
      g.lineWidth = 3;
      g.stroke();
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

/** Stol za degustaciju odozgo: šest čaša s različitim vinima; vino klizne na nižu stranu. */
function stol(w: number, h: number, dpr: number): Scene {
  const F = frame(w, h, dpr);
  const C = [[226, 212, 140], [214, 180, 90], [226, 140, 140], [176, 58, 74], [128, 30, 52], [96, 22, 40]];
  const R = Math.min(w / 10, h / 16);
  const P = C.map((c, i) => ({ x: w * (i % 2 ? 0.7 : 0.3), y: h * (0.38 + Math.floor(i / 2) * 0.2), c, n: i + 1, o: { a: 0, v: 0 } }));
  return {
    draw(g, _w, _h, _t, tilt, dt) {
      g.drawImage(F.base, 0, 0, w, h);
      for (const p of P) {
        p.o.v += (9 * (tilt / 30 - p.o.a) - 3 * p.o.v) * dt;
        p.o.a += p.o.v * dt;
        g.beginPath();
        g.arc(p.x, p.y, R * 1.35, 0, Math.PI * 2);
        g.strokeStyle = 'rgba(240,228,206,.2)';
        g.lineWidth = 1;
        g.stroke();
        g.fillStyle = 'rgba(240,228,206,.35)';
        g.font = '600 10px Manrope, sans-serif';
        g.textAlign = 'center';
        g.fillText(String(p.n), p.x, p.y + R * 1.35 + 13);
        const ox = p.o.a * R * 0.35;
        g.beginPath();
        g.ellipse(p.x + ox, p.y, R * 0.62 - Math.abs(ox) * 0.15, R * 0.6, 0, 0, Math.PI * 2);
        g.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},.5)`;
        g.fill();
        g.beginPath();
        g.arc(p.x, p.y, R, 0, Math.PI * 2);
        g.strokeStyle = 'rgba(244,230,206,.6)';
        g.lineWidth = 1.2;
        g.stroke();
      }
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

/** Čep koji pluta na vinu: površina se nakosi s nagibom, a čep otpluta prema nižoj strani. */
function cep(w: number, h: number, dpr: number): Scene {
  const F = frame(w, h, dpr);
  const n = 48;
  const hh = new Float32Array(n);
  const hv = new Float32Array(n);
  const ang = { a: 0, v: 0 };
  const c = { x: w / 2, v: 0 };
  return {
    draw(g, _w, _h, t, tilt, dt) {
      const target = (-tilt * Math.PI) / 180 * 0.7;
      const before = ang.v;
      ang.v += (6 * (target - ang.a) - 1.6 * ang.v) * dt;
      ang.a += ang.v * dt;
      for (let i = 0; i < n; i++) hv[i] += -(ang.v - before) * (i / (n - 1) - 0.5) * 6;
      for (let i = 0; i < n; i++) {
        hv[i] += ((hh[Math.max(0, i - 1)] + hh[Math.min(n - 1, i + 1)] - 2 * hh[i]) * 260 - hh[i] * 6) * dt;
        hv[i] *= 1 - 1.6 * dt;
      }
      for (let i = 0; i < n; i++) hh[i] += hv[i] * dt;
      g.drawImage(F.base, 0, 0, w, h);
      const sy = h * 0.58;
      const W = w * 0.75;
      g.save();
      g.translate(w / 2, sy);
      g.rotate(ang.a);
      const y = (i: number) => -hh[i] * W * 0.08 + Math.sin(t * 1.2 + i * 0.4) * 1.5;
      g.beginPath();
      g.moveTo(-W, 4000);
      for (let i = 0; i < n; i++) g.lineTo(-W + (i / (n - 1)) * W * 2, y(i));
      g.lineTo(W, 4000);
      g.closePath();
      g.fillStyle = session().style.fill;
      g.fill();
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const x = -W + (i / (n - 1)) * W * 2;
        if (i) g.lineTo(x, y(i));
        else g.moveTo(x, y(i));
      }
      g.strokeStyle = session().style.edge;
      g.lineWidth = 1.2;
      g.stroke();
      g.restore();
      c.v += Math.sin(ang.a) * 260 * dt;
      c.v *= 1 - 0.9 * dt;
      c.x = Math.max(40, Math.min(w - 40, c.x + c.v * dt));
      if (c.x <= 40 || c.x >= w - 40) c.v *= -0.4;
      const fi = Math.max(0, Math.min(n - 1, Math.round(((c.x - w / 2) / W) * 0.5 * (n - 1) + (n - 1) / 2)));
      const cy = sy + (c.x - w / 2) * Math.tan(ang.a) + y(fi);
      g.save();
      g.translate(c.x, cy - 6);
      g.rotate(ang.a);
      g.beginPath();
      g.roundRect(-24, -10, 48, 20, 4);
      g.fillStyle = 'rgba(196,150,96,.5)';
      g.fill();
      g.strokeStyle = 'rgba(244,230,206,.5)';
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = 'rgba(90,60,30,.6)';
      for (let k = 0; k < 12; k++) g.fillRect(-20 + ((k * 13) % 40), -7 + ((k * 7) % 14), 1.6, 1.6);
      g.restore();
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

type Maker = (w: number, h: number, dpr: number, top: number) => Scene;
/** Sve teme za Traži (redom: obješene čaše, čep, odozgo, pa čaše s vinom). */
export const TRAZI_THEMES: { id: string; make: Maker }[] = [
  { id: 'stalak', make: (w, h, dpr, top) => glasses(w, h, dpr, top) },
  { id: 'cep', make: (w, h, dpr) => cep(w, h, dpr) },
  { id: 'vrtnja', make: (w, h, dpr) => vrtnja(w, h, dpr) },
  { id: 'stol', make: (w, h, dpr) => stol(w, h, dpr) },
  { id: 'jedna', make: (w, h, dpr) => oneGlass(w, h, dpr, 'jedna') },
  { id: 'valovi', make: (w, h, dpr) => oneGlass(w, h, dpr, 'valovi') },
  { id: 'pjenusac', make: (w, h, dpr) => oneGlass(w, h, dpr, 'pjenusac') },
  { id: 'miris', make: (w, h, dpr) => oneGlass(w, h, dpr, 'miris') },
  { id: 'talog', make: (w, h, dpr) => oneGlass(w, h, dpr, 'talog') },
  { id: 'crta', make: (w, h, dpr) => oneGlass(w, h, dpr, 'crta') },
  { id: 'tocenje', make: (w, h, dpr) => tocenje(w, h, dpr) },
  { id: 'zivjeli', make: (w, h, dpr) => zivjeli(w, h, dpr) },
  { id: 'toranj', make: (w, h, dpr) => toranj(w, h, dpr) },
];

// tema, vrsta vina i miris biraju se jednom po otvaranju aplikacije, nasumično (tema ne ista kao prošli put)
const LAST = 'bt-trazi-tema';
type Session = { theme: number; style: Style; aroma: boolean };
let current: Session | null = null;
function session(): Session {
  if (current) return current;
  let last = -1;
  let q: URLSearchParams | null = null;
  try {
    last = Number(window.localStorage.getItem(LAST) ?? -1);
    q = new URLSearchParams(window.location.search);
  } catch {
    // pohrana nedostupna – svejedno nasumično
  }
  // za provjeru: ?tema=<id>&vino=<crno|bijelo|rose|pjenusavo|desertno>&miris=1|0 u adresi
  const forced = q?.get('tema') ? TRAZI_THEMES.findIndex((x) => x.id === q.get('tema')) : -1;
  let i = forced >= 0 ? forced : Math.floor(Math.random() * TRAZI_THEMES.length);
  if (forced < 0 && i === last) i = (i + 1 + Math.floor(Math.random() * (TRAZI_THEMES.length - 1))) % TRAZI_THEMES.length;
  const sv = q?.get('vino') ? STYLES.find((x) => x.id === q.get('vino')) : undefined;
  const sm = q?.get('miris');
  current = { theme: i, style: sv || STYLES[Math.floor(Math.random() * STYLES.length)], aroma: sm ? sm === '1' : Math.random() < 0.5 };
  try {
    window.localStorage.setItem(LAST, String(i));
  } catch {
    // ništa
  }
  return current;
}

/** Pozadina za Traži: tema odabrana za ovo otvaranje aplikacije. */
export function traziScene(w: number, h: number, dpr: number, top: number): Scene {
  return TRAZI_THEMES[session().theme].make(w, h, dpr, top);
}
