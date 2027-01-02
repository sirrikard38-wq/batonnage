// Primjeri „Na vrh analize”: pet drugih ideja umjesto boce. Svaka stoji na istom mjestu i iste je veličine, a na dodir
// povede stranicu do vrha. Crta se u koordinatama stranice (`mirna`) ili zaslona (`letIdeje`).
import { boji, clamp, type G, INK, izleti, kap, krug, lerp, meko, sluc, sum, TAU } from './crtez';
import { grancica, listic, spiralaTocke, type T, type Zlato } from './grana';
import { type Let, pogon, type Ulaz } from './let';
import { mix } from '../theme';

export const IDEJE = [
  { id: 'kap', ime: 'Kap uvis', opis: 'Kap se otkine iz lokvice, pada uvis i upadne u čašu na vrhu.' },
  { id: 'mjehuric', ime: 'Mjehurić', opis: 'Velik mjehurić ponese te gore, a na crti pukne.' },
  { id: 'stap', ime: 'Štap', opis: 'Štap za bâtonnage zavrti vino, povuče ga gore i vrati se na mjesto uz rub.' },
  { id: 'loza', ime: 'Loza uz rub', opis: 'Loza raste uz rub malo brže od stranice i putem lista.' },
  { id: 'baloni', ime: 'Grozd-baloni', opis: 'Bobice su baloni na uzicama; na crti se razlete.' },
] as const;
export type IdejaId = (typeof IDEJE)[number]['id'];
export type Mirna = { x: number; dno: number; W: number; u: number; vino: string; zlato: Zlato; t: number; let?: Let | null };

const svj = (c: string, k = 0.25) => mix(c, '#FFFFFF', k);
const tam = (c: string, k = 0.35) => mix(c, '#12040A', k);

/* ———————————————————————— lokvica i kap ———————————————————————— */
function lokvica(g: G, x: number, y: number, w: number, vino: string, t: number) {
  const h = w * 0.2;
  g.beginPath();
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * TAU;
    const r = 1 + 0.07 * Math.sin(a * 3 + 1.2 + t * 0.5) + 0.05 * Math.sin(a * 2 - t * 0.37);
    g.lineTo(x + Math.cos(a) * w * r, y + Math.sin(a) * h * r);
  }
  g.closePath();
  const f = g.createLinearGradient(0, y - h, 0, y + h);
  f.addColorStop(0, svj(vino, 0.12));
  f.addColorStop(1, tam(vino, 0.3));
  g.fillStyle = f;
  g.fill();
  g.strokeStyle = boji(svj(vino, 0.5), 0.5);
  g.lineWidth = 0.9;
  g.stroke();
}
/** Stupac koji se diže iz lokvice: `h` visina, `r` polumjer kapi na vrhu, `vrat` pola širine vrata. */
function stupac(g: G, x: number, y: number, h: number, r: number, vrat: number, vino: string) {
  const b = 13 + r * 0.3;
  const vy = y - h + r * 1.9;
  g.beginPath();
  g.moveTo(x - b, y + 1);
  g.bezierCurveTo(x - b * 0.45, y - 1, x - vrat * 1.2, y - h * 0.22, x - vrat, lerp(y, vy, 0.62));
  g.bezierCurveTo(x - vrat, vy, x - r, y - h + r * 1.7, x - r, y - h + r * 0.95);
  g.bezierCurveTo(x - r, y - h + r * 0.35, x - r * 0.55, y - h, x, y - h);
  g.bezierCurveTo(x + r * 0.55, y - h, x + r, y - h + r * 0.35, x + r, y - h + r * 0.95);
  g.bezierCurveTo(x + r, y - h + r * 1.7, x + vrat, vy, x + vrat, lerp(y, vy, 0.62));
  g.bezierCurveTo(x + vrat * 1.2, y - h * 0.22, x + b * 0.45, y - 1, x + b, y + 1);
  g.closePath();
  const f = g.createLinearGradient(x - r, 0, x + r, 0);
  f.addColorStop(0, tam(vino, 0.25));
  f.addColorStop(0.32, svj(vino, 0.26));
  f.addColorStop(0.6, vino);
  f.addColorStop(1, tam(vino, 0.4));
  g.fillStyle = f;
  g.fill();
  g.beginPath();
  g.ellipse(x - r * 0.36, y - h + r * 0.85, r * 0.16, r * 0.42, 0.2, 0, TAU);
  g.fillStyle = 'rgba(255,255,255,.6)';
  g.fill();
}
const KAP_R = 9;
const visinaKapi = (t: number) => 66 + 20 * Math.sin(t * 1.9 - 1.2) + 5 * Math.sin(t * 3.8);

/* ———————————————————————— mjehurić ———————————————————————— */
function mjehur(g: G, x: number, y: number, r: number, sx = 1, a = 1) {
  g.save();
  g.translate(x, y);
  g.scale(sx, 2 - sx);
  g.globalAlpha *= a;
  const f = g.createRadialGradient(0, 0, r * 0.4, 0, 0, r);
  f.addColorStop(0, 'rgba(206,200,206,.05)');
  f.addColorStop(0.72, 'rgba(206,200,206,.1)');
  f.addColorStop(0.9, 'rgba(216,210,216,.34)');
  f.addColorStop(1, 'rgba(236,230,236,.75)');
  krug(g, 0, 0, r, f);
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.strokeStyle = 'rgba(240,235,240,.85)';
  g.lineWidth = Math.max(0.7, r * 0.045);
  g.stroke();
  const s = g.createRadialGradient(-r * 0.36, -r * 0.42, 0, -r * 0.36, -r * 0.42, r * 0.34);
  s.addColorStop(0, 'rgba(255,255,255,.95)');
  s.addColorStop(0.35, 'rgba(255,255,255,.7)');
  s.addColorStop(1, 'rgba(255,255,255,0)');
  krug(g, -r * 0.36, -r * 0.42, r * 0.34, s);
  if (r > 6) {
    g.beginPath();
    g.arc(0, 0, r * 0.8, 0.5, 1.25);
    g.strokeStyle = 'rgba(255,255,255,.4)';
    g.lineWidth = r * 0.06;
    g.lineCap = 'round';
    g.stroke();
  }
  g.restore();
}
function siljakUMjehuru(g: G, x: number, y: number, r: number, zlato: Zlato, a: number) {
  g.save();
  g.globalAlpha *= a;
  const q = r * 0.42;
  const p: T[] = [];
  for (let i = -10; i <= 10; i++) p.push([x + (i / 10) * q, y - r * 0.2 + Math.pow(Math.abs(i / 10), 1.25) * q * 0.86]);
  grancica(g, p, 1, 1.9, 1.9, zlato(1));
  listic(g, p[0][0], p[0][1], Math.PI * 0.72, r * 0.3, 1, zlato, 0.5);
  listic(g, p[20][0], p[20][1], Math.PI * 0.28, r * 0.3, 1, zlato, 0.5);
  g.restore();
}
function prsne(g: G, x: number, y: number, r: number, k: number, boja: string) {
  if (k >= 1) return;
  g.save();
  g.strokeStyle = boja;
  g.globalAlpha *= 1 - k * k;
  g.lineCap = 'round';
  g.lineWidth = Math.max(0.8, r * 0.06);
  const e = izleti(k);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.2;
    const r1 = r * (1 + e * 0.45);
    const r2 = r1 + r * 0.3 * (1 - k);
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    g.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
    g.stroke();
    krug(g, x + Math.cos(a + 0.26) * r * (1 + e * 0.8), y + Math.sin(a + 0.26) * r * (1 + e * 0.8) + k * k * 14, r * 0.05 * (1.4 - k), boja);
  }
  g.restore();
}

/* ———————————————————————— štap za bâtonnage ———————————————————————— */
/** Štap kao klizač uz desni rub: glava gore, lopatica dolje. (0, 0) je dno lopatice; `okret` je vrtnja oko osi. */
function stap(g: G, h: number, k: number, okret: number, zlato: Zlato) {
  const c = 0.35 + 0.65 * Math.abs(Math.cos(okret));
  const w = 8.5 * k * c;
  const lop = 30 * k;
  g.save();
  g.lineJoin = 'round';
  const f = g.createLinearGradient(-w, 0, w, 0);
  f.addColorStop(0, zlato(0.72));
  f.addColorStop(0.4, zlato(1));
  f.addColorStop(1, zlato(0.6));
  g.fillStyle = f;
  g.beginPath();
  g.moveTo(-1.9 * k, -lop);
  g.bezierCurveTo(-w, -lop + 5 * k, -w, -6 * k, -w * 0.72, -1.5 * k);
  g.quadraticCurveTo(0, 2.4 * k, w * 0.72, -1.5 * k);
  g.bezierCurveTo(w, -6 * k, w, -lop + 5 * k, 1.9 * k, -lop);
  g.closePath();
  g.fill();
  g.fillRect(-1.9 * k, -h + 8 * k, 3.8 * k, h - lop - 7 * k);
  // rupice na lopatici (kroz njih prolazi talog) i prsten ispod glave
  g.fillStyle = 'rgba(20,8,14,.62)';
  for (const y of [-21, -13.5]) {
    g.beginPath();
    g.ellipse(0, y * k, 1.9 * k * c, 2.3 * k, 0, 0, TAU);
    g.fill();
  }
  krug(g, 0, -h + 5.5 * k, 5.5 * k, zlato(1));
  krug(g, -1.7 * k, -h + 3.9 * k, 1.5 * k, 'rgba(255,255,255,.55)');
  g.restore();
}
/** Vrtlog oko lopatice. `sprijeda`: samo bliža polovica (preko štapa). */
function vrtlog(g: G, x: number, y: number, w: number, vino: string, t: number, sprijeda: boolean) {
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const r = w * (1 - i * 0.27);
    const yy = y - i * 3.4;
    const a0 = t * (2.1 + i * 0.7) + i * 2;
    for (let j = 0; j < 2; j++) {
      const p = a0 + j * Math.PI;
      g.beginPath();
      let crta1 = false;
      for (let q = 0; q <= 1.001; q += 0.05) {
        const a = p + q * 2.5;
        const naprijed = Math.sin(a) > 0;
        if (naprijed !== sprijeda) {
          crta1 = false;
          continue;
        }
        const X = x + Math.cos(a) * r;
        const Y = yy + Math.sin(a) * r * 0.24;
        if (crta1) g.lineTo(X, Y);
        else g.moveTo(X, Y);
        crta1 = true;
      }
      g.strokeStyle = boji(i === 1 ? svj(vino, 0.3) : vino, 0.95 - i * 0.12);
      g.lineWidth = 3.1 - i * 0.6;
      g.stroke();
    }
  }
  g.restore();
}

/* ———————————————————————— grozd-baloni ———————————————————————— */
/** Raspored bobica (u polumjerima) – širok gore, šiljast dolje, kao grozd i kao svežanj balona. */
const BALONI: [number, number, number][] = [];
[4, 4, 3, 2, 1].forEach((n, red) => {
  for (let i = 0; i < n; i++) BALONI.push([(i - (n - 1) / 2) * 1.72 + (red === 1 ? 0.5 : 0) * (i % 2 ? 1 : -1) * 0.2, -(5 - red) * 1.5, 0.9 + sluc(red * 5 + i) * 0.2]);
});
function balon(g: G, x: number, y: number, r: number, vino: string, zlato: Zlato, a = 1) {
  g.save();
  g.globalAlpha *= a;
  const f = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  f.addColorStop(0, svj(vino, 0.5));
  f.addColorStop(0.45, vino);
  f.addColorStop(1, tam(vino, 0.45));
  krug(g, x, y, r, f);
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.strokeStyle = zlato(0.85);
  g.lineWidth = 1;
  g.stroke();
  g.beginPath();
  g.ellipse(x - r * 0.36, y - r * 0.42, r * 0.16, r * 0.28, 0.6, 0, TAU);
  g.fillStyle = 'rgba(255,255,255,.7)';
  g.fill();
  g.restore();
}
/** Svežanj: (x, y) je čvor uzica; `rep` duljina slobodnih uzica ispod čvora. */
function svezanj(g: G, x: number, y: number, k: number, vino: string, zlato: Zlato, t: number, rep: number, razlet = 0) {
  const R = 7.6 * k;
  const a0 = 1 - clamp(razlet * 1.3);
  g.save();
  g.lineCap = 'round';
  BALONI.forEach(([bx, by, br], i) => {
    const nj = sum(t * 1.3, i) * 1.3;
    const X = x + bx * R + nj;
    const Y = y - 20 * k + by * R + sum(t * 1.1, i + 9) * 0.9;
    if (a0 > 0) {
      g.beginPath();
      g.moveTo(X, Y + br * R);
      g.quadraticCurveTo(lerp(X, x, 0.55) + nj * 0.5, lerp(Y, y, 0.6), x, y);
      g.strokeStyle = zlato(0.5 * a0);
      g.lineWidth = 0.8;
      g.stroke();
    }
  });
  if (a0 > 0) {
    // rep uzica
    g.beginPath();
    for (let d = 0; d <= rep; d += 3) g.lineTo(x + Math.sin(d * 0.13 - t * 6) * Math.min(4, d * 0.09), y + d);
    g.strokeStyle = zlato(0.75 * a0);
    g.lineWidth = 1.1;
    g.stroke();
    krug(g, x, y, 1.9 * k, zlato(a0));
  }
  BALONI.forEach(([bx, by, br], i) => {
    const nj = sum(t * 1.3, i) * 1.3;
    const kut = Math.atan2(by + 4.2, bx);
    const d = razlet * (34 + sluc(i) * 60);
    const X = x + bx * R + nj + Math.cos(kut) * d + Math.sin(t * 3 + i) * razlet * 5;
    const Y = y - 20 * k + by * R + sum(t * 1.1, i + 9) * 0.9 - razlet * razlet * (40 + sluc(i + 4) * 160);
    balon(g, X, Y, br * R, vino, zlato);
  });
  if (a0 > 0) {
    g.globalAlpha *= a0;
    const v = y - 20 * k - 5 * 1.5 * R - R;
    grancica(g, [[x, v + 3], [x + 0.5, v - 4], [x + 2, v - 10]], 1, 2, 1.6, zlato(0.95));
    listic(g, x + 0.5, v - 3, -0.35, 15 * k, 1, zlato, 0.58, Math.sin(t) * 0.05);
    listic(g, x + 0.2, v - 1, Math.PI + 0.3, 12 * k, 1, zlato, 0.58, Math.sin(t + 1) * 0.05);
  }
  g.restore();
}

/* ———————————————————————— loza uz rub ———————————————————————— */
const osLoze = (W: number, y: number) => W - 27 + 7 * Math.sin(y * 0.0205) + 2.6 * Math.sin(y * 0.047 + 1);
/** Loza od `od` prema gore do `vrh` (koordinate stranice), a crta se samo između `y0` i `y1`. */
function lozaUzRub(g: G, W: number, od: number, vrh: number, y0: number, y1: number, zlato: Zlato, vino: string, t: number, zavrni: number) {
  const a = Math.max(vrh, y0 - 30);
  const b = Math.min(od, y1 + 30);
  if (b - a < 2) return;
  const p: T[] = [];
  for (let y = b; y > a; y -= 6) p.push([osLoze(W, y) + sum(t * 0.9 + y * 0.004, 1) * 0.8, y]);
  p.push([osLoze(W, a), a]);
  const uVrhu = a === vrh;
  grancica(g, p, 1, uVrhu ? 3 : 3, uVrhu ? 1.6 : 3, zlato(0.95));
  if (zavrni > 0) grancica(g, spiralaTocke(osLoze(W, vrh), vrh, -Math.PI / 2 - 0.5, 9, 7, 1.4, -1), zavrni, 1.6, 0.9, zlato(0.95));
  // listovi naizmjence, vitice i grozdići; rastu iza vrha
  const K = 31;
  for (let i = 1; ; i++) {
    const y = od - i * K;
    if (y < vrh) break;
    if (y > y1 + 40 || y < y0 - 40) continue;
    const k = clamp((y - vrh) / 110);
    const x = osLoze(W, y);
    const q = i % 2 ? -1 : 1;
    const nj = Math.sin(t * 0.9 + i) * 0.05;
    if (i % 5 === 3) {
      grancica(g, spiralaTocke(x, y, Math.PI + 0.45, 11, 5.2, 1.35, 1), k, 1.2, 0.8, zlato(0.85));
      continue;
    }
    if (i % 9 === 5) {
      const n = 6;
      for (let j = 0; j < n; j++) {
        const red = j < 3 ? 0 : j < 5 ? 1 : 2;
        const u = j < 3 ? j - 1 : j < 5 ? j - 3.5 : 0;
        const e = clamp(k * 1.6 - j * 0.1);
        if (e <= 0) continue;
        g.beginPath();
        g.arc(x - 13 + u * 6, y + 7 + red * 5.2, 3.1 * e, 0, TAU);
        g.fillStyle = vino;
        g.fill();
        g.strokeStyle = zlato(0.9);
        g.lineWidth = 0.9;
        g.stroke();
      }
    }
    // (listovi prema rubu su manji, da ne prijeđu na klizač)
    listic(g, x, y, q < 0 ? Math.PI + 0.5 : -0.62, q < 0 ? 19 + sluc(i) * 5 : 12 + sluc(i) * 2, k, zlato, 0.56, nj);
  }
}

/* ———————————————————————— u mirovanju ———————————————————————— */
/** Crtež u retku na dnu (koordinate stranice; `dno` je dno retka). */
export function mirna(g: G, id: IdejaId, m: Mirna) {
  const k = m.u / 6;
  const { x, dno, vino, zlato, t } = m;
  const u = m.let as (Let & { od?: number }) | null | undefined;
  const od = u?.od ?? -1;
  const leti = !!u && od >= 0;
  if (id === 'kap') {
    g.save();
    g.translate(x, dno - 9);
    g.scale(k, k);
    lokvica(g, 0, 0, 27, vino, t);
    if (!leti) stupac(g, 0, -1, visinaKapi(t) + (u ? 18 * meko(1 + od / 0.3) : 0), KAP_R, lerp(3.2, 1.1, u ? meko(1 + od / 0.3) : 0.1), vino);
    else {
      // ostatak stupca se vrati u lokvicu i zanjiše
      const h = 44 * Math.exp(-od * 5) * Math.cos(od * 15);
      if (h > 3) stupac(g, 0, -1, h, 4 * Math.exp(-od * 2), 2.4, vino);
    }
    g.restore();
  } else if (id === 'mjehuric') {
    g.save();
    lokvica(g, x, dno - 7, 24 * k, vino, t);
    for (let i = 0; i < 4; i++) {
      const q = (t * (0.28 + i * 0.05) + i * 0.27) % 1;
      mjehur(g, x + (i - 1.5) * 9 * k + Math.sin(t * 3 + i) * 2, dno - 8 - q * 26 * k, (1.6 + i * 0.5) * k, 1, Math.sin(q * Math.PI));
    }
    if (!leti) {
      const y = dno - 64 * k + Math.sin(t * 1.7) * 3.5 * k - (u ? 8 * meko(1 + od / 0.25) : 0);
      mjehur(g, x + Math.sin(t * 1.1) * 1.5, y, 27 * k, 1 + Math.sin(t * 2.3) * 0.025);
      siljakUMjehuru(g, x + Math.sin(t * 1.1) * 1.5, y, 27 * k, zlato, 1);
    }
    g.restore();
  } else if (id === 'stap') {
    const br = leti ? 0 : 1 + (u ? 3 * meko(1 + od / 0.35) : 0);
    const a = t * 2.2 * (u && !leti ? 1.6 : 1);
    vrtlog(g, x, dno - 12, 25 * k, vino, t * (leti ? 2.4 : br), false);
    if (!leti) {
      g.save();
      g.translate(x + Math.cos(a) * 7 * k, dno - 13 * k + Math.sin(a) * 1.8 * k);
      g.rotate(-Math.cos(a) * 0.055);
      stap(g, 118 * k, k, u ? (1 + od / 0.35) * 5 : Math.sin(t * 0.7) * 0.4, zlato);
      g.restore();
    }
    vrtlog(g, x, dno - 12, 25 * k, vino, t * (leti ? 2.4 : br), true);
  } else if (id === 'loza') {
    if (!leti) {
      const nj = Math.sin(t * 1.4) * 2;
      lozaUzRub(g, m.W, dno + 2, dno - 96 * k - nj, dno - 400, dno + 40, zlato, vino, t, 1);
    }
  } else if (!leti) {
    // teret: mali čep na uzici; svežanj vuče gore
    const y = dno - 24 * k + Math.sin(t * 1.5) * 2.5;
    const xx = x + Math.sin(t * 0.8) * 2.5;
    g.beginPath();
    g.moveTo(xx, y);
    g.quadraticCurveTo(lerp(xx, x, 0.5) + Math.sin(t * 2) * 1.5, lerp(y, dno - 9 * k, 0.6), x, dno - 9 * k);
    g.strokeStyle = zlato(0.8);
    g.lineWidth = 1;
    g.stroke();
    svezanj(g, xx, y, k, vino, zlato, t, 0);
    g.save();
    g.translate(x, dno - 1);
    cepic(g, 5 * k, 9 * k);
    g.restore();
  } else {
    g.save();
    g.translate(x, dno - 1);
    cepic(g, 5 * k, 9 * k);
    g.restore();
  }
}
function cepic(g: G, w: number, h: number) {
  const f = g.createLinearGradient(-w, 0, w, 0);
  f.addColorStop(0, '#A9764C');
  f.addColorStop(0.35, '#DDB283');
  f.addColorStop(1, '#8F5E37');
  g.beginPath();
  g.rect(-w, -h, w * 2, h);
  g.fillStyle = f;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 0.9;
  g.stroke();
}

/* ———————————————————————— u letu ———————————————————————— */
export function letIdeje(id: IdejaId, o: Ulaz & { dno: number }): Let & { od: number } {
  const k = o.u / 6;
  const tp = id === 'loza' ? 0.02 : id === 'stap' ? 0.35 : 0.3;
  // odakle polijeće (sredina predmeta, koordinate stranice)
  const od0 = o.dno - (id === 'kap' ? 9 + visinaKapi(0) * k : id === 'mjehuric' ? 72 * k : id === 'stap' ? 13 * k : id === 'loza' ? 96 * k : 24 * k);
  // (visina po kojoj se gleda crta: gornji dio predmeta)
  const visina = id === 'stap' ? 118 * k : id === 'baloni' ? 90 * k : 0;
  const pg = pogon(o, tp, od0 - visina * 0.5, id === 'loza' ? 260 : id === 'kap' ? 520 : 300);
  const p = pg.p;
  const mali = Array.from({ length: 9 }, (_, i) => ({ d: 34 + i * 19 + sluc(i) * 14, r: 2 + sluc(i + 3) * 4.2, q: sluc(i + 7) * TAU }));
  const L: Let & { od: number } = {
    t: 0,
    S: o.S0,
    od: -tp,
    boca: { trese: 0, izvucen: 0, cep: true, puna: 1, pjena: 0 },
    prekini(S) {
      p.stoji = true;
      p.S = L.S = S;
    },
    putuje: () => !p.stoji && p.t < p.put.T,
    korak(dt) {
      pg.korak(dt);
      L.t = p.t;
      L.S = p.S;
      L.od = p.od;
      L.ispred = id === 'kap' && !!p.slobodan;
      if (L.putuje()) return true;
      const s = p.slobodan ? p.t - p.slobodan : 0;
      if (id === 'kap' && o.casa) return !p.slobodan ? p.stoji && od0 - p.X - p.S > -80 : s < 1.9;
      if (id === 'mjehuric') return !p.slobodan ? od0 - p.X - p.S > -80 : s < 1.2;
      if (id === 'stap') return s < 0.95 && od0 - p.X - p.S > -160;
      if (id === 'loza') return p.t < p.put.T + 2.6 && !(p.stoji && p.t > zaust + 2);
      return od0 - p.X - p.S > -320 && s < 2.4;
    },
    crtaj(g) {
      const { od, S, t } = p;
      if (od < 0) return;
      const y = od0 - p.X - S;
      const s = p.slobodan ? t - p.slobodan : 0;
      if (id === 'kap') crtajKap(g, y, s, od);
      else if (id === 'mjehuric') {
        const nj = Math.sin(t * 2.6) * 5 * meko(od / 0.6);
        // manji mjehurići kasne za velikim
        mali.forEach((m, i) => {
          const yy = y + m.d * (0.6 + 0.4 * meko(od / 1)) * (1 + meko(od / 4) * 0.5) + 24;
          const kas = s - i * 0.07 - 0.05;
          const xx = o.x + Math.sin(t * (2.1 + i * 0.3) + m.q) * (5 + m.r);
          const a = meko((od - i * 0.05) / 0.3);
          if (kas <= 0) mjehur(g, xx, yy, m.r * k, 1, a);
          else prsne(g, xx, yy + (p.V * 0), m.r * k, kas / 0.3, 'rgba(236,230,236,.9)');
        });
        if (!s) {
          mjehur(g, o.x + nj, y, 27 * k, 1 + Math.sin(t * 7) * 0.05 * Math.exp(-od * 1.2) + Math.sin(t * 2.9) * 0.025);
          siljakUMjehuru(g, o.x + nj, y, 27 * k, o.zlato, 1);
        } else prsne(g, o.x + nj, o.crta - S + (y - (od0 - S - p.X)), 27 * k, s / 0.5, 'rgba(240,235,240,.95)');
      } else if (id === 'stap') crtajStap(g, y, s, od);
      else if (id === 'loza') {
        const kraj = o.crta - 34;
        const vrh = Math.max(kraj, od0 - p.X);
        const gotovo = vrh === kraj ? 1 : 0;
        zavrti += ((gotovo ? 1 : 0.35) - zavrti) * 0.05;
        const a = p.stoji ? 1 - meko((t - zaust) / 1.6) : 1 - meko((t - p.put.T - 0.9) / 1.6);
        if (a <= 0) return;
        g.save();
        g.globalAlpha = a;
        g.translate(0, -S);
        lozaUzRub(g, o.W, o.dno + 2, vrh, S, S + o.H, o.zlato, o.vino, t, zavrti);
        g.restore();
      } else {
        const r = s ? izleti(s / 1.6) * 1.0 : 0;
        svezanj(g, o.x + Math.sin(t * 1.3) * 5 * meko(od / 0.8), y, k, o.vino, o.zlato, t, 34 * k * meko(od / 0.5), r);
      }
      if (p.stoji && !zaust) zaust = t;
    },
  };
  let zavrti = 1;
  let zaust = 0;
  function crtajKap(g: G, y: number, s: number, od: number) {
    const r = KAP_R * k;
    const c = o.casa;
    if (!s || !c) {
      // trag iza kapi: tanka nit koja se stanji i raspadne u kapljice
      const dulj = Math.min(p.X * 0.92, 230);
      const f = g.createLinearGradient(0, y, 0, y + dulj);
      f.addColorStop(0, o.vino);
      f.addColorStop(0.6, boji(o.vino, 0.75));
      f.addColorStop(1, boji(o.vino, 0));
      g.beginPath();
      for (let d = r; d <= dulj; d += 6) g.lineTo(o.x - 2.6 * k * (1 - d / dulj) ** 0.8 + Math.sin(d * 0.05 - p.t * 2) * 0.8, y + d);
      for (let d = dulj; d >= r; d -= 6) g.lineTo(o.x + 2.6 * k * (1 - d / dulj) ** 0.8 + Math.sin(d * 0.05 - p.t * 2) * 0.8, y + d);
      g.closePath();
      g.fillStyle = f;
      g.fill();
      for (let i = 0; i < 4; i++) kap(g, o.x + (i % 2 ? 1.5 : -1.5), y + dulj * (0.72 + i * 0.13), (2.3 - i * 0.4) * k * meko(od / 1), 1.5, o.vino);
      kap(g, o.x, y, r * (1 + 0.05 * Math.sin(p.t * 9) * Math.exp(-od)), 1.34, o.vino);
      return;
    }
    // preko ruba u čašu
    const S = p.S;
    const T1 = 0.95;
    const u = clamp(s / T1);
    if (u < 1) {
      const e = u < 0.55 ? izleti(u / 0.55) * 0.55 : 0.55 + ((u - 0.55) / 0.45) ** 1.7 * 0.45;
      const at = (q: number): T => {
        const w = 1 - q;
        const P0: T = [o.x, o.crta];
        const P1: T = [o.x + 4, c.rub - 90];
        const P2: T = [c.x + 6, c.rub - 130];
        const P3: T = [c.x, c.vino];
        return [w * w * w * P0[0] + 3 * w * w * q * P1[0] + 3 * w * q * q * P2[0] + q * q * q * P3[0], w * w * w * P0[1] + 3 * w * w * q * P1[1] + 3 * w * q * q * P2[1] + q * q * q * P3[1]];
      };
      const [X, Y] = at(e);
      const [X2, Y2] = at(Math.max(0, e - 0.03));
      const sm = lerp(1, 0.62, u);
      for (let i = 4; i >= 1; i--) {
        const [a, b] = at(Math.max(0, e - i * 0.04));
        krug(g, a, b - S, r * sm * (0.55 - i * 0.11), boji(o.vino, 0.8 - i * 0.14));
      }
      g.save();
      g.translate(X, Y - S);
      g.rotate(Math.atan2(Y - Y2, X - X2) + Math.PI / 2);
      kap(g, 0, 0, r * sm, 1.3, o.vino);
      g.restore();
      return;
    }
    // krugovi na vinu u čaši i par kapljica
    const q = (s - T1) / 0.9;
    if (q > 1) return;
    g.save();
    g.translate(c.x, c.vino - S);
    for (let i = 0; i < 3; i++) {
      const a = clamp(q * 1.5 - i * 0.2);
      if (a <= 0 || a >= 1) continue;
      g.beginPath();
      g.ellipse(0, 0, c.hw * 0.86 * izleti(a), c.hw * 0.86 * izleti(a) * 0.16, 0, 0, TAU);
      g.strokeStyle = boji(svj(o.vino, 0.55), 0.85 * (1 - a));
      g.lineWidth = 1.6 * (1 - a * 0.5);
      g.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const v = (i - 2) * 15;
      const a = q * 1.25;
      if (a >= 1) continue;
      krug(g, v * a, -(46 - Math.abs(i - 2) * 9) * 4 * a * (1 - a) * 0.7, 2 * (1 - a * 0.4), o.vino);
    }
    g.restore();
  }
  function crtajStap(g: G, y: number, s: number, od: number) {
    // na crti štap krene prema klizaču uz desni rub i ondje nestane u njemu
    const e = meko(s / 0.9);
    const h = 118 * k;
    const X = lerp(o.x, o.W - 8, e);
    const Y = lerp(y, 8 + 70, e) + (s ? 0 : 0);
    const m = lerp(k, 0.55, e);
    const okret = p.t * 10;
    const vrpca = (sprijeda: boolean) => {
      const dulj = Math.min(210, p.X * 0.9) * (1 - e);
      if (dulj < 6) return;
      g.lineCap = 'round';
      for (const z of [0, Math.PI]) {
        let pen = false;
        g.beginPath();
        const od1 = -46 * k;
        for (let d = od1; d <= dulj; d += 2.5) {
          const q = clamp(d / dulj);
          const faza = d * 0.115 + p.t * 9 + z;
          const A = (11 * k * (1 - q * 0.75)) * clamp((d - od1) / 20);
          if (Math.cos(faza) > 0 !== sprijeda) {
            pen = false;
            continue;
          }
          const a = X + Math.sin(faza) * A;
          const b = Y + d;
          if (pen) g.lineTo(a, b);
          else g.moveTo(a, b);
          pen = true;
        }
        g.strokeStyle = boji(sprijeda ? svj(o.vino, 0.14) : tam(o.vino, 0.2), 0.95 * (1 - e));
        g.lineWidth = 3.4 * k * (1 - e * 0.6);
        g.stroke();
      }
    };
    vrpca(false);
    g.save();
    g.translate(X, Y);
    g.globalAlpha = 1 - meko((s - 0.72) / 0.22);
    stap(g, h, m, okret * (1 - e), o.zlato);
    g.restore();
    vrpca(true);
    // kapljice koje odlete s vrtnje
    for (let i = 0; i < 5; i++) {
      const q = (p.t * 1.4 + i * 0.2) % 1;
      const a = (1 - q) * (1 - e) * meko(od / 0.5);
      if (a > 0.03) krug(g, X + (i % 2 ? 1 : -1) * (9 + q * 16) * k, Y + 20 + i * 24 + q * 10, 1.5 * a, boji(o.vino, a));
    }
  }
  return L;
}
