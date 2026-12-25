import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { SText } from './Txt';
import { useK } from '../textScale';
import { body, mix } from '../theme';
import { T, textWidth, useFontsTick } from './ui';

// Vinova loza-puzavica na stranici kategorije: JEDNA loza kroz sve stavke. Svaka stavka crta svoj dio – dolazak
// uz rub (pokraj svog naziva), zavoj ispod naziva, kordonac preko širine s grozdovima (grozdovi rastu na mjestima
// odgovora, veličina prati udio recenzija) i odlazak niz suprotni rub do sljedeće stavke. Stavke zato naizmjence
// počinju slijeva i zdesna, a loza klizi po zaslonu kao puzavica. Na spoju dviju stavki loza je okomita, na istom
// mjestu i iste debljine, pa se dijelovi spajaju bez šava; od debla (gore lijevo) prema kraju se stanjuje.
// Oblik je nepravilan, ali ponovljiv: sve „slučajno” dolazi iz sjemena (stavka, odgovori, širina, strana), pa isto
// vino uvijek ima istu lozu, a susjedne stavke različite.

const WOOD = '#7B5A3C';
const WOOD_HI = '#A67F57';
/** Svjetliji pramen uz osvijetljeni rub loze: neprozirna smjesa (a ne prozirna crta), pa se na spoju dviju
 *  stavki, gdje se crteži preklapaju za 1 px, ne zbroji u svjetliju crticu. */
const WOOD_LIT = mix(WOOD, WOOD_HI, 0.7);
const LEAF = '#4E6B3D';
const LEAF_BACK = '#3A5230';
const LEAF_VEIN = '#7C9A62';
const TAU = Math.PI * 2;

/** Rub stranice kategorije oko retka stavke (CatPage): loza ide i preko njega, do ruba zaslona. */
export const VINE_PAD = 20;
/** Okomiti dijelovi loze (spojevi stavki) idu ovoliko od ruba stranice – podalje od štapa za listanje uz desni rub. */
const EDGE = 26;
/** Uvlaka naziva od ruba retka na strani s koje loza dolazi (slova počinju 13 px od osi loze). */
export const NAME_IN = EDGE + 13 - VINE_PAD;
/** Mjesto za bocu i čašu desno od naziva. */
export const ICON_W = 45;
/** Kordonac počinje ovoliko ispod naziva: list i vitica iznad njega ne dosežu slova. */
const Y0 = 18;
/** Visina pojasa za natpis grozda (ispod loze). */
const LABEL_H = 26;
/** Smjer prema svjetlu (gore lijevo) – svjetliji pramen ide uz tu stranu loze. */
const LIGHT = [-0.41, -0.91];

export type VineSlot = {
  id: string;
  label: string;
  n: number;
  pct: number;
  /** Istaknut grozd (medijan ili najčešći odgovor). */
  on: boolean;
  /** Vlastita boja grozda (npr. za stavku Boja). */
  colour?: string;
};

export type VineSide = 'l' | 'r';
/** Stavke naizmjence: prva počinje slijeva (loza kreće slijeva na vrhu), druga zdesna, treća opet slijeva… */
export const vineSide = (idx: number): VineSide => (idx % 2 ? 'r' : 'l');
/** Debljina loze na vrhu stavke idx (na spoju s prethodnom): od debla prema kraju se stanjuje. */
const thickAt = (idx: number) => 1.9 + 3.3 * Math.pow(0.78, idx);

function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** FNV-1a: sjeme iz teksta – isti tekst uvijek daje isto sjeme, a malo drukčiji sasvim drugo. */
function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** Lehmerov generator (Park–Miller): ponovljiv niz brojeva u (0, 1) – pri crtanju nikad Math.random. */
function lehmer(seed: number): () => number {
  let x = (seed % 2147483646) + 1;
  return () => (x = (x * 48271) % 2147483647) / 2147483647;
}

const f1 = (v: number) => v.toFixed(1);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

/** Točka kubične Bézierove krivulje (P0, P1, P2, P3) za t ∈ [0, 1]. */
function bez(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, t: number): [number, number] {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3];
}

/**
 * Spirala (vitica, zavojak na kraju loze): kreće iz (x, y) u smjeru kuta ang, zavija na stranu side
 * (1 = kao kazaljka na zaslonu, −1 = obrnuto) i sužava se prema vrhu. Vraća nastavak puta (bez početnog M).
 */
function spiral(x: number, y: number, ang: number, side: number, r0: number, turns: number): string {
  // središte je okomito na smjer kretanja, na strani zavijanja – pa spirala glatko nastavlja ono prije nje
  const cx = x + Math.cos(ang + (side * Math.PI) / 2) * r0;
  const cy = y + Math.sin(ang + (side * Math.PI) / 2) * r0;
  const a0 = Math.atan2(y - cy, x - cx);
  const steps = Math.max(6, Math.round(turns * 14));
  let d = '';
  for (let k = 1; k <= steps; k++) {
    const t = k / steps;
    const a = a0 + side * t * turns * TAU;
    const rr = r0 * (1 - 0.72 * t);
    d += ` L${f1(cx + Math.cos(a) * rr)} ${f1(cy + Math.sin(a) * rr)}`;
  }
  return d;
}

/** Bobice grozda (pune veličine), vrh grozda je u (0, 0). */
const BERRIES: [number, number][] = (() => {
  const rows = [3, 4, 4, 3, 2, 1];
  const jit = [0.4, -0.5, 0.3, -0.2, 0.5, -0.3, 0.2, -0.4, 0.1, 0.4, -0.3, 0.3, -0.1, 0.2, 0, 0.3, -0.2];
  const out: [number, number][] = [];
  let k = 0;
  rows.forEach((c, ri) => {
    for (let j = 0; j < c; j++) {
      out.push([(j - (c - 1) / 2) * 5.2 + jit[k % jit.length], 5 + ri * 4.6 + jit[(k + 5) % jit.length] * 0.6]);
      k++;
    }
  });
  return out;
})();
/** Najniža točka grozda pune veličine (donja bobica s obrubom) ispod njegova vrha; nagib je samo podiže. */
const BUNCH_LOW = Math.max(...BERRIES.map(([, y]) => y)) + 3.3;
/** Osnovna crta postotka ispod najniže točke grozda (vrh znamenki je ~4 px ispod grozda). */
const PCT_GAP = 11.5;
// Sjaj svih bobica kao jedan oblik: sjajevi se ne dodiruju ni međusobno ni s kasnijim bobicama
// (razmak ≥ 1 px), pa izgled ostaje isti, a grozd ima trostruko manje dijelova za crtanje.
const SHINE = BERRIES.map(([x, y]) => {
  const r = 0.85;
  return `M${(x - 0.9 - r).toFixed(2)} ${(y - 0.9).toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}).join('');

const Bunch = memo(function Bunch({ colour }: { colour: string }) {
  const dark = lum(colour) < 0.3;
  const rim = dark ? mix(colour, '#FFFFFF', 0.42) : mix(colour, '#000000', 0.32);
  return (
    <G>
      {/* kraj peteljke u grozdu; peteljka od loze do grozda crta se posebno (ima svoju duljinu i zavoj) */}
      <Path d="M0 0 C1.1 1.5 -0.9 2.9 0 4.8" stroke={WOOD_HI} strokeWidth={1.3} fill="none" strokeLinecap="round" />
      {BERRIES.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={2.9} fill={colour} stroke={rim} strokeWidth={0.7} />
      ))}
      <Path d={SHINE} fill="#FFFFFF" fillOpacity={dark ? 0.55 : 0.6} />
    </G>
  );
});

const LEAF_D = 'M0 0 C-3 -1.5 -7 -2 -8.5 -6 C-6.5 -6.2 -6.6 -8.4 -7.4 -10.4 C-4.6 -9.6 -3.4 -11.4 -2.2 -13.6 C-1 -11.6 1 -11.6 2.2 -13.6 C3.4 -11.4 4.6 -9.6 7.4 -10.4 C6.6 -8.4 6.5 -6.2 8.5 -6 C7 -2 3 -1.5 0 0 Z';
/** Visina lista pune veličine iznad njegove peteljke (s malo zaliha za nagib). */
const LEAF_H = 13.8;

/** List; „back” je list iza loze – tamniji, da loza dobije dubinu. */
const Leaf = memo(function Leaf({ x, y, rot, s = 1, back }: { x: number; y: number; rot: number; s?: number; back?: boolean }) {
  return (
    <G transform={`translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)}) scale(${s.toFixed(2)})`}>
      <Path d={LEAF_D} fill={back ? LEAF_BACK : LEAF} fillOpacity={back ? 0.88 : 0.92} />
      <Path d="M0 0 L0 -10 M0 -5 L-5 -8 M0 -5 L5 -8" stroke={LEAF_VEIN} strokeWidth={0.6} strokeOpacity={back ? 0.5 : 1} fill="none" />
    </G>
  );
});

/** Je li element (barem dijelom) na zaslonu; gdje se to ne može saznati, računa se da jest. */
function onScreen(el: unknown): boolean {
  const node = el as { getBoundingClientRect?: () => { top: number; bottom: number; left: number; right: number } } | null;
  if (!node?.getBoundingClientRect || typeof window === 'undefined') return true;
  const r = node.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
}

/**
 * Veličine grozdova rastu/padaju glatko kad se odgovori promijene.
 * Raste samo loza koja se vidi: ona ispod ruba zaslona ili na susjednoj stranici kategorija odmah je pune
 * veličine – ne troši se crtanje na nešto što nitko ne gleda.
 */
function useGrow(targets: number[], host: React.RefObject<unknown>): number[] {
  const key = targets.map((x) => x.toFixed(3)).join(',');
  const [shown, setShown] = useState<number[]>(() => targets.map(() => 0));
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  });
  useEffect(() => {
    const goal = key ? key.split(',').map(Number) : [];
    const from = goal.map((_, i) => shownRef.current[i] ?? 0);
    if (shownRef.current.length === goal.length && from.every((f, i) => Math.abs(f - goal[i]) < 0.0005)) return;
    let raf = 0;
    if (!onScreen(host.current)) {
      raf = requestAnimationFrame(() => setShown(goal));
      return () => cancelAnimationFrame(raf);
    }
    let start = 0;
    let last = 0;
    const step = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / 650);
      if (t === 1 || now - last > 32) {
        last = now;
        const e = 1 - Math.pow(1 - t, 3);
        setShown(goal.map((g, i) => from[i] + (g - from[i]) * e));
      }
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, host]);
  return shown;
}

type Shape = {
  /** širina stranice (loza ide od ruba do ruba) */
  w: number;
  /** smjer kordonca: 1 = slijeva nadesno, −1 = zdesna nalijevo */
  dir: number;
  /** osi okomitih dijelova: dolazak (uz naziv) i odlazak (prema sljedećoj stavci) */
  xs: number;
  xe: number;
  /** srednji dio kordonca ide od xa do xb; na krajevima su zavoji polumjera r0 i r1 */
  xa: number;
  xb: number;
  r0: number;
  r1: number;
  /** spust kordonca prema kraju, veliki luk (+ dolje, − gore) i dva vala [a1, f1, φ1, a2, f2, φ2] */
  drop: number;
  hump: number;
  wave: number[];
  step: number;
  /** hvatišta grozdova na lozi (slijeva nadesno, kao odgovori) */
  bx: number[];
  /** duljina peteljke (px), zavoj peteljke (px, ±), pomak njezina kraja (px, ±), nagib grozda (°) */
  stem: number[];
  bend: number[];
  drift: number[];
  tilt: number[];
  /** najmanja visina prostora za lozu ispod naziva (zavoj na kraju); grozdovi i postoci je mogu povećati */
  hv0: number;
  leaves: { x: number; rot: number; s: number; back: boolean }[];
  curls: { x: number; dir: number; s: number }[];
  /** zavoji okomitih dijelova: dolazak [izbočina prema rubu zaslona, S-zavoj], odlazak [isto] (px) */
  wig: number[];
  /** list na dolasku i na odlasku: [udio puta, veličina, kut od okomice (°)] – uvijek gleda prema rubu zaslona */
  inLeaf: number[];
  outLeaf: number[];
  /** zavojak na kraju zadnje stavke: polumjer i broj okreta */
  end: number[];
};

/** Kordonac bez grozdova (mirna loza): spust, veliki luk i dva vala; valovi se smiruju prema zavojima na krajevima. */
function restY(sh: Pick<Shape, 'xa' | 'xb' | 'drop' | 'hump' | 'wave'>, x: number): number {
  const u = clamp01((x - sh.xa) / (sh.xb - sh.xa));
  const [a1, f1w, p1, a2, f2w, p2] = sh.wave;
  const ramp = smooth(u / 0.16) * smooth((1 - u) / 0.16);
  return Y0 + sh.drop * u + sh.hump * Math.sin(Math.PI * u) + ramp * (a1 * Math.sin(TAU * f1w * u + p1) + a2 * Math.sin(TAU * f2w * u + p2));
}

/**
 * Nepravilan, ali ponovljiv oblik dijela loze jedne stavke (koordinate: x od lijevog ruba zaslona, y od vrha
 * prostora za lozu ispod naziva). Ovdje je samo ono što ne ovisi o veličini grozdova ni o visini naziva –
 * savijanje pod grozdovima i dolazak uz naziv računaju se pri crtanju.
 */
function vineShape(key: string, n: number, width: number, side: VineSide, last: boolean): Shape {
  const w = Math.max(width, 200);
  const r = lehmer(seedOf(key + '|' + side + '|' + Math.round(w)));
  for (let i = 0; i < 4; i++) r(); // prvi brojevi Lehmerova niza još prate sjeme – preskoči ih
  const span = (a: number, b: number) => a + (b - a) * r();
  const sign = () => (r() < 0.5 ? -1 : 1);
  const dir = side === 'l' ? 1 : -1;
  const xs = side === 'l' ? EDGE : w - EDGE;
  const xe = w - xs;
  const r0 = span(13, 19);
  const r1 = span(15, 23);
  const xa = xs + dir * r0;
  // zadnja stavka: kordonac završi zavojkom malo prije ruba (nema više kamo dalje)
  const xb = last ? xe - dir * 14 : xe - dir * r1;
  // veći kut i više zavoja: kordonac se spušta prema kraju, ima veliki luk (prema dolje ili gore) i dva vala
  const drop = span(22, 58);
  const hump = Math.max(-0.45 * drop, span(-14, 18));
  const wave = [span(3.5, 7.5), span(1, 1.9), r() * TAU, span(1.2, 3), span(2.2, 3.6), r() * TAU];
  const base = { xa, xb, drop, hump, wave };
  // ispod naziva kordonac ne smije previše porasti (najviše 6 px iznad Y0): inače se valovi smanje
  let top = Y0;
  for (let k = 0; k <= 40; k++) top = Math.min(top, restY(base, xa + ((xb - xa) * k) / 40));
  if (top < Y0 - 6) {
    const calm = Math.max(0, 1 - (Y0 - 6 - top) / (wave[0] + wave[3]));
    wave[0] *= calm;
    wave[3] *= calm;
  }
  // grozdovi slijeva nadesno (kao odgovori na ljestvici), podalje od okomitih dijelova. Grozd se pomakne unutar
  // svog mjesta (±20 % koraka, najviše ~24 px); od susjeda ostaje barem 0,75 koraka (i 32 px) – postotak ne
  // dotakne susjedni grozd ni kad visi niže (kordonac se spušta)
  const X0 = EDGE + 34;
  const X1 = w - EDGE - 34;
  const step = n ? (X1 - X0) / n : 0;
  const reach = 0.2 * Math.min(step, 120);
  const gap = Math.min(step, Math.max(0.75 * step, 32));
  const bx: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = X0 + step * (i + 0.5) + (r() * 2 - 1) * reach;
    bx.push(i ? Math.max(x, bx[i - 1] + gap) : x);
  }
  const stem = bx.map(() => span(3, 9));
  const bend = bx.map(() => span(1.2, 2.8) * sign());
  const drift = bx.map(() => span(-1.8, 1.8));
  const tilt = bx.map(() => span(-9, 9));
  const hv0 = restY(base, xb) + (last ? 24 : r1 + 16);
  // iznad kordonca je naziv: list i vitica se po potrebi smanje da ne dosegnu slova (3 px zaliha)
  const room = (x: number) => restY(base, x) - 1 - 3;
  // listovi u razmacima između grozdova (ne preko njih), na nepravilnim mjestima; u širokim razmacima dva
  const leaves: Shape['leaves'] = [];
  const lo = Math.min(xa, xb);
  const hi = Math.max(xa, xb);
  const stops = [lo, ...bx, hi];
  for (let g = 0; g + 1 < stops.length; g++) {
    const a = stops[g] + (g ? 11 : 6);
    const b = stops[g + 1] - (g + 2 < stops.length ? 11 : 6);
    const len = b - a;
    if (len < 4) continue;
    const k = len > 84 ? 2 : g === 0 || r() < 0.8 ? 1 : 0;
    for (let j = 0; j < k; j++) {
      const x = a + (len / k) * (j + span(0.2, 0.8));
      const s = Math.min(span(0.72, 1.02), room(x) / LEAF_H);
      const rot = sign() * span(8, 40);
      const back = r() < 0.3;
      if (s >= 0.4) leaves.push({ x, rot, s, back });
    }
  }
  // 1–2 vitice na slobodnim mjestima: rastu prema gore (kao na pravoj lozi, nasuprot grozdu), pa se klone samo
  // hvatišta grozda i listova; zavijaju od najbližeg lista
  const curls: Shape['curls'] = [];
  const want = r() < 0.55 ? 2 : 1;
  const clear = (x: number) => Math.min(...bx.map((v) => Math.abs(v - x) + 6), ...leaves.map((l) => Math.abs(l.x - x)), ...curls.map((c) => Math.abs(c.x - x) - 24), 99);
  const addCurl = (x: number) => {
    const near = leaves.reduce((m, l) => (Math.abs(l.x - x) < Math.abs(m - x) ? l.x : m), -1e9);
    curls.push({ x, dir: x >= near ? 1 : -1, s: Math.max(0.5, Math.min(span(0.85, 1.1), room(x) / 11)) });
  };
  for (let t = 0; t < 16 && curls.length < want; t++) {
    const x = span(lo + 14, hi - 14);
    if (clear(x) >= 12) addCurl(x);
  }
  // gusto složena loza (puno odgovora, uzak zaslon): barem jedna vitica, na najslobodnijem mjestu
  if (!curls.length) {
    let best = lo + 14;
    for (let x = lo + 14; x <= hi - 14; x += 2) if (clear(x) > clear(best)) best = x;
    addCurl(best);
  }
  const wig = [span(1, 6), span(-1.6, 1.6), span(1, 5), span(-1.6, 1.6)];
  const inLeaf = [span(0.25, 0.7), span(0.64, 0.84), span(58, 118)];
  const outLeaf = [span(0.3, 0.7), span(0.62, 0.82), span(58, 118)];
  return { w, dir, xs, xe, xa, xb, r0, r1, drop, hump, wave, step, bx, stem, bend, drift, tilt, hv0, leaves, curls, wig, inLeaf, outLeaf, end: [span(3, 3.8), span(1.1, 1.45)] };
}

/** x okomitog dijela loze (od y0 do y1, os x0) s blagim zavojem: na oba kraja točno x0 i okomito. */
function vertX(x0: number, y0: number, y1: number, wa: number, wb: number, y: number): number {
  const t = clamp01((y - y0) / (y1 - y0 || 1));
  const s = Math.sin(Math.PI * t);
  // kratki dio se ne može puno saviti
  const k = Math.min(1, Math.abs(y1 - y0) / 44);
  return x0 + k * (wa * s * s + wb * Math.sin(TAU * t) * s);
}

/**
 * Dio loze-puzavice jedne stavke: dolazak uz naziv, kordonac s grozdovima ispod njega i odlazak do sljedeće stavke.
 * Crta cijeli redak stavke: naziv (header), loza, natpis grozda i otvoreni detalji (children).
 * Dodir (ili prelazak mišem) na grozd pokaže što je.
 */
export const Vine = memo(function Vine({ slots, colour, sel, selText, muted, total, unit, width, seed, idx, count, header, children }: {
  slots: VineSlot[];
  colour: string;
  sel: string;
  selText: string;
  muted: string;
  total: number;
  unit: (n: number) => string;
  /** širina retka stavke (poznata unaprijed, pa se ne mjeri); loza ide i preko ruba stranice (VINE_PAD) */
  width?: number;
  /** ponovljiva nasumičnost oblika (npr. ključ stavke) */
  seed: string;
  /** redni broj stavke na stranici kategorije i broj stavki – loza ide kroz sve */
  idx: number;
  count: number;
  /** naziv stavke s medijanom: loza dolazi uz rub do njega i ispod njega skreće u kordonac */
  header: React.ReactNode;
  /** otvoreni detalji stavke (ispod loze) */
  children?: React.ReactNode;
}) {
  const [measured, setW] = useState(0);
  const rowW = width ?? measured;
  const w = rowW + 2 * VINE_PAD;
  const host = useRef<React.ComponentRef<typeof View>>(null);
  // visina naziva: kordonac počinje ispod njega, a dolazak loze ide uz njega
  const [hT, setHT] = useState(0);
  // dodir na grozd: natpis se glatko pojavi na 3 s pa nestane (u već rezerviranom prostoru – ništa se ne pomiče)
  const [label, setLabel] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [fade] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: false }).start(({ finished }) => {
      if (finished) setLabel(null);
    });
  };
  const show = (i: number, auto: boolean) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = auto ? setTimeout(hide, 3000) : null;
    setLabel(i);
    Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: false }).start();
  };
  const max = Math.max(1, ...slots.map((s) => s.n));
  const goal = slots.map((s) => (s.n > 0 ? 0.36 + 0.64 * (s.n / max) : 0));
  const sizes = useGrow(goal, host);
  const onLayout = (e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width));
  const side = vineSide(idx);
  const first = idx === 0;
  const last = idx >= count - 1;
  // oblik loze ovisi samo o stavci, njezinim odgovorima, širini i strani (ne o broju analiza), pa se ne mijenja
  // dok grozdovi rastu
  const ids = slots.map((s) => s.id).join('\n');
  const n = slots.length;
  const sh = useMemo(() => vineShape(seed + '\n' + ids, n, w, side, last), [seed, ids, n, w, side, last]);
  const { bx, step } = sh;
  const ready = rowW > 0 && hT > 0;
  // Visina prostora za lozu: do najnižeg postotka kad grozdovi narastu do svoje (ciljne) veličine – postotak visi
  // odmah ispod svog grozda. Ciljna, a ne trenutna veličina: dok grozdovi rastu, ništa se ispod ne pomiče.
  const hv = Math.ceil(
    Math.max(
      sh.hv0,
      ...bx.map((x, i) => {
        const g = goal[i];
        return restY(sh, x) + (g > 0 ? 3 * Math.min(1, g / 0.36) + 8 * g + 0.6 + 1 + sh.stem[i] : 0) + BUNCH_LOW * g + PCT_GAP + 4;
      }),
    ),
  );

  // Loza se glatko pojavi kad se stavka prvi put složi (i nova stavka pri promjeni razine), a i kad stavka prijeđe
  // na drugu stranu (promjena razine ubaci stavku ispred nje). Kad stavka samo prestane biti zadnja, loza se
  // nastavi bez treptaja – nova stavka ispod nje se pojavi.
  const [appear] = useState(() => new Animated.Value(0));
  const seen = useRef(false);
  const look = side;
  useEffect(() => {
    if (!ready) return;
    if (!onScreen(host.current)) {
      appear.setValue(1);
      seen.current = true;
      return;
    }
    if (seen.current) appear.setValue(0.3);
    seen.current = true;
    const a = Animated.timing(appear, { toValue: 1, duration: 420, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [ready, look, appear]);

  // loza se savija pod grozdovima, pod težim jače (3 + 8 × veličina). Veličina dolazi iz animacije rasta, pa se i
  // loza savija postupno; dok grozd tek niče (do najmanje veličine), savijanje raste od nule – loza ne poskoči.
  const sag = slots.map((_, i) => {
    const sz = sizes[i] ?? 0;
    return 3 * Math.min(1, sz / 0.36) + 8 * sz;
  });
  const sigma = Math.max(12, 0.42 * step);
  const yAt = (x: number) => {
    let y = restY(sh, x);
    for (let i = 0; i < bx.length; i++) {
      const d = (x - bx[i]) / sigma;
      if (sag[i] > 0 && d * d < 12) y += sag[i] * Math.exp(-d * d);
    }
    return y;
  };
  const slope = (x: number) => (yAt(x + 1) - yAt(x - 1)) / 2;
  const shownIdx = hover ?? label;
  const shownSlot = label !== null ? slots[label] : null;
  const fonts = useFontsTick();
  const kk = useK();
  const cap = useMemo(() => {
    if (!shownSlot) return null;
    const stat = ` · ${shownSlot.n}\u00A0${unit(shownSlot.n)}${total ? ` · ${Math.round((shownSlot.n / total) * 100)}\u00A0%` : ''}`;
    const room = rowW - 28 - 3;
    const nat = textWidth(shownSlot.label + stat, 12, 600, fonts);
    return { stat, fs: nat > room && room > 0 ? Math.max(9, Math.floor(((12 * room) / nat) * 10) / 10) : 12 };
  }, [shownSlot, unit, total, rowW, fonts]);

  // Cijeli dio loze kao jedan obris koji se prema kraju stanjuje. Koordinate: y od vrha prostora za lozu (ispod
  // naziva); vrh retka je na −hT. Na vrhu i dnu retka loza je okomita (na osi xs / xe) i stalne debljine, a
  // crtež je odrezan rubom retka – pa se nastavlja točno ondje gdje je prethodna stavka stala.
  let cane = '';
  let lit = '';
  let endCurl = '';
  const conLeaves: { x: number; y: number; rot: number; s: number }[] = [];
  if (ready) {
    const pts: [number, number, number][] = [];
    const add = (x: number, y: number, hw: number) => {
      const p = pts[pts.length - 1];
      if (!p || Math.abs(p[0] - x) + Math.abs(p[1] - y) > 0.05) pts.push([x, y, hw]);
    };
    const hwIn = thickAt(idx) / 2;
    const hwOut = last ? 0.65 : thickAt(idx + 1) / 2;
    const top = -hT - 1;
    const yA = Y0 - sh.r0;
    // prema rubu zaslona (lišće i izbočine okomitih dijelova nikad ne idu prema slovima); uz desni rub je štap
    // za listanje, pa su ondje list i izbočina manji
    const outward = (x: number) => (x < w / 2 ? -1 : 1);
    const bulge = (x: number, a: number) => outward(x) * (outward(x) > 0 ? Math.min(a, 3.5) : a);
    const wa = bulge(sh.xs, sh.wig[0]);
    const wb = sh.wig[1];
    const wc = bulge(sh.xe, sh.wig[2]);
    const wd = sh.wig[3];
    const leafAt = (x: number, y: number, spec: number[]) => {
      const o = outward(x);
      conLeaves.push({ x: x + o * 1.2, y, rot: o * spec[2], s: spec[1] * (o > 0 ? 0.78 : 1) });
    };
    // 1) dolazak: prva stavka – deblo ulazi slijeva (izvan zaslona) i savije se prema dolje uz naziv;
    //    ostale – okomito uz rub, od spoja s prethodnom stavkom
    let vy0 = top;
    if (first) {
      const ty = top + 6;
      const jy = Math.min(yA - 6, top + 38);
      for (let j = 0; j <= 12; j++) {
        const t = j / 12;
        const [x, y] = bez(-20, ty - 3, -4, ty + 1, sh.xs, jy - 20, sh.xs, jy, t);
        add(x, y, 3.3 + (hwIn - 3.3) * t);
      }
      vy0 = jy;
    } else add(sh.xs, top - 40, hwIn);
    const kIn = Math.max(2, Math.round((yA - vy0) / 5));
    for (let j = 0; j <= kIn; j++) {
      const y = vy0 + ((yA - vy0) * j) / kIn;
      add(vertX(sh.xs, vy0, yA, wa, wb, y), y, hwIn);
    }
    if (yA - vy0 > 30) {
      const y = vy0 + 8 + (yA - vy0 - 22) * sh.inLeaf[0];
      leafAt(vertX(sh.xs, vy0, yA, wa, wb, y), y, sh.inLeaf);
    }
    // 2) zavoj ispod naziva, 3) kordonac, 4) zavoj prema odlasku – debljina se mijenja postupno (po duljini)
    const mid: [number, number][] = [];
    const ya = yAt(sh.xa);
    const sa = slope(sh.xa) * sh.dir;
    const la = Math.hypot(1, sa);
    const k0 = sh.r0 * 0.56;
    for (let j = 1; j <= 8; j++) mid.push(bez(sh.xs, yA, sh.xs, yA + k0, sh.xa - (sh.dir / la) * k0, ya - (sa / la) * k0, sh.xa, ya, j / 8));
    const N = Math.max(4, Math.round(Math.abs(sh.xb - sh.xa) / 4));
    for (let j = 1; j <= N; j++) {
      const x = sh.xa + ((sh.xb - sh.xa) * j) / N;
      mid.push([x, yAt(x)]);
    }
    const yb = yAt(sh.xb);
    const sb = slope(sh.xb) * sh.dir;
    const lb = Math.hypot(1, sb);
    const yD = yb + sh.r1;
    if (!last) {
      const k1 = sh.r1 * 0.56;
      for (let j = 1; j <= 8; j++) mid.push(bez(sh.xb, yb, sh.xb + (sh.dir / lb) * k1, yb + (sb / lb) * k1, sh.xe, yD - k1, sh.xe, yD, j / 8));
    }
    const lens = [0];
    let px = sh.xs;
    let py = yA;
    for (const [x, y] of mid) {
      lens.push(lens[lens.length - 1] + Math.hypot(x - px, y - py));
      px = x;
      py = y;
    }
    const len = lens[lens.length - 1] || 1;
    mid.forEach(([x, y], j) => add(x, y, hwIn + ((hwOut - hwIn) * lens[j + 1]) / len));
    // 5) odlazak: okomito niz suprotni rub do sljedeće stavke (ili zavojak na kraju zadnje)
    if (!last) {
      const y1 = Math.max(yD + 8, hv);
      const kOut = Math.max(2, Math.round((y1 - yD) / 5));
      for (let j = 0; j <= kOut; j++) {
        const y = yD + ((y1 - yD) * j) / kOut;
        add(vertX(sh.xe, yD, y1, wc, wd, y), y, hwOut);
      }
      add(sh.xe, y1 + 4000, hwOut);
      if (y1 - yD > 34) {
        const y = yD + 10 + (y1 - yD - 24) * sh.outLeaf[0];
        leafAt(vertX(sh.xe, yD, y1, wc, wd, y), y, sh.outLeaf);
      }
    } else {
      const ang = Math.atan2(sb, sh.dir) - 0.3 * sh.dir;
      endCurl = `M${f1(sh.xb)} ${f1(yb)}` + spiral(sh.xb, yb, ang, -sh.dir, sh.end[0], sh.end[1]);
    }
    // obris: rubovi pola debljine lijevo i desno od osi; svjetliji pramen uz stranu prema svjetlu
    const edgeA: string[] = [];
    const edgeB: string[] = [];
    for (let k = 0; k < pts.length; k++) {
      const a = pts[Math.max(0, k - 1)];
      const b = pts[Math.min(pts.length - 1, k + 1)];
      const tx = b[0] - a[0];
      const ty = b[1] - a[1];
      const l = Math.hypot(tx, ty) || 1;
      const nx = -ty / l;
      const ny = tx / l;
      const [x, y, hw] = pts[k];
      edgeA.push(f1(x + nx * hw) + ' ' + f1(y + ny * hw));
      edgeB.push(f1(x - nx * hw) + ' ' + f1(y - ny * hw));
      const d = (nx * LIGHT[0] + ny * LIGHT[1]) * 0.55 * hw;
      lit += (k ? ' L' : 'M') + f1(x + nx * d) + ' ' + f1(y + ny * d);
    }
    edgeB.reverse();
    cane = `M${edgeA.join(' L')} L${edgeB.join(' L')}Z`;
  }

  // grozdovi: hvatište na lozi, kratka zakrivljena peteljka, malo nagnut grozd
  const bunches = slots.map((s, i) => {
    const sz = sizes[i] ?? 0;
    const x = bx[i];
    const y = yAt(x);
    const grow = Math.min(1, sz / 0.36);
    // peteljka raste s grozdom
    const L = sh.stem[i] * grow;
    const gx = x + sh.drift[i] * grow;
    const gy = y + 1 + L;
    const th = (sh.tilt[i] * Math.PI) / 180;
    const c = 0.5 + 16.8 * sz; // sredina grozda ispod njegova vrha
    // postotak visi odmah ispod svog grozda (raste s njim): na prvi pogled se vidi čiji je
    return { x, y, sz, L, bx: gx, by: gy, cx: gx - Math.sin(th) * c, cy: gy + Math.cos(th) * c, px: gx - Math.sin(th) * BUNCH_LOW * sz, py: gy + BUNCH_LOW * sz + PCT_GAP, lit: s.on || shownIdx === i };
  });
  // Postoci susjeda na istoj visini: kad bi se slova dotaknula (uzak zaslon, velika slova), razmaknu se taman toliko
  // da ostane 5 px, oba jednako. Inače je svaki točno ispod svog grozda.
  const wide = slots.map((s) => (s.n > 0 ? textWidth(s.pct + ' %', 10, 700, fonts) : 0));
  for (let k = 0; k < 4; k++) {
    for (let i = 1; i < n; i++) {
      if (!wide[i - 1] || !wide[i]) continue;
      const a = bunches[i - 1];
      const b = bunches[i];
      const level = Math.max(0, Math.min(1, (8 * kk + 4 - Math.abs(a.py - b.py)) / 4));
      const lack = ((wide[i - 1] + wide[i]) / 2 + 5 - (b.px - a.px)) * level;
      if (lack > 0) {
        a.px -= lack / 2;
        b.px += lack / 2;
      }
    }
  }
  // područja dodira: granica između susjeda je na sredini razmaka između njihovih grozdova (pune veličine, s
  // pomakom i nagibom), pa svako pokriva cijeli svoj grozd, a ne preklapaju se. Ciljna veličina (ne trenutna) –
  // područja stoje mirno dok grozdovi rastu.
  const reach = goal.map((sz, i) => {
    const th = (sh.tilt[i] * Math.PI) / 180;
    const c = bx[i] + (sz > 0 ? sh.drift[i] - Math.sin(th) * (0.5 + 16.8 * sz) : 0);
    const hw = (11.6 + 11.8 * Math.abs(Math.sin(th))) * sz;
    return [c - hw, c + hw];
  });
  const cut = (i: number) => (reach[i][1] + reach[i + 1][0]) / 2;

  return (
    <View ref={host} onLayout={width === undefined ? onLayout : undefined} style={{ width: '100%', paddingBottom: 6 }}>
      {ready ? (
        // loza je ispod slova (crta se prva) i ide od ruba do ruba zaslona; 1 px preko vrha i dna retka, da se
        // spoj sa susjednom stavkom ne vidi
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -VINE_PAD, top: -1, bottom: -1, width: w, opacity: appear }}>
          <Svg width={w} height="100%" style={{ overflow: 'hidden' }}>
            <G transform={`translate(0 ${f1(hT + 1)})`}>
              {sh.leaves.map((l, i) => (l.back ? <Leaf key={'l' + i} x={l.x} y={yAt(l.x) - 1} rot={l.rot} s={l.s} back /> : null))}
              <Path d={cane} fill={WOOD} />
              <Path d={lit} stroke={WOOD_LIT} strokeWidth={0.8} fill="none" strokeLinejoin="round" />
              {endCurl ? <Path d={endCurl} stroke={WOOD_HI} strokeWidth={1.1} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
              {conLeaves.map((l, i) => <Leaf key={'k' + i} x={l.x} y={l.y} rot={l.rot} s={l.s} />)}
              {sh.leaves.map((l, i) => (l.back ? null : <Leaf key={'l' + i} x={l.x} y={yAt(l.x) - 1} rot={l.rot} s={l.s} />))}
              {sh.curls.map((c, i) => {
                const y = yAt(c.x) - 0.8;
                const sx = c.x + c.dir * 1.8 * c.s;
                const sy = y - 6.2 * c.s;
                const d = `M${f1(c.x)} ${f1(y)} Q${f1(c.x - c.dir * 0.8 * c.s)} ${f1(y - 3.4 * c.s)} ${f1(sx)} ${f1(sy)}` + spiral(sx, sy, -Math.PI / 2 + c.dir * 0.45, c.dir, 3 * c.s, 1.5);
                return <Path key={'c' + i} d={d} stroke={WOOD_HI} strokeWidth={0.9} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.9} />;
              })}
              {/* sjaj istaknutog grozda – ispod svih grozdova, da ne prekrije susjeda */}
              {bunches.map((b, i) => (b.lit && b.sz > 0 ? <Circle key={'g' + slots[i].id} cx={b.cx} cy={b.cy - 1} r={14 * b.sz + 4} fill={sel} fillOpacity={shownIdx === i ? 0.26 : 0.16} /> : null))}
              {slots.map((s, i) => {
                const b = bunches[i];
                return (
                  <G key={s.id}>
                    {b.sz > 0.01 ? (
                      <Path d={`M${f1(b.x)} ${f1(b.y + 1)} C${f1(b.x + sh.bend[i])} ${f1(b.y + 1 + b.L * 0.5)} ${f1(b.bx - sh.bend[i] * 0.5)} ${f1(b.by - b.L * 0.35)} ${f1(b.bx)} ${f1(b.by + 0.5)}`} stroke={WOOD_HI} strokeWidth={1.3} fill="none" strokeLinecap="round" />
                    ) : null}
                    <Circle cx={b.x} cy={b.y} r={2.3} fill={b.lit ? sel : WOOD_HI} />
                    {b.sz > 0.01 ? (
                      <G transform={`translate(${f1(b.bx)} ${f1(b.by)}) rotate(${f1(sh.tilt[i])}) scale(${b.sz.toFixed(3)})`} opacity={b.lit ? undefined : 0.82}>
                        <Bunch colour={s.colour || colour} />
                      </G>
                    ) : null}
                  </G>
                );
              })}
              {/* postoci na kraju, svaki ispod svog grozda: ništa ih ne prekriva */}
              {slots.map((s, i) =>
                s.n > 0 ? (
                  <SText key={'p' + s.id} x={bunches[i].px} y={bunches[i].py} fill={bunches[i].lit ? selText : muted} fontSize={10} fontFamily={body(700).fontFamily as string} fontWeight={bunches[i].lit ? '700' : '500'} textAnchor="middle">
                    {s.pct + ' %'}
                  </SText>
                ) : null,
              )}
            </G>
          </Svg>
        </Animated.View>
      ) : null}
      <View onLayout={(e) => setHT(e.nativeEvent.layout.height)}>{header}</View>
      <View style={{ height: hv }}>
        {ready
          ? slots.map((s, i) => {
              // krajnja područja: korak oko grozda (barem cijeli grozd), ali ne do okomitih dijelova loze
              const lo = i ? cut(i - 1) : Math.max(EDGE + 6, Math.min(bx[i] - step / 2, reach[i][0] - 2));
              const hi = i + 1 < n ? cut(i) : Math.min(w - EDGE - 6, Math.max(bx[i] + step / 2, reach[i][1] + 2));
              return (
                <Pressable
                  key={s.id}
                  onPress={() => show(i, true)}
                  onHoverIn={() => {
                    setHover(i);
                    show(i, false);
                  }}
                  onHoverOut={() => {
                    setHover(null);
                    if (!timer.current) hide();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.label}: ${s.n}, ${s.pct} %`}
                  style={{ position: 'absolute', left: lo - VINE_PAD, width: Math.max(0, hi - lo), top: 0, height: hv }}
                />
              );
            })
          : null}
      </View>
      {/* stalni prostor za natpis grozda: natpis se pojavi u njemu, a ništa ispod (npr. otvorena statistika) ga ne
          prekriva; uvučen od rubova, gdje prolazi loza */}
      <View style={{ height: LABEL_H, marginHorizontal: 14 }}>
        {shownSlot && cap ? (
          // natpis je uvijek u jednom retku (pojas je stalne visine): dug natpis smanji slova (do 9 px), a ako ni
          // tada ne stane, skrati se odgovor – broj analiza i postotak uvijek se vide cijeli
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 0, right: 0, opacity: fade, flexDirection: 'row', justifyContent: 'center' }}>
            <T size={cap.fs} color={selText} w={600} numberOfLines={1} style={{ flexShrink: 1 }}>{shownSlot.label}</T>
            <T size={cap.fs} color={selText} w={600} numberOfLines={1} style={{ flexShrink: 0 }}>{cap.stat}</T>
          </Animated.View>
        ) : null}
      </View>
      {children}
    </View>
  );
});

/** Tanka loza s bobicama za raspodjelu u otvorenoj stavci (umjesto crte). */
export const GrapeBar = memo(function GrapeBar({ pct, colour, on, sel }: { pct: number; colour: string; on: boolean; sel: string }) {
  const [w, setW] = useState(0);
  const n = Math.floor(Math.max(0, w - 6) / 7);
  const k = Math.round((n * Math.max(0, Math.min(100, pct))) / 100);
  const dark = lum(colour) < 0.3;
  const rim = dark ? mix(colour, '#FFFFFF', 0.42) : mix(colour, '#000000', 0.32);
  // blago nepravilna crta (ponovljivo iz postotka i boje), bobice vise uz nju s malim odstupanjem
  let line = '';
  const berries: [number, number][] = [];
  if (w > 0) {
    const r = lehmer(seedOf(pct + colour));
    for (let i = 0; i < 3; i++) r();
    const b1 = 0.6 + 0.5 * r();
    const g1 = 0.6 + 0.7 * r();
    const q1 = r() * TAU;
    const b2 = 0.2 + 0.3 * r();
    const g2 = 1.6 + 1.4 * r();
    const q2 = r() * TAU;
    const yAt = (x: number) => 4 + b1 * Math.sin((TAU * g1 * x) / w + q1) + b2 * Math.sin((TAU * g2 * x) / w + q2);
    const N = Math.max(2, Math.round((w - 2) / 5));
    for (let j = 0; j <= N; j++) {
      const x = 1 + ((w - 2) * j) / N;
      line += (j ? ' L' : 'M') + f1(x) + ' ' + yAt(x).toFixed(2);
    }
    for (let i = 0; i < k; i++) {
      const x = 5 + i * 7 + (r() - 0.5) * 1.2;
      berries.push([x, yAt(x) + 4.5 + (i % 2 ? 0.4 : -0.2) + (r() - 0.5) * 0.6]);
    }
  }
  return (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{ flex: 1, height: 14 }}>
      {w > 0 ? (
        <Svg width={w} height={14}>
          <Path d={line} stroke={on ? WOOD_HI : WOOD} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {berries.map(([x, y], i) => (
            <Circle key={i} cx={x} cy={y} r={3} fill={colour} stroke={on ? sel : rim} strokeWidth={on ? 0.8 : 0.6} opacity={on ? 1 : 0.6} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
});
