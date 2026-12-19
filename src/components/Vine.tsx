import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { body, mix } from '../theme';
import { T } from './ui';

// Polegnuta vinova loza (kordonac): grozdovi rastu na mjestima odgovora, veličina prati udio recenzija.
// Loza je nepravilna kao prava, ali ponovljiva: oblik se izvodi iz odgovora stavke i širine, pa ista stavka pri
// svakom iscrtavanju ima istu lozu, a susjedne stavke na stranici različite.

const WOOD = '#7B5A3C';
const WOOD_HI = '#A67F57';
const LEAF = '#4E6B3D';
const LEAF_BACK = '#3A5230';
const LEAF_VEIN = '#7C9A62';
const TAU = Math.PI * 2;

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

// Visina loze: mjesta za valove, savijanje, peteljke i nagnute grozdove – postoci su uvijek ispod njih (ne preko).
const Y0 = 20;
const H = 92;
/** Najniže do čega smije sići grozd: ispod je redak s postocima (vrh znamenki je ~7 px iznad H − 3). */
const LOW = H - 14;
/** Prvo mjesto grozda (lijevo je deblo). */
const X0 = 30;

type Shape = {
  w: number;
  step: number;
  /** valovi loze: [a1, f1, φ1, a2, f2, φ2] */
  wave: number[];
  /** hvatišta grozdova na lozi – pomaknuta unutar svojih mjesta */
  xs: number[];
  /** duljina peteljke (px), zavoj peteljke (px, ±), pomak njezina kraja (px, ±), nagib grozda (°) */
  stem: number[];
  bend: number[];
  drift: number[];
  tilt: number[];
  leaves: { x: number; rot: number; s: number; back: boolean }[];
  curls: { x: number; dir: number; s: number }[];
  trunk: number[];
  /** zavojak na kraju: polumjer i broj okreta */
  end: number[];
};

/** Loza bez grozdova: dva vala različite duljine i visine. */
function waveAt(sh: Pick<Shape, 'wave' | 'w'>, x: number): number {
  const [a1, f1w, p1, a2, f2w, p2] = sh.wave;
  return Y0 + a1 * Math.sin((TAU * f1w * x) / sh.w + p1) + a2 * Math.sin((TAU * f2w * x) / sh.w + p2);
}

/**
 * Nepravilan, ali ponovljiv oblik loze: sve „slučajno” dolazi iz sjemena (odgovori stavke + širina), pa isti
 * podaci uvijek daju istu lozu. Ovdje je samo ono što ne ovisi o veličini grozdova – savijanje se računa pri crtanju.
 */
function vineShape(ids: string, n: number, width: number): Shape {
  const w = Math.max(width, 80);
  const r = lehmer(seedOf(ids + '|' + Math.round(w)));
  for (let i = 0; i < 4; i++) r(); // prvi brojevi Lehmerova niza još prate sjeme – preskoči ih
  const span = (a: number, b: number) => a + (b - a) * r();
  const sign = () => (r() < 0.5 ? -1 : 1);
  const wave = [span(3, 5.5), span(0.6, 1.1), r() * TAU, span(1, 2.2), span(1.4, 2.3), r() * TAU];
  const x1 = Math.max(X0 + 10, w - 12);
  const step = n ? (x1 - X0) / n : 0;
  // grozd se pomakne unutar svog mjesta (±22 % koraka; na vrlo širokim mjestima najviše ~26 px, da ne odluta od
  // svog postotka); od susjeda ostaje barem 0,7 koraka (i 30 px), pa se ni grozdovi ni postoci ne dodiruju
  const reach = 0.22 * Math.min(step, 120);
  const gap = Math.min(step, Math.max(0.7 * step, 30));
  const xs: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = X0 + step * (i + 0.5) + (r() * 2 - 1) * reach;
    xs.push(i ? Math.max(x, xs[i - 1] + gap) : x);
  }
  const stem = xs.map(() => span(3, 9));
  const bend = xs.map(() => span(1.2, 2.8) * sign());
  const drift = xs.map(() => span(-1.8, 1.8));
  const tilt = xs.map(() => span(-9, 9));
  // loza je ondje najviše na samom valu (savijanje je samo spušta): list i vitica se po potrebi smanje da ne
  // izađu iz slike na vrhu
  const room = (x: number) => waveAt({ wave, w }, x) - 2;
  // listovi u razmacima između grozdova (ne preko njih), na nepravilnim mjestima; u širokim razmacima dva
  const leaves: Shape['leaves'] = [];
  const stops = [10, ...xs, w - 16];
  for (let g = 0; g + 1 < stops.length; g++) {
    const a = stops[g] + (g ? 11 : 6);
    const b = stops[g + 1] - (g + 2 < stops.length ? 11 : 0);
    const len = b - a;
    if (len < 4) continue;
    const k = len > 84 ? 2 : g === 0 || r() < 0.8 ? 1 : 0;
    for (let j = 0; j < k; j++) {
      const x = a + (len / k) * (j + span(0.2, 0.8));
      leaves.push({ x, rot: sign() * span(8, 40), s: Math.min(span(0.72, 1.02), room(x) / LEAF_H), back: r() < 0.3 });
    }
  }
  // 1–2 vitice na slobodnim mjestima: rastu prema gore (kao na pravoj lozi, nasuprot grozdu), pa se klone samo
  // hvatišta grozda i listova; zavijaju od najbližeg lista
  const curls: Shape['curls'] = [];
  const want = r() < 0.55 ? 2 : 1;
  const clear = (x: number) => Math.min(...xs.map((v) => Math.abs(v - x) + 6), ...leaves.map((l) => Math.abs(l.x - x)), ...curls.map((c) => Math.abs(c.x - x) - 24), 99);
  const addCurl = (x: number) => {
    const near = leaves.reduce((m, l) => (Math.abs(l.x - x) < Math.abs(m - x) ? l.x : m), -1e9);
    curls.push({ x, dir: x >= near ? 1 : -1, s: Math.min(span(0.85, 1.1), room(x) / 11) });
  };
  for (let t = 0; t < 16 && curls.length < want; t++) {
    const x = span(18, w - 24);
    if (clear(x) >= 12) addCurl(x);
  }
  // gusto složena loza (puno odgovora, uzak zaslon): barem jedna vitica, na najslobodnijem mjestu
  if (!curls.length) {
    let best = 18;
    for (let x = 18; x <= w - 24; x += 2) if (clear(x) > clear(best)) best = x;
    addCurl(best);
  }
  const trunk = [span(-1.2, 1.2), span(-1.5, 1.5), span(-1.5, 1.5), span(-1, 1)];
  return { w, step, wave, xs, stem, bend, drift, tilt, leaves, curls, trunk, end: [span(3, 3.8), span(1.1, 1.45)] };
}

/** Loza s grozdovima ispod stavke na stranici vina. Dodir (ili prelazak mišem) na grozd pokaže što je. */
export const Vine = memo(function Vine({ slots, colour, sel, selText, muted, total, unit, width }: { slots: VineSlot[]; colour: string; sel: string; selText: string; muted: string; total: number; unit: (n: number) => string; /** poznata širina (bez mjerenja nakon slaganja) */ width?: number }) {
  const [measured, setW] = useState(0);
  const w = width ?? measured;
  const host = useRef<React.ComponentRef<typeof View>>(null);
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
  // oblik loze ovisi samo o odgovorima stavke i širini (ne o broju analiza), pa se ne mijenja dok grozdovi rastu
  const ids = slots.map((s) => s.id).join('\n');
  const n = slots.length;
  const sh = useMemo(() => vineShape(ids, n, w), [ids, n, w]);
  const { xs, step } = sh;
  // loza se savija pod grozdovima, pod težim jače (3 + 8 × veličina). Veličina dolazi iz animacije rasta, pa se i
  // loza savija postupno; dok grozd tek niče (do najmanje veličine), savijanje raste od nule – loza ne poskoči.
  const sag = slots.map((_, i) => {
    const sz = sizes[i] ?? 0;
    return 3 * Math.min(1, sz / 0.36) + 8 * sz;
  });
  const sigma = 0.42 * step;
  const yAt = (x: number) => {
    let y = waveAt(sh, x);
    for (let i = 0; i < xs.length; i++) {
      const d = (x - xs[i]) / sigma;
      if (sag[i] > 0 && d * d < 12) y += sag[i] * Math.exp(-d * d);
    }
    return y;
  };
  const shownIdx = hover ?? label;
  const shownSlot = label !== null ? slots[label] : null;

  // loza kao obris koji se od debla prema kraju stanjuje (deblja pri deblu, tanka pri zavojku)
  let cane = '';
  let caneHi = '';
  let endCurl = '';
  let trunk = '';
  if (w > 0) {
    const xe = w - 8;
    const N = Math.max(2, Math.round((xe - 6) / 4));
    const px: number[] = [];
    const py: number[] = [];
    for (let k = 0; k <= N; k++) {
      const x = 6 + ((xe - 6) * k) / N;
      px.push(x);
      py.push(yAt(x));
    }
    const top: string[] = [];
    const bottom: string[] = [];
    for (let k = 0; k <= N; k++) {
      const a = Math.max(0, k - 1);
      const b = Math.min(N, k + 1);
      const tx = px[b] - px[a];
      const ty = py[b] - py[a];
      const len = Math.hypot(tx, ty) || 1;
      const hw = 1.85 - (0.75 * k) / N;
      // okomica na lozu (prema dolje): rubovi obrisa su pola debljine iznad i ispod osi
      const nx = (-ty / len) * hw;
      const ny = (tx / len) * hw;
      top.push(f1(px[k] - nx) + ' ' + f1(py[k] - ny));
      bottom.push(f1(px[k] + nx) + ' ' + f1(py[k] + ny));
      // svjetlija crta uz gornji rub, kao do sada
      caneHi += (k ? ' L' : 'M') + f1(px[k] - nx * 0.55) + ' ' + f1(py[k] - ny * 0.55);
    }
    bottom.reverse();
    cane = `M${top.join(' L')} A1.1 1.1 0 0 1 ${bottom.join(' L')} A1.85 1.85 0 0 1 ${top[0]}Z`;
    // zavojak na desnom kraju: nastavlja smjer loze i zavije prema gore
    const ang = Math.atan2(py[N] - py[N - 1], px[N] - px[N - 1]) - 0.3;
    endCurl = `M${f1(px[N])} ${f1(py[N])}` + spiral(px[N], py[N], ang, -1, sh.end[0], sh.end[1]);
    // trs (deblo): od dna slike do početka loze, prati njezinu visinu
    const jy = yAt(10);
    const [t0, t1, t2, t3] = sh.trunk;
    trunk = `M${f1(8 + t0)} ${H - 1} C${f1(5 + t1)} ${H - 18} ${f1(12 + t2)} ${H - 34} ${f1(7 + t3)} ${f1(jy + 15)} C5 ${f1(jy + 8)} ${f1(6 + t3 * 0.5)} ${f1(jy + 1.5)} 10 ${f1(jy)}`;
  }

  // grozdovi: hvatište na lozi, kratka zakrivljena peteljka, malo nagnut grozd
  const bunches = slots.map((s, i) => {
    const sz = sizes[i] ?? 0;
    const x = xs[i];
    const y = yAt(x);
    const grow = Math.min(1, sz / 0.36);
    // peteljka raste s grozdom; skrati se ako bi grozd na najnižoj lozi sišao do postotaka
    const L = Math.max(0, Math.min(sh.stem[i] * grow, LOW - y - 1 - BUNCH_LOW * sz));
    const bx = x + sh.drift[i] * grow;
    const by = y + 1 + L;
    const th = (sh.tilt[i] * Math.PI) / 180;
    const c = 0.5 + 16.8 * sz; // sredina grozda ispod njegova vrha
    return { x, y, sz, L, bx, by, cx: bx - Math.sin(th) * c, cy: by + Math.cos(th) * c, lit: s.on || shownIdx === i };
  });
  // područja dodira: granica između susjeda je na sredini razmaka između njihovih grozdova (pune veličine, s
  // pomakom i nagibom), pa svako pokriva cijeli svoj grozd, a ne preklapaju se. Ciljna veličina (ne trenutna) –
  // područja stoje mirno dok grozdovi rastu.
  const reach = goal.map((sz, i) => {
    const th = (sh.tilt[i] * Math.PI) / 180;
    const c = xs[i] + (sz > 0 ? sh.drift[i] - Math.sin(th) * (0.5 + 16.8 * sz) : 0);
    const hw = (11.6 + 11.8 * Math.abs(Math.sin(th))) * sz;
    return [c - hw, c + hw];
  });
  const cut = (i: number) => (reach[i][1] + reach[i + 1][0]) / 2;

  return (
    <View ref={host} style={{ width: '100%', alignItems: 'center', zIndex: 1 }}>
      <View onLayout={width === undefined ? onLayout : undefined} style={{ width: '100%', height: H }}>
        {w > 0 ? (
          <Svg width={w} height={H} pointerEvents="none">
            <Path d={trunk} stroke={WOOD} strokeWidth={4.4} fill="none" strokeLinecap="round" />
            <Path d={trunk} stroke={WOOD_HI} strokeWidth={0.9} fill="none" strokeOpacity={0.45} strokeLinecap="round" transform="translate(-1 0)" />
            {sh.leaves.map((l, i) => (l.back ? <Leaf key={'l' + i} x={l.x} y={yAt(l.x) - 1} rot={l.rot} s={l.s} back /> : null))}
            <Path d={cane} fill={WOOD} />
            <Path d={caneHi} stroke={WOOD_HI} strokeWidth={0.8} fill="none" strokeOpacity={0.7} strokeLinejoin="round" />
            <Path d={endCurl} stroke={WOOD_HI} strokeWidth={1.1} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            {sh.leaves.map((l, i) => (l.back ? null : <Leaf key={'l' + i} x={l.x} y={yAt(l.x) - 1} rot={l.rot} s={l.s} />))}
            {sh.curls.map((c, i) => {
              const y = yAt(c.x) - 0.8;
              const sx = c.x + c.dir * 1.8 * c.s;
              const sy = y - 6.2 * c.s;
              const d = `M${f1(c.x)} ${f1(y)} Q${f1(c.x - c.dir * 0.8 * c.s)} ${f1(y - 3.4 * c.s)} ${f1(sx)} ${f1(sy)}` + spiral(sx, sy, -Math.PI / 2 + c.dir * 0.45, c.dir, 3 * c.s, 1.5);
              return <Path key={'c' + i} d={d} stroke={WOOD_HI} strokeWidth={0.9} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeOpacity={0.9} />;
            })}
            {/* sjaj istaknutog grozda – ispod svih grozdova, da ne prekrije susjeda */}
            {bunches.map((b, i) => (b.lit && b.sz > 0 ? <Circle key={'g' + slots[i].id} cx={b.cx} cy={b.cy} r={15.5 * b.sz + 5} fill={sel} fillOpacity={shownIdx === i ? 0.26 : 0.16} /> : null))}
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
            {/* postoci na kraju: ništa ih ne prekriva */}
            {slots.map((s, i) =>
              s.n > 0 ? (
                <SvgText key={'p' + s.id} x={xs[i]} y={H - 3} fill={bunches[i].lit ? selText : muted} fontSize={10} fontFamily={body(700).fontFamily as string} fontWeight={bunches[i].lit ? '700' : '500'} textAnchor="middle">
                  {s.pct + ' %'}
                </SvgText>
              ) : null,
            )}
          </Svg>
        ) : null}
        {w > 0
          ? slots.map((s, i) => {
              // krajnja područja: korak oko grozda (barem cijeli grozd), ali ne izvan slike
              const lo = i ? cut(i - 1) : Math.max(0, Math.min(xs[i] - step / 2, reach[i][0] - 2));
              const hi = i + 1 < n ? cut(i) : Math.min(w, Math.max(xs[i] + step / 2, reach[i][1] + 2));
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
                  style={{ position: 'absolute', left: lo, width: Math.max(0, hi - lo), top: 0, height: H }}
                />
              );
            })
          : null}
      </View>
      {/* stalni prostor za natpis grozda: natpis se pojavi u njemu, a ništa ispod (npr. otvorena statistika) ga ne prekriva */}
      <View style={{ width: '100%', height: 26 }}>
      {shownSlot ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 0, right: 0, opacity: fade }}>
          <T size={12} color={selText} w={600} center>
          {shownSlot.label} · {shownSlot.n} {unit(shownSlot.n)}{total ? ` · ${Math.round((shownSlot.n / total) * 100)} %` : ''}
        </T>
        </Animated.View>
      ) : null}
      </View>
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
