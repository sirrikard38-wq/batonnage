// Dimljeno staklo – neodabrani elementi u analizi (izbor vlasnika, 31. 12. 2026.): tamna ispuna kroz koju se pozadina samo
// nazire, a cijeli obrub se giba kao tekućina, jednako sporo kao obrubi lokvica u „Nastavi analizu” (isti valovi i isti
// ritam kao u `Puddle.tsx`). Odabrani element je i dalje tekućina u boji vina – staklo se u nju pretopi (`k`).
//
// Samo web. Oblik se crta u CSS okviru elementa, pa veličina gumba i raspored ne ovise o njemu. Ništa ne ide kroz React:
// - veličinu javi ResizeObserver prije prvog iscrtavanja, pa element odmah ima svoj oblik (nema što iskočiti);
// - giba se samo ono što je na zaslonu, na zajedničkom satu tekućina (dok se stranice listaju sat stoji);
// - svaki element ima svoje vrijeme: dok se ne gleda stoji, pa nastavi točno odakle je stao.
import React, { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { Platform, StyleProp, View, ViewStyle } from 'react-native';
import { useApp } from '../store';
import { LiquidScope, onLiquid } from './liquid';

const WEB = Platform.OS === 'web';
const TAU = Math.PI * 2;
/** Isti ritam kao lokvice i površine vina (`slowWater.ts`). */
const SPEED = 1.21;
/** Koliko se crta najviše pomakne: udio manje stranice elementa, i najviše toliko px (lokvice: 11 % visine, ~5 px). */
const SWING = 0.11;
const SWING_MAX = 5.5;
/** Koliko crta smije izvan okvira elementa (px): u prosjeku je tako baš na njegovu rubu. */
const OUT = 1.5;
const LINE = 1.2;
// svakih koliko otkucaja (~15 u sekundi) se pogleda tko je na zaslonu, i koliko izvan njega se još giba (px)
const LOOK = 7;
const NEAR = 60;

/** Slova na dimljenom staklu i na tekućini u boji vina. */
export const SMOKE_INK = '#FFFFFF';

/** Dio zaslona u kojem su neodabrani elementi od dimljenog stakla (uređivač analize). */
export const SmokeCtx = createContext(false);
export const useSmoke = () => useContext(SmokeCtx);

type Rec = {
  svg: SVGSVGElement;
  path: SVGPathElement;
  scope: { readonly current: boolean };
  /** Polumjer kutova i koliko crta smije izvan okvira. */
  r: number;
  out: number;
  seed: number;
  /** Element je odabran: stakla nema, pa se ne crta. */
  still: boolean;
  on: boolean;
  turn: number;
  /** Zadnji otkucaj i vlastito vrijeme (s). */
  t: number;
  time: number;
  // točke obrisa: mjesto, smjer prema van i valovi (sinusi i kosinusi se računaju jednom)
  n: number;
  swing: number;
  at: Float32Array;
};
const recs = new Map<Element, Rec>();
let ro: ResizeObserver | null = null;
let stop: (() => void) | null = null;
let ticks = 0;
let turns = 0;

const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const n2 = (v: number) => Math.round(v * 100) / 100;
// po točki: x, y, smjer x i y, pa sin i cos za tri vala
const STEP = 10;

/** Obris (zaobljeni pravokutnik w × h) razdijeljen na jednake dijelove; pozove se samo kad se promijeni veličina. */
function shape(r: Rec, w: number, h: number) {
  const q0 = Math.min(r.r, w / 2, h / 2);
  const q = Math.max(1, q0 + r.out);
  // ravni dijelovi (a gore i dolje, c sa strane) i četiri kuta (l), ukupno P
  const a = w - 2 * q0;
  const c = h - 2 * q0;
  const l = (Math.PI / 2) * q;
  const P = 2 * (a + c) + 4 * l;
  const n = Math.max(16, Math.min(110, Math.round(P / 9)));
  const at = r.at.length === n * STEP ? r.at : new Float32Array(n * STEP);
  // (krivulja kroz polovišta na zavoju zareže prema sredini – toliko se točke odmaknu)
  const cut = (P / n) ** 2 / (8 * q);
  // valovi iste duljine kao na lokvicama: kratak obris ih ima 2, 3 i 5, dulji razmjerno više
  const f1 = Math.max(2, Math.round(P / 200));
  const f2 = Math.max(3, Math.round(P / 133));
  const f3 = Math.max(5, Math.round(P / 80));
  for (let i = 0; i < n; i++) {
    let s = (i * P) / n;
    const u = (i / n) * TAU;
    let x: number;
    let y: number;
    let nx = 0;
    let ny = 0;
    let bend = 0;
    const corner = (cx: number, cy: number, from: number) => {
      const g = from + s / q;
      nx = Math.cos(g);
      ny = Math.sin(g);
      bend = cut;
      x = cx + q * nx;
      y = cy + q * ny;
    };
    x = y = 0;
    if (s < a) {
      x = q0 + s;
      y = q0 - q;
      ny = -1;
    } else if ((s -= a) < l) corner(w - q0, q0, -Math.PI / 2);
    else if ((s -= l) < c) {
      x = w - q0 + q;
      y = q0 + s;
      nx = 1;
    } else if ((s -= c) < l) corner(w - q0, h - q0, 0);
    else if ((s -= l) < a) {
      x = w - q0 - s;
      y = h - q0 + q;
      ny = 1;
    } else if ((s -= a) < l) corner(q0, h - q0, Math.PI / 2);
    else if ((s -= l) < c) {
      x = q0 - q;
      y = h - q0 - s;
      nx = -1;
    } else {
      s -= c;
      corner(q0, q0, Math.PI);
    }
    const o = i * STEP;
    at[o] = x + nx * bend;
    at[o + 1] = y + ny * bend;
    at[o + 2] = nx;
    at[o + 3] = ny;
    at[o + 4] = Math.sin(f1 * u);
    at[o + 5] = Math.cos(f1 * u);
    at[o + 6] = Math.sin(f2 * u);
    at[o + 7] = Math.cos(f2 * u);
    at[o + 8] = Math.sin(f3 * u);
    at[o + 9] = Math.cos(f3 * u);
  }
  r.at = at;
  r.n = n;
  r.swing = Math.min(SWING_MAX, SWING * Math.min(w, h));
}

const xs = new Float32Array(112);
const ys = new Float32Array(112);
/** Obris u trenutku elementova vremena: dva velika vala koji se njišu tamo i natrag i jedan sitni koji polako putuje. */
function draw(r: Rec) {
  const { n, at, swing, seed: k, time: t } = r;
  if (!n) return;
  const p1 = k * 1.3 + 1.1 * Math.sin((t * TAU) / 19 + k);
  const p2 = k * 2.1 + 0.9 * Math.sin((t * TAU) / 23 + k * 1.7);
  const p3 = k * 0.7 - (t * TAU) / 31;
  const s1 = 0.5 * Math.sin(p1);
  const c1 = 0.5 * Math.cos(p1);
  const s2 = 0.35 * Math.sin(p2);
  const c2 = 0.35 * Math.cos(p2);
  const s3 = 0.15 * Math.sin(p3);
  const c3 = 0.15 * Math.cos(p3);
  for (let i = 0; i < n; i++) {
    const o = i * STEP;
    const w = at[o + 4] * c1 + at[o + 5] * s1 + at[o + 6] * c2 + at[o + 7] * s2 + at[o + 8] * c3 + at[o + 9] * s3;
    const d = swing * (0.5 + 0.5 * w);
    xs[i] = at[o] - at[o + 2] * d;
    ys[i] = at[o + 1] - at[o + 3] * d;
  }
  let d = `M${n2((xs[n - 1] + xs[0]) / 2)} ${n2((ys[n - 1] + ys[0]) / 2)}`;
  for (let i = 0; i < n; i++) {
    const j = i + 1 === n ? 0 : i + 1;
    d += `Q${n2(xs[i])} ${n2(ys[i])} ${n2((xs[i] + xs[j]) / 2)} ${n2((ys[i] + ys[j]) / 2)}`;
  }
  r.path.setAttribute('d', d + 'Z');
}

function resized(es: ResizeObserverEntry[]) {
  // (najprije sva mjerenja, pa pisanje – raspored se ne računa nanovo za svaki element)
  const list = es.map((e) => ({ r: recs.get(e.target), w: e.target.clientWidth, h: e.target.clientHeight }));
  list.forEach(({ r, w, h }) => {
    if (!r || !w || !h) return;
    r.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    shape(r, w, h);
    draw(r);
  });
}

const inView = (b: DOMRect) => b.width > 0 && b.right > -NEAR && b.left < window.innerWidth + NEAR && b.bottom > -NEAR && b.top < window.innerHeight + NEAR;
function tick(t: number) {
  ticks++;
  if (ticks % LOOK === 0) {
    recs.forEach((r, host) => {
      const on = !r.still && !r.scope.current && inView(host.getBoundingClientRect());
      if (on && !r.on) r.t = t;
      r.on = on;
    });
  }
  // svaki element ~7 puta u sekundi (korak je manji od desetinke piksela), polovica u jednom otkucaju, polovica u drugom
  recs.forEach((r) => {
    if (!r.on || (ticks + r.turn) % 2) return;
    r.time += Math.max(0, Math.min(0.3, t - r.t)) * SPEED;
    r.t = t;
    draw(r);
  });
}

function add(svg: SVGSVGElement, scope: Rec['scope'], round: number, out: number): () => void {
  const host = svg.parentElement;
  const path = svg.querySelector('path');
  if (!host || !path || typeof ResizeObserver === 'undefined') return () => undefined;
  // (oblik pripada elementu: ostaje isti i kad se iznova prijavi)
  const seed = Number(svg.dataset.k) || Math.random() * 12;
  svg.dataset.k = String(seed);
  recs.set(host, { svg, path, scope, r: round, out, seed, still: false, on: false, turn: turns++ % 2, t: 0, time: 0, n: 0, swing: 0, at: new Float32Array(0) });
  if (!ro) ro = new ResizeObserver(resized);
  ro.observe(host);
  // (provjere uspoređuju zaslon s valovima i bez njih)
  const off = process.env.EXPO_PUBLIC_STRESS === '1' && (window as unknown as { __bezVala?: boolean }).__bezVala;
  if (!stop && !off && !calm()) stop = onLiquid(tick);
  return () => {
    recs.delete(host);
    ro?.unobserve(host);
    if (recs.size) return;
    stop?.();
    stop = null;
  };
}

// Ispuna: tamno staklo i blag sjaj na gornjoj trećini. U punoj temi ista boja, ali neprozirna.
const FILL = { plain: 'bt-smoke', full: 'bt-smoke-full' };
const STOPS = {
  plain: ['rgba(63,59,63,0.82)', 'rgba(22,17,22,0.79)', 'rgba(13,8,13,0.78)'],
  full: ['rgb(57,52,56)', 'rgb(23,17,22)', 'rgb(16,10,15)']
};
let defs = false;
/** Prijelaz boje ispune: jedan za sve elemente. */
function ensureDefs() {
  if (defs || typeof document === 'undefined') return;
  defs = true;
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  box.innerHTML = `<svg width="1" height="1"><defs>${(['plain', 'full'] as const)
    .map((k) => `<linearGradient id="${FILL[k]}" x1="0" y1="0" x2="0" y2="1">${STOPS[k].map((c, i) => `<stop offset="${[0, 0.46, 0.6][i]}" stop-color="${c}"/>`).join('')}</linearGradient>`)
    .join('')}</defs></svg>`;
  document.body.appendChild(box);
}

type Props = {
  /** Polumjer kutova (zadano: skroz okrugli krajevi). */
  r?: number;
  /** Koliko je element odabran (0–1): staklo se pretopi u tekućinu ispod. */
  k?: number;
  /** Boja obruba (postavka „Obrub”). */
  line: string;
  dashed?: boolean;
  /** `k` se promijeni odjednom (nije vođen sličicu po sličicu): prijelaz je glatko pretapanje. */
  soft?: boolean;
  /** Element reže sve preko svog ruba: crta ostaje unutar njega. */
  inside?: boolean;
};

/**
 * Dimljeno staklo preko cijelog roditelja, iza svega što je u njemu; stavi se kao prvo dijete. (zIndex −1: polje za upis nije
 * „pozicionirano”, pa bi inače staklo bilo preko slova.)
 */
export function Smoke({ r = 999, k = 0, line, dashed, soft, inside }: Props) {
  const full = useApp((s) => !s.traziPlain);
  const ref = useRef<SVGSVGElement>(null);
  const scope = useContext(LiquidScope);
  const still = k >= 1;
  if (WEB) ensureDefs();
  useLayoutEffect(() => {
    if (ref.current) return add(ref.current, scope, r, inside ? -LINE / 2 : OUT);
  }, [scope, r, inside]);
  useLayoutEffect(() => {
    const rec = ref.current?.parentElement ? recs.get(ref.current.parentElement) : undefined;
    if (rec) rec.still = still;
  }, [still, scope, r, inside]);
  if (!WEB) return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: r, borderWidth: 1, borderColor: line, backgroundColor: full ? 'rgb(18,12,17)' : 'rgba(18,12,17,0.79)', opacity: 1 - k }} />;
  return (
    <svg ref={ref} aria-hidden preserveAspectRatio="none" style={{ position: 'absolute', zIndex: -1, left: 0, top: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none', opacity: 1 - k, transition: soft ? 'opacity 0.34s' : undefined }}>
      <path fill={`url(#${full ? FILL.full : FILL.plain})`} stroke={line} strokeWidth={LINE} strokeDasharray={dashed ? '4 3.2' : undefined} style={{ transition: soft ? 'stroke 0.34s' : undefined }} />
    </svg>
  );
}

/** Polje za upis u istom materijalu; izvan analize samo okvir oko polja. */
export function SmokeField({ r, line, style, children }: { r: number; line: string; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const smoke = useSmoke();
  return (
    <View style={style} {...({ dataSet: smoke ? { solid: '1' } : {} } as object)}>
      {smoke ? <Smoke r={r} line={line} /> : null}
      {children}
    </View>
  );
}
