import { RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { PERO, PERO_DJ } from '../data/pero';
import { play } from './play';

// Nazivi u analizi (podaci o vinu na vrhu i podkategorije) ispišu se kao nalivperom – vlasnik, 1. 1. 2027.: „neka se napisu
// jednako kao slovo u kategoriji animacija mora biti glatka i izgledati kao da se nalifperom nacrta … sve izvede u 1.8s”.
//  · Pri svakom ulasku u analizu (otvaranje ili povratak na karticu) svaki se natpis napiše jednom, kad se prvi put pokaže na
//    zaslonu. Kad se poslije odlista gore-dolje ili u drugu kategoriju i natrag, već stoji napisan.
//  · Piše se stvarno slovo: preko njega raste trag pera po potezima iz `data/pero.ts` (središnja crta, debljina, redoslijed), a
//    slovo se vidi samo gdje je pero prošlo; crta ispod njega ide s perom. Kad je napisano, pretopi se u sam natpis ispod (isti
//    je, pa se zamjena ne vidi).
//  · Što se na vrhu promijeni kasnije (upisan naziv, pročitana etiketa) ne piše se, nego samo dođe kao i dosad.

/** Oznaka natpisa koji se ispisuje: `naslov` kad se prvi put pokaže, `polje` samo pri ulasku. `more` su ostale oznake. */
export const penMark = (kind: 'naslov' | 'polje', more?: object) => ({ dataSet: { ...more, pero: kind } }) as object;

/** Koliko najviše traje ispis svega što je na zaslonu pri ulasku, zajedno s pretapanjem (ms). */
const ALL = 1800;
/** Pretapanje ispisanog slova u sam natpis. */
const MELT = 180;
/** Jedan natpis: osnovica i dodatak po slovu, najviše `ONE_MAX` (ms). */
const ONE = 420;
const LETTER = 44;
const ONE_MAX = 980;
/** Razmak između natpisa koji kreću zajedno, odozgo prema dolje (najviše; manji kad ih je puno). */
const STEP = 150;
/** Na font koji se ne učita ni za ovoliko ne čeka se dalje: natpis se samo pojavi. */
const FONT_WAIT = 1500;
/** Podatak koji se na vrhu pojavi kasnije od ovoga nije dio ulaska. */
const ENTRY = 300;

const WEB = Platform.OS === 'web' && typeof document !== 'undefined';
const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const STRESS = process.env.EXPO_PUBLIC_STRESS === '1' && WEB;
const LOG: { text: string; at: number; from: number; to: number; items: number }[] = [];
if (STRESS) {
  const ink = (c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) n += d[i];
    return n;
  };
  // (za provjeru `scripts/provjere/nalivpero.js`: koji je udio slova već na papiru)
  const state = () => [...RUN.values()].map((r) => ({ text: r.el.textContent, el: r.el, melt: !!r.melt, seen: r.art ? ink(r.art.view) / ink(r.art.ink) : 0, top: r.art ? +(r.art.view.style.opacity || 1) : 0 }));
  (window as unknown as { __pero?: object }).__pero = { log: LOG, state };
}

if (WEB && !document.getElementById('bt-pero')) {
  const st = document.createElement('style');
  st.id = 'bt-pero';
  st.textContent =
    `@font-face{font-family:'Batonnage Pero';src:url(data:font/woff2;base64,${PERO_DJ}) format('woff2');unicode-range:U+111}` +
    // (još nenapisano se ne vidi; dok se piše, slova natpisa su prozirna – vidi se samo crta ispod njih, dokle je pero stiglo)
    '[data-nalivpero] [data-pero]:not([data-napisano]){opacity:0}[data-pero][data-pise]{opacity:1!important}' +
    '[data-pero][data-pise],[data-pero][data-pise] *{-webkit-text-fill-color:transparent!important;text-shadow:none!important}' +
    `[data-pero][data-susi],[data-pero][data-susi] *{transition:text-shadow ${MELT}ms linear}`;
  document.head.appendChild(st);
}

// ——— potezi ———
/** Potez: točke x, y, polumjer (udio veličine slova; y prema dolje od osnovne crte). */
type Stroke = number[][];
const GLYPHS = new Map<string, Stroke[]>();
function strokes(family: string, ch: string): Stroke[] | null {
  const key = family + ch;
  const hit = GLYPHS.get(key);
  if (hit) return hit;
  const raw = PERO[family]?.[ch];
  if (!raw) return null;
  const b = atob(raw);
  const out: Stroke[] = [];
  for (let i = 0; i < b.length; ) {
    const s: Stroke = [];
    for (let n = b.charCodeAt(i++); n > 0; n--, i += 3) s.push([b.charCodeAt(i) / 100 - 0.6, b.charCodeAt(i + 1) / 128 - 1.2, b.charCodeAt(i + 2) / 1000]);
    out.push(s);
  }
  GLYPHS.set(key, out);
  return out;
}

const bare = (name: string) => name.trim().replace(/^["']|["']$/g, '');
/** Font kojim se piše, prvi naveden za koji ima poteza (ako ga nema, prvi naveden): obitelj, rez i ime pod kojim su mu potezi. */
type Pen = { family: string; italic: boolean; strokes: string };
function penOf(cs: CSSStyleDeclaration): Pen {
  const italic = cs.fontStyle === 'italic';
  const key = (f: string) => (italic ? `${f} Italic` : f);
  const all = cs.fontFamily.split(',').map(bare);
  const family = all.find((f) => PERO[key(f)]) ?? all[0];
  return { family, italic, strokes: key(family) };
}

let meter: CanvasRenderingContext2D | null = null;
type Box = { l: number; r: number; t: number; b: number };
/** Okvir samog slova (udio veličine slova). */
function inkBox(g: CanvasRenderingContext2D, font: string, size: number, ch: string): Box {
  g.font = font;
  const m = g.measureText(ch);
  return { l: -m.actualBoundingBoxLeft / size, r: m.actualBoundingBoxRight / size, t: -m.actualBoundingBoxAscent / size, b: m.actualBoundingBoxDescent / size };
}
/** Potez slijeva nadesno koji otkrije cijeli pojas (za znak bez zapisanih poteza i za kvačice). */
const sweep = (q: Box): Stroke => {
  const r = Math.max(0.03, (q.b - q.t) / 2 + 0.02);
  const y = (q.t + q.b) / 2;
  return [[q.l - r, y, r], [q.r + r, y, r]];
};
function strokesFor(g: CanvasRenderingContext2D, q: Letter): Stroke[] {
  const own = strokes(q.family, q.ch);
  if (own) return own;
  const all = inkBox(g, q.font, q.size, q.ch);
  const base = Array.from(q.ch.normalize('NFD'))[0];
  const body = base !== q.ch ? strokes(q.family, base) : null;
  if (!body) return [sweep(all)];
  // č, ž, é…: slovo, pa znak iznad (ili ispod) njega
  const plain = inkBox(g, q.font, q.size, base);
  const out = [...body];
  if (all.t < plain.t - 0.02) out.push(sweep({ ...all, b: plain.t, l: Math.max(all.l, plain.l + 0.05) }));
  if (all.b > plain.b + 0.02) out.push(sweep({ ...all, t: plain.b }));
  return out;
}

// ——— natpis ———
type Letter = { ch: string; x: number; y: number; size: number; font: string; family: string; colour: string; node: Node };
/** Dio puta pera: od točke do točke (px platna), debljina, redak i duljina puta do kraja ovog dijela. */
type Seg = { x: number; y: number; X: number; Y: number; w: number; line: number; end: number; len: number };
/** Pripremljen ispis: platna (trag na zaslonu, maska poteza, slova), put pera i dokle je stigao (i po retku, za crtu ispod). */
type Art = { view: HTMLCanvasElement; mask: HTMLCanvasElement; ink: HTMLCanvasElement; path: Seg[]; i: number; under: number; reach: number[]; dx: number; dpr: number; place: string; parts: Part[] };
/** Dio natpisa s vlastitim slovima (npr. dva podatka u istom retku) i njegova boja. */
type Part = { el: HTMLElement; rgb: string; a: number };
type Run = { el: HTMLElement; from: number; dur: number; art: Art | null; melt: number };
const RUN = new Map<HTMLElement, Run>();
let raf = 0;

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
};

/** Slova natpisa i gdje je svako na zaslonu (`y` je osnovna crta). */
function letters(g: CanvasRenderingContext2D, el: HTMLElement): { list: Letter[]; line: boolean } {
  const list: Letter[] = [];
  let line = false;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const cs = getComputedStyle(n.parentElement!);
    const size = parseFloat(cs.fontSize);
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const family = penOf(cs).strokes;
    for (let p = n.parentElement; p && !line; p = p === el ? null : p.parentElement) line = getComputedStyle(p).textDecorationLine.includes('underline');
    g.font = font;
    const m = g.measureText('x');
    const up = m.fontBoundingBoxAscent;
    const down = m.fontBoundingBoxDescent;
    const s = n.nodeValue || '';
    for (let i = 0; i < s.length; ) {
      const ch = String.fromCodePoint(s.codePointAt(i)!);
      range.setStart(n, i);
      range.setEnd(n, (i += ch.length));
      // (Safari prvom slovu novog retka doda i prazan okvir na kraju prethodnog – zato ne zajednički okvir)
      const r = [...range.getClientRects()].reverse().find((q) => q.width);
      if (!r) continue;
      list.push({ ch, x: r.left, y: r.top + (r.height - up - down) / 2 + up, size, font, family, colour: cs.color, node: n });
    }
  }
  return { list, line };
}

const placeOf = (el: HTMLElement) => `${el.offsetLeft} ${el.offsetTop} ${el.offsetWidth} ${el.offsetHeight}`;

/** Pripremi ispis natpisa; `null` kad se nema što (ili čime) pisati. */
function prepare(el: HTMLElement): Art | null {
  const parent = el.parentElement;
  meter ??= document.createElement('canvas').getContext('2d');
  if (!parent || !meter) return null;
  const { list, line } = letters(meter, el);
  if (!list.length) return null;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const home = parent.getBoundingClientRect();
  const box = el.getBoundingClientRect();
  const big = Math.max(...list.map((q) => q.size));
  // (vitice slova prelaze svoj okvir)
  const x0 = Math.floor(Math.min(...list.map((q) => q.x)) - big * 0.7);
  const y0 = Math.floor(Math.min(...list.map((q) => q.y)) - big * 1.15);
  const w = Math.ceil((Math.max(...list.map((q) => q.x)) + big * 1.9 - x0) * dpr);
  const h = Math.ceil((Math.max(...list.map((q) => q.y)) + big * 0.7 - y0) * dpr);
  const ink = canvas(w, h);
  const g = ink.getContext('2d');
  if (!g) return null;
  g.scale(dpr, dpr);
  // slova se crtaju u komadima kako i stoje (isti čvor, isti redak), pa su razmaci među njima isti kao u natpisu
  const rows: { y: number; top: number; bottom: number }[] = [];
  const rowOf = (q: Letter) => {
    let k = rows.findIndex((r) => Math.abs(r.y - q.y) < q.size * 0.5);
    if (k < 0) k = rows.push({ y: q.y, top: q.y - q.size, bottom: q.y + q.size * 0.4 }) - 1;
    return k;
  };
  for (let i = 0; i < list.length; ) {
    const a = list[i];
    let s = '';
    for (; i < list.length && list[i].node === a.node && Math.abs(list[i].y - a.y) < 2; i++) s += list[i].ch;
    g.font = a.font;
    g.fillStyle = a.colour;
    g.fillText(s, a.x - x0, a.y - y0);
  }
  const path: Seg[] = [];
  let end = 0;
  for (const q of list) {
    if (!q.ch.trim()) continue;
    const at = (p: number[]) => [(q.x + p[0] * q.size - x0) * dpr, (q.y + p[1] * q.size - y0) * dpr, ((p[2] * 1.16 + 0.011) * q.size + 0.35) * dpr];
    const row = rowOf(q);
    for (const s of strokesFor(meter, q)) {
      let a = at(s[0]);
      for (let k = Math.min(1, s.length - 1); k < s.length; k++) {
        const b = at(s[k]);
        // (točka je kratak potez)
        const len = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.6 * a[2]);
        end += len;
        path.push({ x: a[0], y: a[1], X: b[0], Y: b[1], w: a[2] + b[2], line: row, end, len });
        a = b;
      }
    }
  }
  if (!path.length) return null;
  const view = canvas(w, h);
  Object.assign(view.style, { position: 'absolute', left: `${x0 - home.left - parent.clientLeft}px`, top: `${y0 - home.top - parent.clientTop}px`, width: `${w / dpr}px`, height: `${h / dpr}px`, pointerEvents: 'none' });
  view.setAttribute('aria-hidden', 'true');
  view.dataset.trag = '';
  // crta ispod slova otkriva se red po red, dokle je pero stiglo
  if (line) {
    const mask = rows.map((_, i) => `linear-gradient(90deg,#000 calc(var(--pero${i},-9px) - 5px),transparent calc(var(--pero${i},-9px) + 5px))`).join(',');
    const size = rows.map((r) => `100% ${(r.bottom - r.top).toFixed(1)}px`).join(',');
    const where = rows.map((r) => `0 ${(r.top - box.top).toFixed(1)}px`).join(',');
    for (const [k, v] of [['image', mask], ['size', size], ['position', where], ['repeat', 'no-repeat']]) {
      el.style.setProperty(`-webkit-mask-${k}`, v);
      el.style.setProperty(`mask-${k}`, v);
    }
  }
  const parts = new Map<HTMLElement, Part>();
  for (const q of list) {
    const c = q.colour.match(/[\d.]+/g) || [];
    const e = q.node.parentElement!;
    parts.set(e, { el: e, rgb: c.slice(0, 3).join(','), a: c.length > 3 ? +c[3] : 1 });
  }
  return { view, mask: canvas(w, h), ink, path, i: 0, under: line ? rows.length : 0, reach: rows.map(() => -9), dx: x0 - box.left, dpr, place: placeOf(el), parts: [...parts.values()] };
}

const ease = (k: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, k)))) / 2;

/** Trag pera do `k` puta (0–1), pa kroz njega slova; i crta ispod njih dotle. */
function draw(el: HTMLElement, a: Art, k: number) {
  const m = a.mask.getContext('2d');
  const v = a.view.getContext('2d');
  if (!m || !v) return;
  const to = a.path[a.path.length - 1].end * k;
  m.lineCap = 'round';
  m.strokeStyle = '#000';
  for (; a.i < a.path.length; a.i++) {
    const s = a.path[a.i];
    const q = Math.min(1, (to - s.end + s.len) / s.len);
    if (q <= 0) break;
    const x = s.x + (s.X - s.x) * q;
    m.lineWidth = s.w;
    m.beginPath();
    m.moveTo(s.x, s.y);
    // (crta bez duljine se u nekim preglednicima ne nacrta)
    m.lineTo(x + 0.01, s.y + (s.Y - s.y) * q);
    m.stroke();
    a.reach[s.line] = Math.max(a.reach[s.line], x / a.dpr + a.dx);
    if (q < 1) break;
  }
  v.globalCompositeOperation = 'copy';
  v.drawImage(a.mask, 0, 0);
  v.globalCompositeOperation = 'source-in';
  v.drawImage(a.ink, 0, 0);
  const now = a.path[Math.min(a.i, a.path.length - 1)].line;
  for (let i = 0; i < a.under; i++) el.style.setProperty(`--pero${i}`, i < now || k >= 1 ? '200%' : `${a.reach[i].toFixed(1)}px`);
}

/**
 * Pretapanje traga u natpis, `k` 0–1: slova natpisa dođu ispod traga, pa trag nestane. Računa se ovdje, a ne prijelazom u
 * CSS-u: u Safariju bi redak od više dijelova kasnio (boja se nasljeđuje, pa svaki dio iznova kreće za onim iznad sebe).
 */
function melt(a: Art, k: number) {
  for (const q of a.parts) q.el.style.setProperty('-webkit-text-fill-color', `rgba(${q.rgb},${(q.a * Math.min(1, k * 1.7)).toFixed(3)})`);
  a.view.style.opacity = Math.min(1, (1 - k) * 1.7).toFixed(3);
}

function bin(el: HTMLElement, a: Art | null) {
  if (!a) return;
  a.view.remove();
  for (const q of a.parts) q.el.style.removeProperty('-webkit-text-fill-color');
  // (Safari platna inače dugo drži u memoriji)
  for (const c of [a.view, a.mask, a.ink]) c.width = c.height = 0;
  for (let i = 0; i < a.under; i++) el.style.removeProperty(`--pero${i}`);
  for (const k of ['image', 'size', 'position', 'repeat']) {
    el.style.removeProperty(`-webkit-mask-${k}`);
    el.style.removeProperty(`mask-${k}`);
  }
}
/** Kraj ispisa (ili prekid): trag se makne, a natpis je onakav kako ga kaže oznaka `data-napisano`. */
function drop(r: Run) {
  RUN.delete(r.el);
  bin(r.el, r.art);
  r.art = null;
  r.el.removeAttribute('data-pise');
  r.el.removeAttribute('data-susi');
}
/** Natpis se vidi bez ispisa; `soft` = pojavi se glatko. */
function show(el: HTMLElement, soft = false) {
  if (el.dataset.napisano !== undefined) return;
  el.dataset.napisano = '';
  if (soft) play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
}

/** Je li natpis spreman za pisanje (platna se slažu tek kad dođe na red, pa ulazak u analizu ne zastane). */
function begin(r: Run): boolean {
  try {
    r.art = prepare(r.el);
  } catch {
    r.art = null;
  }
  if (!r.art) return false;
  r.el.dataset.pise = '';
  r.el.parentElement!.appendChild(r.art.view);
  return true;
}

function tick(now: number) {
  raf = 0;
  RUN.forEach((r) => {
    if (!r.el.isConnected) return drop(r);
    if (r.melt) return now - r.melt < MELT ? melt(r.art!, (now - r.melt) / MELT) : drop(r);
    if (now < r.from) return;
    // (raspored se usred ispisa promijenio, npr. stigao je font ili druga veličina slova: nastavi na novom mjestu)
    if (r.art && r.art.place !== placeOf(r.el)) {
      bin(r.el, r.art);
      r.art = null;
    }
    if (!r.art && !begin(r)) {
      drop(r);
      return show(r.el, true);
    }
    const k = (now - r.from) / r.dur;
    draw(r.el, r.art!, ease(k));
    if (k < 1) return;
    // napisano: trag se pretopi u sam natpis
    r.melt = now;
    melt(r.art!, 0);
    r.el.dataset.susi = '';
    r.el.dataset.napisano = '';
    r.el.removeAttribute('data-pise');
  });
  if (RUN.size) raf = requestAnimationFrame(tick);
}

/** Fontovi natpisa (slova s kvačicama su u zasebnoj datoteci). Dok popis fontova ne stigne, preglednik ne nađe ništa. */
function fontsOf(el: HTMLElement): Promise<unknown> {
  const text = el.textContent || 'a';
  const fonts = new Map<string, Pen>();
  for (const e of [el, ...el.querySelectorAll<HTMLElement>('*')]) {
    if (![...e.childNodes].some((n) => n.nodeType === 3)) continue;
    const cs = getComputedStyle(e);
    fonts.set(`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, penOf(cs));
  }
  const known = (pen: Pen) => [...document.fonts].some((f) => bare(f.family) === pen.family && (f.style === 'italic') === pen.italic);
  const ask = (font: string, pen: Pen): Promise<unknown> =>
    document.fonts.load(font, text).then((got) => (known(pen) ? got : new Promise((ok) => setTimeout(ok, 100)).then(() => ask(font, pen))));
  return Promise.all([...fonts].map(([font, pen]) => ask(font, pen)));
}

/** Ispis označenih natpisa unutar `root`. */
function makePen(root: HTMLElement) {
  const known = new Set<HTMLElement>();
  let waiting: HTMLElement[] = [];
  let soon = 0;
  let stopped = false;
  const born = performance.now();
  const io = new IntersectionObserver(
    (list) => {
      for (const e of list) {
        const el = e.target as HTMLElement;
        if (!e.isIntersecting || e.intersectionRatio < 0.45 || el.dataset.napisano !== undefined || RUN.has(el) || waiting.includes(el)) continue;
        // (skrivena kartica stoji ispod one koja se vidi; kad dolazi, ušeta s ruba zaslona, pa ovo stigne ponovno)
        if (getComputedStyle(el).visibility !== 'hidden') waiting.push(el);
      }
      if (waiting.length && !soon) soon = requestAnimationFrame(start);
    },
    { threshold: 0.5 },
  );
  const start = () => {
    soon = 0;
    const now = waiting;
    waiting = [];
    const limit = new Promise<boolean>((ok) => setTimeout(() => ok(true), FONT_WAIT));
    Promise.race([Promise.all(now.map(fontsOf)).then(() => false), limit]).then(
      (late) => write(now, late),
      () => write(now, true),
    );
  };
  const write = (all: HTMLElement[], plain: boolean) => {
    if (stopped) return;
    const els = all.filter((el) => el.isConnected && el.dataset.napisano === undefined && !RUN.has(el));
    if (plain) return els.forEach((el) => show(el, true));
    if (!els.length) return;
    const at = new Map(els.map((el) => [el, el.getBoundingClientRect()]));
    els.sort((a, b) => at.get(a)!.top - at.get(b)!.top || at.get(a)!.left - at.get(b)!.left);
    const durs = els.map((el) => Math.min(ONE_MAX, ONE + LETTER * (el.textContent || '').length));
    const step = els.length > 1 ? Math.min(STEP, (ALL - MELT - 60 - Math.max(...durs)) / (els.length - 1)) : 0;
    const t0 = performance.now();
    els.forEach((el, i) => {
      const from = t0 + i * step;
      RUN.set(el, { el, from, dur: durs[i], art: null, melt: 0 });
      if (STRESS) LOG.push({ text: el.textContent || '', at: t0 - born, from, to: from + durs[i] + MELT, items: els.length });
    });
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const add = (el: HTMLElement) => {
    if (known.has(el)) return;
    known.add(el);
    // (podatak koji se na vrhu pojavi poslije – upisan ili pročitan s etikete – ne ispisuje se)
    if (el.dataset.pero === 'polje' && performance.now() - born > ENTRY) show(el);
    io.observe(el);
  };
  const scan = (n: Node) => {
    if (!(n instanceof HTMLElement)) return;
    if (n.dataset.pero !== undefined) add(n);
    n.querySelectorAll<HTMLElement>('[data-pero]').forEach(add);
  };
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      m.addedNodes.forEach(scan);
      if (!RUN.size) continue;
      // promijenjen tekst usred ispisa: odmah se vidi pravi
      const at = m.target instanceof HTMLElement ? m.target : m.target.parentElement;
      const r = RUN.get(at?.closest<HTMLElement>('[data-pero]') as HTMLElement);
      if (r) {
        drop(r);
        show(r.el);
      }
    }
    known.forEach((el) => {
      if (el.isConnected) return;
      known.delete(el);
      io.unobserve(el);
    });
  });
  root.dataset.nalivpero = '';
  scan(root);
  mo.observe(root, { childList: true, subtree: true, characterData: true });
  const halt = (el: HTMLElement) => {
    const r = RUN.get(el);
    if (r) drop(r);
  };
  return {
    /** Kartica je otišla sa zaslona: sve se isprazni, a pri povratku ispiše iznova. */
    blank() {
      known.forEach((el) => {
        halt(el);
        el.removeAttribute('data-napisano');
      });
    },
    /** Kartica je opet na zaslonu: napiši što se vidi, a još je prazno (npr. nije došla klizanjem). */
    wake() {
      known.forEach((el) => {
        if (el.dataset.napisano !== undefined || RUN.has(el)) return;
        io.unobserve(el);
        io.observe(el);
      });
    },
    stop() {
      stopped = true;
      io.disconnect();
      mo.disconnect();
      if (soon) cancelAnimationFrame(soon);
      known.forEach(halt);
      delete root.dataset.nalivpero;
    },
  };
}

/**
 * Ispisuju se natpisi označeni s `penMark` na stranici kojoj je `first` prvi dio. `hides` raste kad kartica ode sa zaslona
 * (`useTabHides`), a `visits` kad se na nju vrati (`useTabVisits`).
 */
export function usePen(first: RefObject<unknown>, hides: number, visits: number) {
  const pen = useRef<ReturnType<typeof makePen> | null>(null);
  useLayoutEffect(() => {
    const root = (first.current as HTMLElement | null)?.parentElement;
    if (!WEB || !root || typeof IntersectionObserver === 'undefined' || !document.fonts || calm()) return;
    const p = makePen(root);
    pen.current = p;
    return () => {
      pen.current = null;
      p.stop();
    };
  }, [first]);
  const seen = useRef(hides);
  useLayoutEffect(() => {
    if (seen.current === hides) return;
    seen.current = hides;
    // (izlazak iz aplikacije nije izlazak iz analize: to što je napisano, ostaje)
    if (!document.hidden) pen.current?.blank();
  }, [hides]);
  useEffect(() => pen.current?.wake(), [visits]);
}
