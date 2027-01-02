// Primjeri „Na vrh analize”: deset malih ikona uz naziv podkategorije. Boca se sitno zatrese, čep izleti s malo vina (u istom
// omjeru kao iz velike boce), pa se boca nagne i toči kao i dosad. Mjere su iste kao u ikoni aplikacije (`Spill.tsx`).
import { boji, clamp, type G, INK, izleti, krug, lerp, meko, sluc, sum, TAU } from './crtez';
import { mix } from '../theme';

export const MALE = [
  { id: 'sada', ime: 'Kao sada', opis: 'Ikona iz aplikacije: boca se samo nagne i toči.' },
  { id: 'drhtaj', ime: 'Sitan drhtaj', opis: 'Boca se sitno zatrese, čep izleti ravno uvis, za njim tanak mlaz.' },
  { id: 'vrije', ime: 'Vrije', opis: 'U boci se dižu mjehurići, trese se sve jače i pukne uz kapljice.' },
  { id: 'njihalo', ime: 'Njihalo', opis: 'Boca se zanjiše lijevo-desno; čep odleti ukoso, u luku.' },
  { id: 'poskoci', ime: 'Poskoci', opis: 'Boca triput poskoči, a kod trećeg doskoka čep izleti.' },
  { id: 'polako', ime: 'Polako van', opis: 'Čep se korak po korak izvlači iz grla, pa tiho iskoči.' },
  { id: 'pjena', ime: 'Pjena', opis: 'Za čepom preko grla krene pjena, kao kod pjenušca.' },
  { id: 'ucasu', ime: 'Čep u čašu', opis: 'Čep u luku padne u čašu i pluta na vinu dok je opis otvoren.' },
  { id: 'poslovima', ime: 'Po slovima', opis: 'Čep odskakuje po slovima naziva kao loptica.' },
  { id: 'vadicep', ime: 'Mali vadičep', opis: 'Maleni vadičep se uvrne, izvuče čep i odleti s njim.' },
  { id: 'vodoskok', ime: 'Vodoskok', opis: 'Boca se ne naginje: mlaz u luku puni čašu, a čep pleše na njemu.' },
] as const;
export type MalaId = (typeof MALE)[number]['id'];

const BOWL = 'M6 3 H18 C18 10 15.5 13 12 13 C8.5 13 6 10 6 3Z';
const STEM = 'M12 13 V20 M8.5 21 H15.5';
const BOCA = 'M15 -6 H19 V0 C21 1.2 21 2.4 21 4 V12 H13 V4 C13 2.4 13 1.2 15 0Z';
let put: { bowl: Path2D; stem: Path2D; boca: Path2D } | null = null;
const P = () => (put ??= { bowl: new Path2D(BOWL), stem: new Path2D(STEM), boca: new Path2D(BOCA) });

/** Kad boca pukne (s od dodira) i kad se počne naginjati. */
export const PUKNE: Record<MalaId, number> = { sada: 0, drhtaj: 0.42, vrije: 0.62, njihalo: 0.72, poskoci: 0.66, polako: 0.86, pjena: 0.4, ucasu: 0.4, poslovima: 0.4, vadicep: 0.8, vodoskok: 0.4 };

export type Scena = {
  /** s od dodira (ili od početka prolaska); manje od 0 = miruje. */
  t: number;
  /** Boca nagnuta, vino u čaši, čaša prevrnuta (0–1, već omekšano). */
  toci: number;
  pun: number;
  prev: number;
  /** Čep se vraća u grlo (0 = nema ga, 1 = u boci). */
  cep: number;
  /** Puca jer stranica putuje pored nje: ne toči se. */
  prolaz: boolean;
  ink: string;
  vino: string;
  /** Tekuće vrijeme za mlaz i pjenu. */
  sad: number;
};

function cepic(g: G, x: number, y: number, kut = 0, a = 1) {
  if (a <= 0.01) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(kut);
  const f = g.createLinearGradient(-1.55, 0, 1.55, 0);
  f.addColorStop(0, '#A9764C');
  f.addColorStop(0.38, '#E0B889');
  f.addColorStop(1, '#94613A');
  g.beginPath();
  g.rect(-1.5, -2.5, 3, 5);
  g.fillStyle = f;
  g.fill();
  g.lineWidth = 0.55;
  g.strokeStyle = INK;
  g.stroke();
  g.restore();
}
/** Mali mlaz od `y0` (rep, dolje) do `y1` (čelo, gore): pun u sredini, tanak na repu. */
function mlazic(g: G, x: number, y0: number, y1: number, w: number, vino: string, a = 1, nj = 0) {
  if (y0 - y1 < 0.6 || a <= 0.01) return;
  g.save();
  g.globalAlpha *= a;
  g.beginPath();
  g.moveTo(x, y0);
  const s = (y0 - y1) / 3;
  g.bezierCurveTo(x - w * 0.6 + nj, y0 - s, x - w + nj, y1 + s, x - w, y1 + w);
  g.quadraticCurveTo(x - w, y1, x, y1 - w * 0.4);
  g.quadraticCurveTo(x + w, y1, x + w, y1 + w);
  g.bezierCurveTo(x + w + nj, y1 + s, x + w * 0.6 + nj, y0 - s, x, y0);
  g.fillStyle = vino;
  g.fill();
  g.restore();
}
const V0 = 158;
const GR = 430;
/** Visina čepa (jedinice iznad grla) `p` s nakon pucnja. */
const uvis = (p: number, v = V0) => v * p - (GR * p * p) / 2;

/** Mlaz i kapljice iza čepa koji leti ravno uvis. */
function hitac(g: G, s: Scena, p: number, o: { v?: number; w?: number; kapi?: number; x?: number } = {}) {
  const { v = V0, w = 0.75, kapi = 3, x = 17 } = o;
  const trag = 0.17;
  const a = 1 - meko((p - 0.26) / 0.24);
  const celo = uvis(Math.min(p, v / GR), v) - 1.5;
  const rep = Math.max(0, uvis(Math.min(Math.max(0, p - trag), v / GR), v));
  mlazic(g, x, -6.4 - rep, -6.4 - Math.max(0, celo), w, s.vino, a, sum(s.sad * 9, 3) * 0.3);
  for (let i = 0; i < kapi; i++) {
    const q = p - 0.05 - i * 0.03;
    if (q <= 0 || q > 0.62) continue;
    krug(g, x + (i % 2 ? 1 : -1) * (8 + sluc(i) * 12) * q, -7 - uvis(q, v * (0.62 + sluc(i + 5) * 0.3)), 0.62 * (1 - q * 0.9), boji(s.vino, 1 - meko((q - 0.35) / 0.27)));
  }
}

type Drhtaj = { x: number; y: number; kut: number; sx: number; sy: number; van: number };
function prijePucnja(id: MalaId, t: number, tp: number): Drhtaj {
  const d: Drhtaj = { x: 0, y: 0, kut: 0, sx: 1, sy: 1, van: 0 };
  if (t < 0) return d;
  const k = clamp(t / tp);
  // (nakon pucnja se još malo njiše)
  const j = t < tp ? 0.35 + 0.65 * meko(k) : 0.8 * Math.exp(-(t - tp) * 9);
  const sitno = (m: number) => {
    d.x = sum(t * 62, 1) * 0.42 * j * m;
    d.kut = sum(t * 55, 4) * 0.055 * j * m;
  };
  if (id === 'vrije') {
    sitno(1.5 * (0.4 + k));
    d.sx = 1 + Math.sin(t * 41) * 0.035 * j;
    d.sy = 1 - Math.sin(t * 41) * 0.03 * j;
  } else if (id === 'njihalo') d.kut = (t < tp ? 0.24 * meko(t / 0.2) * (0.6 + 0.4 * k) : 0.24 * Math.exp(-(t - tp) * 5)) * Math.sin(((t - tp) / 0.36) * TAU + Math.PI / 2);
  else if (id === 'poskoci') {
    const hop = tp / 3;
    if (t < tp) {
      const q = (t % hop) / hop;
      d.y = -4 * q * (1 - q) * (2 + 1.4 * Math.floor(t / hop));
      const sp = Math.min(q, 1 - q);
      d.sy = 1 - 0.13 * clamp(1 - sp / 0.14);
    } else d.sy = 1 - 0.16 * Math.exp(-(t - tp) * 11) * Math.cos((t - tp) * 26);
    d.sx = 2 - d.sy;
  } else if (id === 'polako') {
    const kor = [0.16, 0.38, 0.6].reduce((a, q) => a + meko((t - q * tp - 0.02) / 0.09), 0);
    d.van = t < tp ? kor / 3 : 0;
    d.x = sum(t * 60, 1) * 0.24 * (t < tp ? 1 : 0);
  } else if (id === 'vadicep') {
    d.van = t < tp ? meko((t - 0.5) / (tp - 0.5)) : 0;
    d.x = sum(t * 48, 2) * 0.2 * (t > 0.2 && t < tp ? 1 : 0);
    d.y = t < tp ? -0.5 * d.van : 0.7 * Math.exp(-(t - tp) * 12);
  } else sitno(1);
  return d;
}

/** Mali vadičep: (0, 0) je vrh čepa; `dub` koliko je svrdlo već u čepu (0–1). */
function vadicepic(g: G, x: number, y: number, okret: number, a: number, kut = 0) {
  if (a <= 0.01) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(kut);
  g.lineCap = 'round';
  g.strokeStyle = '#D8D0D6';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(0, -5.4);
  for (let q = 0; q <= 1.001; q += 0.1) g.lineTo(Math.sin(q * 9 + okret) * 0.9, -4 + q * 4);
  g.stroke();
  const w = 0.8 + 3.2 * Math.abs(Math.cos(okret * 0.5));
  g.beginPath();
  g.moveTo(-w, -5.8);
  g.lineTo(w, -5.8);
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.stroke();
  g.strokeStyle = '#8A4A55';
  g.lineWidth = 1.7;
  g.stroke();
  g.restore();
}

export function crtajMalu(g: G, id: MalaId, s: Scena) {
  const p = P();
  const tp = PUKNE[id];
  const od = s.t - tp;
  const puko = s.t >= 0 && od >= 0;
  const g0 = g.globalAlpha;
  // ——— čaša (lijevo) ———
  const razina = 13.5 - 5.5 * clamp(s.pun * 1.3 - 0.3) * (1 - s.prev);
  const uCasi = id === 'ucasu' && puko && !s.prolaz && s.cep < 1;
  g.save();
  g.translate(-3, 3);
  g.scale(0.85, 0.85);
  g.translate(8.5, 21);
  g.rotate((-62 * s.prev * Math.PI) / 180);
  g.translate(-8.5, -21);
  if (razina < 13.4) {
    g.save();
    g.clip(p.bowl);
    const v = id === 'vodoskok' || uCasi ? Math.sin(s.sad * 5) * 0.35 : 0;
    g.fillStyle = s.vino;
    g.beginPath();
    g.moveTo(3, razina + v);
    g.quadraticCurveTo(7.5, razina - 1.2 - v, 12, razina);
    g.quadraticCurveTo(16.5, razina + 1.2 + v, 21, razina - v);
    g.lineTo(21, 16);
    g.lineTo(3, 16);
    g.fill();
    g.restore();
  }
  g.strokeStyle = s.ink;
  g.lineWidth = 1.4;
  g.stroke(p.bowl);
  g.lineCap = 'round';
  g.stroke(p.stem);
  g.restore();

  // ——— mlaz iz nagnute boce ———
  const mlaz = id === 'vodoskok' ? 0 : clamp((s.toci - 0.55) / 0.3);
  if (mlaz > 0) {
    g.save();
    g.globalAlpha = g0 * mlaz;
    g.strokeStyle = s.vino;
    g.lineWidth = 1.3;
    g.lineCap = 'round';
    g.setLineDash([2.2, 1.4]);
    g.lineDashOffset = -s.sad * 9;
    g.beginPath();
    g.moveTo(10.6, 1.5);
    g.bezierCurveTo(10.2, 4, 10, 6, 10, 9);
    g.stroke();
    g.restore();
  }

  // ——— ono iza boce: mlaz uvis i čep koji leti ———
  const d = prijePucnja(id, s.t, tp);
  const leti = puko && s.cep <= 0;
  if (leti) {
    if (id === 'vodoskok' && !s.prolaz) vodoskok(g, s, od);
    else if (id === 'njihalo') {
      g.save();
      g.translate(17, 12);
      g.rotate(0.24);
      g.translate(-17, -12);
      hitac(g, s, od);
      g.restore();
      cepic(g, 21 + 34 * od, -9 - uvis(od), 0.24 + od * 9, 1 - meko((od - 0.5) / 0.28));
    } else if (id === 'ucasu' && !s.prolaz) {
      hitac(g, s, od, { v: 120, kapi: 2 });
      cepUCasi(g, s, od);
    } else if (id === 'poslovima' && !s.prolaz) {
      hitac(g, s, od, { v: 120, kapi: 2 });
      poSlovima(g, od);
    } else if (id === 'vadicep') {
      hitac(g, s, od, { v: 185 });
      const y = -8.9 - uvis(od, 185);
      const a = 1 - meko((od - 0.42) / 0.22);
      cepic(g, 17 + 5 * od, y, od * 2.2, a);
      vadicepic(g, 17 + 5 * od + Math.sin(od * 2.2) * 2.5, y - Math.cos(od * 2.2) * 2.5, 8 + od * 16, a, od * 2.2);
    } else if (id === 'polako') {
      hitac(g, s, od, { v: 96, w: 0.6, kapi: 2 });
      cepic(g, 17 + 9 * od, -10.5 - uvis(od, 96), od * 5, 1 - meko((od - 0.34) / 0.22));
    } else {
      hitac(g, s, od, id === 'vrije' ? { w: 1.05, kapi: 7 } : id === 'pjena' ? { w: 0.9, kapi: 4 } : {});
      cepic(g, 17 + 7 * od, -8.5 - uvis(od), od * 6.5, 1 - meko((od - 0.5) / 0.26));
    }
  }

  // ——— boca ———
  g.save();
  g.translate(17, 4);
  g.rotate((-58 * (id === 'vodoskok' ? 0 : s.toci) * Math.PI) / 180);
  g.translate(0, 8);
  g.translate(d.x, d.y);
  g.rotate(d.kut);
  g.scale(d.sx, d.sy);
  g.translate(-17, -12);
  if (!puko || s.cep > 0) {
    // u grlu (ili se u njega vraća odozgo)
    const pad = puko ? 1 - s.cep : 0;
    const y = -5.9 - 3.1 * d.van - (pad > 0 ? 17 * pad * pad : 0);
    cepic(g, 17, y, 0, puko ? clamp(s.cep * 2.2) : 1);
    if (id === 'vadicep' && !puko && s.t >= 0) {
      const dolje = meko(s.t / 0.2);
      vadicepic(g, 17, y - 2.5 - (1 - dolje) * 13 - 3.4 * (1 - clamp((s.t - 0.18) / 0.3)), 8 - (1 - clamp((s.t - 0.18) / 0.34)) * 15, dolje);
    }
  }
  g.fillStyle = '#2B4A2E';
  g.fill(p.boca);
  if (id === 'vrije' && s.t >= 0 && od < 0.5) {
    g.save();
    g.clip(p.boca);
    for (let i = 0; i < 7; i++) {
      const q = (s.t * (1.5 + sluc(i)) + sluc(i + 3)) % 1;
      krug(g, 14.4 + sluc(i + 9) * 5.2, 12 - q * 15, 0.45 + sluc(i) * 0.5, `rgba(226,240,220,${0.85 * clamp(s.t / 0.15) * (1 - clamp(od / 0.5))})`);
    }
    g.restore();
  }
  g.strokeStyle = s.ink;
  g.lineWidth = 1;
  g.lineJoin = 'round';
  g.stroke(p.boca);
  if (id === 'pjena' && puko && s.cep <= 0) {
    const k = meko(od / 0.25) * (1 - meko((od - 1.1) / 1.2));
    if (k > 0.02) {
      const B: [number, number, number][] = [[-1.5, -6.6, 1.5], [1.3, -6.9, 1.6], [0, -7.9, 1.7], [-2.3, -5.2, 1.3], [2.5, -5, 1.35], [2.7, -3.2, 1.15], [-2.5, -3.4, 1], [2.6, -1.6, 0.8]];
      B.forEach(([x, y, r], i) => {
        const kk = clamp(k * 1.9 - i * 0.11);
        if (kk > 0) krug(g, 17 + x + Math.sin(s.sad * 5 + i) * 0.14, y + (1 - k) * 1.2, r * kk, i % 3 ? '#FFF6E6' : '#F3E2C8');
      });
    }
  }
  g.restore();
}

/** Čep koji u luku padne u čašu i ondje pluta. */
function cepUCasi(g: G, s: Scena, od: number) {
  const T = 0.5;
  const q = clamp(od / T);
  const casa = { x: 7.2, y: 8.6 };
  const a = clamp(1 - s.prev * 2.5);
  if (q < 1) {
    cepic(g, lerp(17, casa.x, q), lerp(-8.5, casa.y, q) - 4 * 15 * q * (1 - q), -q * 7.3, 1);
    return;
  }
  const r = od - T;
  const razina = 3 + 0.85 * (13.5 - 5.5 * clamp(s.pun * 1.3 - 0.3));
  const y = Math.min(12.4, razina) - 0.2 + Math.exp(-r * 5) * Math.sin(r * 22) * 1.3 + Math.sin(s.sad * 2.4) * 0.3;
  cepic(g, casa.x + Math.sin(s.sad * 1.7) * 0.5, y, -7.3 + Math.sin(s.sad * 2) * 0.09, a);
}
/** Tri odskoka ulijevo, po slovima naziva. */
function poSlovima(g: G, od: number) {
  const KOR: [number, number, number, number, number][] = [
    // od x, do x, od y, do y, visina luka
    [17, -7, -8.5, -0.5, 17],
    [-7, -24, -0.5, 1, 10],
    [-24, -39, 1, 0, 7],
    [-39, -52, 0, 1.5, 5],
  ];
  const T = [0.4, 0.32, 0.28, 0.26];
  let t = od;
  for (let i = 0; i < KOR.length; i++) {
    if (t < T[i] || i === KOR.length - 1) {
      const q = clamp(t / T[i]);
      const [x0, x1, y0, y1, h] = KOR[i];
      cepic(g, lerp(x0, x1, q), lerp(y0, y1, q) - 4 * h * q * (1 - q), -od * 10, i === KOR.length - 1 ? 1 - q : 1);
      return;
    }
    t -= T[i];
  }
}
/** Mlaz iz uspravne boce u luku pada u čašu, a čep pleše na vrhu luka. Kad se opis zatvori, mlaz se spusti. */
function vodoskok(g: G, s: Scena, od: number) {
  const k = meko(od / 0.28) * clamp(s.toci * 6);
  const h = (14 + Math.sin(s.sad * 7) * 0.9 + Math.sin(s.sad * 11.3) * 0.5) * k;
  if (k > 0.02) {
    const pada = clamp((od - 0.2) / 0.3);
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = s.vino;
    for (const [w, a, pomak] of [[1.35, 1, 0], [0.6, 0.55, 0.9]] as const) {
      g.beginPath();
      for (let q = 0; q <= 0.5 + 0.5 * pada + 0.001; q += 0.04) {
        const x = lerp(17, 7.4, q * q * (3 - 2 * q)) + pomak * Math.sin(q * 9 + s.sad * 12) * 0.5;
        const y = q < 0.5 ? -6.4 - h * (1 - (1 - q * 2) ** 2) : lerp(-6.4 - h, 9, ((q - 0.5) * 2) ** 2);
        if (q === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.globalAlpha = a * k;
      g.lineWidth = w;
      g.stroke();
    }
    g.restore();
  }
  const skok = od < 0.5 ? uvis(Math.min(od, 0.36), 110) * (1 - meko((od - 0.3) / 0.2)) : 0;
  cepic(g, 13.6 + Math.sin(s.sad * 6.2) * 0.9, -8.9 - Math.max(h, skok) + Math.sin(s.sad * 9) * 0.5, Math.sin(s.sad * 5.1) * 0.5 + izleti(clamp(od)) * 0.3, 1);
}
export const tamnije = (c: string) => mix(c, '#12040A', 0.3);
