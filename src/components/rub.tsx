// Obrub elementa koji nije odabran kao kružna tekućina (vlasnik, 25. 12.): crta stoji gdje jest, a kroz nju polako ukrug
// putuju jedan do dva vala – mjesto na kojem crta jedva primjetno nabubri. Odabrani element nema vala (on je sav ispunjen
// tekućinom); kad se odabere, val se stiša zajedno s crtom.
// Samo web. Crta je i dalje običan CSS obrub, pa nema što iskočiti: val je tanak crtež uz nju, izraste iz nule i postoji
// samo dok je element na zaslonu. Ništa ne ide kroz React ni kroz raspored stranice, a trošak je mali jer:
// - svi elementi istog retka dijele jedan crtež (svoj sloj: osvježi se samo tanka crta, ne i slova ispod nje);
// - sve vodi zajednički sat tekućina (dok se stranice listaju sat stoji, pa se tada ništa ne stvara ni ne crta);
// - tko je na zaslonu gleda se tek svakih pola sekunde i samo u dijelu koji se gleda (stalno praćenje stotina odgovora
//   koštalo je više od samog crtanja).
import React, { useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { Platform, View, ViewInstance } from 'react-native';
import { liquidNow, LiquidScope, onLiquid } from './liquid';

const WEB = Platform.OS === 'web';
const NS = 'http://www.w3.org/2000/svg';
/** Koliko crta na vrhu vala nabubri prema van (px). */
const SWELL = 0.85;
/** Koliko val zalazi u samu crtu, da se između njih nigdje ne vidi pukotina (px). */
const UNDER = 0.12;
// koliko crtež viri preko retka (px)
const PAD = 2;
// svakih koliko otkucaja (~15 u sekundi) se pogleda tko je na zaslonu; val dobije tek redak koji je tamo bio dvaput zaredom
// (pri brzom listanju se ne stvara ništa), a kad ode, crtež se makne tek nakon nekog vremena (ms)
const LOOK = 7;
const KEEP = 4000;
/** Koliko izvan zaslona element još ima val (px). */
const NEAR = 60;
// najviše novih i maknutih crteža odjednom
const NEW_PER_LOOK = 6;
/** Za koliko se sekundi val digne kad se element pojavi i stiša kad se odabere. */
const RISE = 1.8;
const FALL = 0.4;

/** Val: gdje kreće (udio obruba), koliko mu traje krug, koliko je dug i visok u odnosu na prvi, vlastiti pomak njihanja. */
type Wave = { at: number; slow: number; size: number; ph: number };
type Rec = {
  el: HTMLElement;
  scope: { readonly current: boolean };
  line: string;
  /** Koliko se crta vidi (1 = neodabran, 0 = odabran) i dokle je val na putu do toga. */
  fade: number;
  amp: number;
  on: boolean;
  /** Obrub u koordinatama crteža, zaokružen na piksele zaslona (tako ga preglednik nacrta); polumjer kutova i debljina. */
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  bw: number;
  dir: 1 | -1;
  waves: Wave[];
};
type Group = {
  /** Redak u kojem su elementi: u njemu je i crtež, pa se s njim pomiče, reže i gasi. */
  host: HTMLElement;
  recs: Set<Rec>;
  svg: SVGSVGElement | null;
  /** Po jedna crta za svaku boju. */
  paths: Map<string, SVGPathElement>;
  box: string;
  ro: ResizeObserver | null;
  mo: MutationObserver | null;
  /** Koliko puta zaredom je viđen na zaslonu i kad zadnji put (ms). */
  seen: number;
  last: number;
  /** Vrijeme zadnjeg crtanja i vlastito vrijeme (s): ono stoji dok se redak ne gleda, pa valovi nastave točno odakle su stali. */
  t: number;
  time: number;
  turn: number;
};

const groups = new Map<Element, Group>();
const byEl = new Map<Element, Rec>();
let stop: (() => void) | null = null;
let ticks = 0;
let turns = 0;

const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const n2 = (v: number) => Math.round(v * 100) / 100;
const smooth = (x: number) => x * x * (3 - 2 * x);
/** Zvono: 0 na krajevima, 1 na vrhu; vrh je malo bliže čelu vala (`m`), pa je rep dulji. */
function bell(u: number, m: number): number {
  const x = u > m ? (u - m) / (1 - m) : (u - m) / (1 + m);
  return 0.5 + 0.5 * Math.cos(Math.PI * Math.max(-1, Math.min(1, x)));
}

/** Valovi jednog obruba u trenutku `t`. */
function waves(r: Rec, t: number): string {
  const grow = smooth(r.amp);
  if (grow < 0.02) return '';
  const i = r.bw / 2;
  const q = Math.max(0.01, Math.min(r.r - i, (r.w - r.bw) / 2, (r.h - r.bw) / 2));
  // obrub: ravni dijelovi (a gore i dolje, c sa strane) i četiri kuta (l), ukupno P
  const a = Math.max(0, r.w - r.bw - 2 * q);
  const c = Math.max(0, r.h - r.bw - 2 * q);
  const l = (Math.PI / 2) * q;
  const P = 2 * (a + c) + 4 * l;
  const x0 = r.x + i + q;
  const x1 = r.x + r.w - i - q;
  const y0 = r.y + i + q;
  const y1 = r.y + r.h - i - q;
  const half = Math.max(14, Math.min(40, 0.1 * P));
  let d = '';
  for (const v of r.waves) {
    const lap = (5 + 0.62 * Math.sqrt(P)) * v.slow;
    // (malo ubrza pa uspori, nikad ne stane)
    const mid = v.at * P + (r.dir * P * (t + 0.5 * Math.sin(0.45 * t + v.ph))) / lap;
    const L = half * v.size;
    const top = (0.86 + 0.14 * Math.sin(0.8 * t + 2 * v.ph)) * grow * (0.4 + 0.6 * v.size);
    const M = Math.max(6, Math.round((2 * L) / 5.5));
    // (krivulja kroz točke na zavoju zareže prema sredini – toliko se točke odmaknu)
    const cut = 0.66 * q * (1 / Math.cos(Math.min(1, L / M / q)) - 1);
    const out: number[] = [];
    const inn: number[] = [];
    for (let k = 0; k <= M; k++) {
      const u = (2 * k) / M - 1;
      let s = (((mid + u * L) % P) + P) % P;
      let x: number;
      let y: number;
      let nx = 0;
      let ny = 0;
      let bend = 0;
      if (s < a) {
        x = x0 + s;
        y = y0 - q;
        ny = -1;
      } else if ((s -= a) < l) {
        bend = cut;
        nx = Math.sin(s / q);
        ny = -Math.cos(s / q);
        x = x1 + q * nx;
        y = y0 + q * ny;
      } else if ((s -= l) < c) {
        x = x1 + q;
        y = y0 + s;
        nx = 1;
      } else if ((s -= c) < l) {
        bend = cut;
        nx = Math.cos(s / q);
        ny = Math.sin(s / q);
        x = x1 + q * nx;
        y = y1 + q * ny;
      } else if ((s -= l) < a) {
        x = x1 - s;
        y = y1 + q;
        ny = 1;
      } else if ((s -= a) < l) {
        bend = cut;
        nx = -Math.sin(s / q);
        ny = Math.cos(s / q);
        x = x0 + q * nx;
        y = y1 + q * ny;
      } else if ((s -= l) < c) {
        x = x0 - q;
        y = y1 - s;
        nx = -1;
      } else {
        s -= c;
        bend = cut;
        nx = -Math.cos(s / q);
        ny = -Math.sin(s / q);
        x = x0 + q * nx;
        y = y0 + q * ny;
      }
      // val sjedi na vanjskom rubu crte (i je pola njezine debljine): na krajevima je nula, na vrhu SWELL
      const b = bell(u, 0.2 * r.dir) * top;
      const o = i + bend + SWELL * b;
      const n = i + bend - UNDER * b;
      out.push(x + nx * o, y + ny * o);
      inn.push(x + nx * n, y + ny * n);
    }
    // glatko kroz točke: vrhom vala do čela, uz crtu natrag
    d += `M${n2(out[0])} ${n2(out[1])}`;
    for (let k = 1; k < M; k++) d += `Q${n2(out[2 * k])} ${n2(out[2 * k + 1])} ${n2((out[2 * k] + out[2 * k + 2]) / 2)} ${n2((out[2 * k + 1] + out[2 * k + 3]) / 2)}`;
    d += `L${n2(out[2 * M])} ${n2(out[2 * M + 1])}`;
    for (let k = M - 1; k > 0; k--) d += `Q${n2(inn[2 * k])} ${n2(inn[2 * k + 1])} ${n2((inn[2 * k] + inn[2 * k - 2]) / 2)} ${n2((inn[2 * k + 1] + inn[2 * k - 1]) / 2)}`;
    d += 'Z';
  }
  return d;
}

const inView = (b: DOMRect) => b.width > 0 && b.right > -NEAR && b.left < window.innerWidth + NEAR && b.bottom > -NEAR && b.top < window.innerHeight + NEAR;

/**
 * Gdje su elementi retka koji se vide; crtež je velik samo koliko oni zajedno (redak zna biti duži od zaslona). Preglednik
 * crtu nacrta na cijelim pikselima zaslona, pa i val kreće od istih rubova. Vraća je li ijedan od njih na zaslonu.
 */
function measure(g: Group): boolean {
  const at = g.host.getBoundingClientRect();
  if (!inView(at)) return false;
  // (dok se prozor otvara ili zatvara sve je umanjeno: ostaju mjere od prije)
  if (Math.abs(at.width - g.host.offsetWidth) > 1) return !!g.svg;
  const d = window.devicePixelRatio || 1;
  const px = (v: number) => Math.round(v * d) / d;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  g.recs.forEach((r) => {
    const b = r.el.getBoundingClientRect();
    const on = inView(b);
    // (tko tek dođe na zaslon, njegov val izraste iz nule)
    if (on && !r.on) r.amp = 0;
    r.on = on;
    if (!on) return;
    const w = px(b.right) - px(b.left);
    const h = px(b.bottom) - px(b.top);
    if (!r.bw || w !== r.w || h !== r.h) {
      const cs = getComputedStyle(r.el);
      r.bw = parseFloat(cs.borderTopWidth) || 1;
      r.r = parseFloat(cs.borderTopLeftRadius) || 0;
    }
    r.x = px(b.left);
    r.y = px(b.top);
    r.w = w;
    r.h = h;
    left = Math.min(left, r.x);
    top = Math.min(top, r.y);
    right = Math.max(right, r.x + w);
    bottom = Math.max(bottom, r.y + h);
  });
  if (right < left) return false;
  left -= PAD;
  top -= PAD;
  g.recs.forEach((r) => {
    if (!r.on) return;
    r.x -= left;
    r.y -= top;
  });
  // (desno i dolje crtež ne smije preko retka, inače bi se niz dao odlistati dalje od zadnjeg elementa; val se crta i izvan njega)
  const bx = g.host.clientLeft;
  const by = g.host.clientTop;
  const fit = (v: number) => Math.max(0, Math.floor(v * 100) / 100);
  g.box = [n2(left - at.left - bx), n2(top - at.top - by), fit(Math.min(right + PAD, at.right - bx) - left), fit(Math.min(bottom + PAD, at.bottom - by) - top)].join(' ');
  return true;
}

function draw(g: Group, t: number) {
  if (!g.svg) return;
  if (g.svg.dataset.rub !== g.box) {
    const [x, y, w, h] = g.box.split(' ');
    g.svg.dataset.rub = g.box;
    g.svg.style.left = `${x}px`;
    g.svg.style.top = `${y}px`;
    g.svg.setAttribute('width', w);
    g.svg.setAttribute('height', h);
  }
  const dt = Math.max(0, Math.min(0.2, t - g.t));
  g.t = t;
  g.time += dt;
  const ds = new Map<string, string>();
  g.recs.forEach((r) => {
    r.amp = r.amp < r.fade ? Math.min(r.fade, r.amp + dt / RISE) : Math.max(r.fade, r.amp - dt / FALL);
    if (r.on) ds.set(r.line, (ds.get(r.line) || '') + waves(r, g.time));
  });
  ds.forEach((d, line) => {
    let p = g.paths.get(line);
    if (!p) {
      p = document.createElementNS(NS, 'path');
      p.setAttribute('fill', line);
      g.svg?.appendChild(p);
      g.paths.set(line, p);
    }
    p.setAttribute('d', d);
  });
  g.paths.forEach((p, line) => {
    if (ds.has(line)) return;
    p.remove();
    g.paths.delete(line);
  });
}

function make(g: Group, t: number) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;pointer-events:none;overflow:visible;will-change:transform';
  g.svg = svg;
  g.t = t;
  g.recs.forEach((r) => {
    r.amp = 0;
  });
  draw(g, t);
  // odmah iza zadnjeg elementa: iznad njihovih crta, a ispod svega što je u retku poslije njih
  let last = g.host.lastElementChild;
  while (last && !byEl.has(last)) last = last.previousElementSibling;
  if (last) last.after(svg);
  else g.host.appendChild(svg);
  // Kad se u retku išta pomakne (drugi tekst, veća slova, novi ili maknuti gumb), val je u istoj sličici na novom mjestu.
  const again = () => {
    measure(g);
    draw(g, liquidNow());
  };
  const ro = new ResizeObserver(again);
  const mind = () => {
    ro.disconnect();
    ro.observe(g.host);
    for (const c of g.host.children) if (c !== svg) ro.observe(c);
  };
  mind();
  g.ro = ro;
  g.mo = new MutationObserver(() => {
    again();
    mind();
  });
  g.mo.observe(g.host, { childList: true });
}

function unmake(g: Group) {
  g.ro?.disconnect();
  g.mo?.disconnect();
  g.svg?.remove();
  g.svg = g.ro = g.mo = null;
  g.paths.clear();
}

const paused = (g: Group) => {
  for (const r of g.recs) return r.scope.current;
  return true;
};

function tick(t: number) {
  ticks++;
  if (ticks % LOOK === 0) {
    const now = performance.now();
    const fresh: Group[] = [];
    // (sva mjerenja prije ikakva pisanja, pa se raspored ne računa nanovo)
    groups.forEach((g) => {
      if (paused(g)) return;
      if (!measure(g)) {
        g.seen = 0;
        return;
      }
      g.last = now;
      g.seen++;
      if (!g.svg && g.seen > 1 && fresh.length < NEW_PER_LOOK) fresh.push(g);
    });
    fresh.forEach((g) => make(g, t));
    let off = 0;
    groups.forEach((g) => {
      if (!g.svg || now - g.last < KEEP || off >= NEW_PER_LOOK) return;
      off++;
      unmake(g);
    });
    return;
  }
  // svaki redak ~7 puta u sekundi (val je spor i nizak, pa se korak ne vidi), polovica u jednom otkucaju, polovica u drugom
  groups.forEach((g) => {
    if (g.svg && g.seen && (ticks + g.turn) % 2 === 0 && !paused(g)) draw(g, t);
  });
}

function add(el: HTMLElement, host: HTMLElement, scope: Rec['scope'], line: string, fade: number): () => void {
  const R = Math.random;
  const one: Wave = { at: R(), slow: 0.9 + 0.3 * R(), size: 1, ph: 6.3 * R() };
  // drugi val je manji i sporiji: prvi ga s vremena na vrijeme sustigne, stope se u jedan i opet razdvoje
  const two: Wave = { at: one.at + 0.4 + 0.2 * R(), slow: one.slow * (1.25 + 0.25 * R()), size: 0.72 + 0.1 * R(), ph: 6.3 * R() };
  const r: Rec = { el, scope, line, fade, amp: 0, on: false, x: 0, y: 0, w: 0, h: 0, r: 0, bw: 0, dir: R() < 0.5 ? 1 : -1, waves: R() < 0.35 ? [one] : [one, two] };
  let g = groups.get(host);
  if (!g) {
    g = { host, recs: new Set(), svg: null, paths: new Map(), box: '', ro: null, mo: null, seen: 0, last: 0, t: 0, time: 0, turn: turns++ };
    groups.set(host, g);
  }
  const own = g;
  own.recs.add(r);
  byEl.set(el, r);
  if (!stop) stop = onLiquid(tick);
  return () => {
    own.recs.delete(r);
    byEl.delete(el);
    if (own.recs.size) return;
    unmake(own);
    groups.delete(host);
    if (!groups.size) {
      stop?.();
      stop = null;
    }
  };
}

/**
 * Val u obrubu elementa `ref` (`near`: njegova roditelja ili prethodnog susjeda). `line` je boja crte, a `fade` koliko se
 * crta vidi – 1 dok element nije odabran, 0 kad jest (tada vala nema). Bez boje crte (`null`) element nema val – obrub mu
 * crta netko drugi (dimljeno staklo u analizi, `Smoke.tsx`).
 */
export function useRub(ref: React.RefObject<unknown>, line: string | null, fade = 1, near?: 'parent' | 'before') {
  const none = line === null;
  const scope = useContext(LiquidScope);
  const live = useRef<HTMLElement | null>(null);
  const want = useRef({ line: line || '', fade });
  useLayoutEffect(() => {
    want.current = { line: line || '', fade };
    const r = live.current ? byEl.get(live.current) : undefined;
    if (!r || !line) return;
    r.line = line;
    r.fade = fade;
  }, [line, fade]);
  useEffect(() => {
    const own = ref.current as HTMLElement | null;
    const el = near === 'parent' ? own?.parentElement : near === 'before' ? (own?.previousElementSibling as HTMLElement | null) : own;
    const host = el?.parentElement;
    if (!WEB || none || !el || !host || typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined' || calm()) return;
    // (provjere uspoređuju zaslon s valovima i bez njih)
    if (process.env.EXPO_PUBLIC_STRESS === '1' && (window as unknown as { __bezVala?: boolean }).__bezVala) return;
    const off = add(el, host, scope, want.current.line, want.current.fade);
    live.current = el;
    return () => {
      live.current = null;
      off();
    };
  }, [ref, scope, near, none]);
}

const NOWHERE = { position: 'absolute', width: 0, height: 0 } as const;
/** Isto za element koji nema svoju referencu: stavi se u njega kao zadnje dijete ili (`before`) odmah iza njega. */
export function Rub({ line, on = true, before }: { line: string; /** element nije odabran */ on?: boolean; before?: boolean }) {
  const ref = useRef<ViewInstance>(null);
  useRub(ref, line, on ? 1 : 0, before ? 'before' : 'parent');
  return WEB ? <View ref={ref} pointerEvents="none" style={NOWHERE} /> : null;
}
