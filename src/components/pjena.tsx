// „Pjenušavo” (postavka `sparkling`, uz bilo koju boju teme): u odabranim ispunama (Chip, polje, značke, razine) dižu se
// mjehurići. Vlasnik, 1. 1. 2027.: svaki, bez obzira na veličinu, živi nasumično 2,5–8,4 s i tek tada pukne; na zaslonu ih je
// 20 % manje nego prije; vide se i u tekućini i ispred svega ostalog (slova, drugih elemenata, pozadine); sivkasti su – 75–100 %
// boje tekućine zamijenjeno je sivom, svaki drukčije. Svaki peti izađe iz ispune, odlebdi iznad nje i ondje pukne (27. 12.).
// Isto vrijedi i za mjehuriće koji izađu iz gumba na dodir (`burst`).
// Samo web: jedan zajednički tajmer (250 ms, bez rAF-a i bez React osvježavanja) rađa mjehuriće u ispunama koje su na zaslonu
// (IntersectionObserver) i nisu pod LiquidPause; sam pomak rade WAAPI animacije (transform, opacity). Dok je u tekućini, mjehurić
// je dio ispune; vani je u sloju ispred svega koji ide sa sadržajem dok se lista. Nativno: ništa.
import React, { useContext, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { scrollParentOf } from '../logic/glide';
import { useApp } from '../store';
import { LiquidPause } from './liquid';

type Rec = { el: HTMLElement; w: number; h: number; colour: string; vis: boolean; paused: boolean; next: number; alive: number };
/** Boja mjehurića: rub (i prasak) i cijeli mjehurić – sitan je kuglica svjetlija gore lijevo, velik je tanka prozirna opna. */
type Look = { rim: string; ball: string };
/** Njihanje u stranu (px, titraja u sekundi, faza) – isto u tekućini i izvan nje. */
type Sway = { a: number; f: number; ph: number };

const WEB = Platform.OS === 'web';
const TEST = process.env.EXPO_PUBLIC_STRESS === '1';
const recs = new Set<Rec>();
let timer: ReturnType<typeof setInterval> | null = null;
let forced = false;
const stat = { count: 0, escapes: 0, log: [] as { at: number; life: number; out: boolean; tap: boolean; rim: string; colour: string; end: number }[] };
const LIFE_MIN = 2500;
const LIFE_ADD = 5900;
const ESCAPE_P = 0.2; // svaki mjehurić: 20 % šanse da izleti (vlasnik, 27. 12.: dvostruko više nego prije)
const TAU = Math.PI * 2;

const R = Math.random;
const life = () => LIFE_MIN + R() * LIFE_ADD;
// (u prosjeku 1,55 mjehurića po ispuni; dok su živjeli ~2,5 s bilo ih je 1,93)
const nextIn = () => 1900 + R() * 3100;
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Sivkasta inačica boje tekućine: 75–100 % je zamijenjeno sivom, a siva od tekućine odudara (na tamnoj svjetlija, na svijetloj
 * tamnija). `big`: velik mjehurić koji je samo u zraku.
 */
function lookOf(colour: string, big = false): Look {
  const n = parseInt(colour.replace('#', '').slice(0, 6), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const own = 1 - (0.75 + R() * 0.25);
  // (boja tekućine pomaknuta na zadanu svjetlinu, pa približena sivoj)
  const at = (to: number, alpha: number) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(255, to + (v - lum) * own))))},${alpha})`;
  if (big) {
    const mid = 150 + R() * 60;
    const rim = at(mid * 1.15, 0.9);
    return { rim, ball: `radial-gradient(circle at 33% 29%,rgba(255,255,255,0.9) 0 6%,rgba(255,255,255,0) 20%),radial-gradient(circle closest-side,${at(mid, 0.1)} 50%,${at(mid, 0.3)} 84%,${rim} 92%,${at(mid, 0.5)})` };
  }
  const dark = lum < 150;
  const mid = dark ? lum + (255 - lum) * (0.42 + R() * 0.25) : lum * (0.56 + R() * 0.16);
  return { rim: at(mid * (dark ? 1.1 : 0.8), 1), ball: `radial-gradient(circle at 34% 30%,rgba(255,255,255,0.95) 0 9%,${at(mid + (255 - mid) * 0.45, 0.9)} 26%,${at(mid, 0.82)} 62%,${at(mid * (dark ? 0.9 : 0.72), 0.95)} 92%)` };
}

function mk(css: string, parent: HTMLElement): HTMLElement {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;pointer-events:none;' + css;
  parent.appendChild(d);
  return d;
}

/** Mjehurić promjera `d` sa sredinom u točki (0, 0) svog omota; omot se giba, a mjehurić raste i puca. */
function bubble(parent: HTMLElement, d: number, look: Look): { box: HTMLElement; ball: HTMLElement } {
  const box = mk('left:0;top:0;width:0;height:0', parent);
  const ball = mk(`left:${-d / 2}px;top:${-d / 2}px;width:${d}px;height:${d}px;border-radius:50%;background:${look.ball}`, box);
  return { box, ball };
}

/**
 * Sloj ispred svega u istom pomičnom dijelu zaslona – mjehurić izvan ispune ide sa sadržajem i ništa ga ne reže ni ne prekriva.
 * Visok je kao sam sadržaj, a što je ispod toga ne računa se: inače mjehurići s dna duge kategorije drže stranicu dugom i kad se prijeđe u
 * kraću (2. 1. 2027.: zaslon je ostao prazan dok nisu svi pukli). Prvo je dijete sadržaja jer `useGlideBlocks` i `useStay` gledaju što je na
 * njegovu kraju; da je ispred, brine se `z-index`.
 */
function layerOf(el: HTMLElement): HTMLElement {
  const sc = scrollParentOf(el);
  let root = sc ? el : document.body;
  while (sc && root.parentElement && root.parentElement !== sc) root = root.parentElement;
  const old = root.querySelector<HTMLElement>(':scope > [data-mjehurici]');
  if (old) return old;
  // (`hidden` je za starije preglednike koji ne znaju `clip`)
  const l = mk('left:0;top:0;right:0;bottom:0;overflow:hidden;overflow:visible clip;z-index:2147483000', root);
  root.insertBefore(l, root.firstChild);
  if (!sc) l.style.position = 'fixed';
  l.dataset.mjehurici = '';
  l.setAttribute('aria-hidden', 'true');
  return l;
}

/** Pukne: opna se raspe (isprekidan rub, zrake i kapljice), razmjerno veličini. */
function pop(box: HTMLElement, ball: HTMLElement, d: number, big: number, rim: string) {
  ball.animate([{ opacity: 1, transform: `scale(${big})` }, { opacity: 0, transform: `scale(${big * 1.4})` }], { duration: 110, fill: 'forwards' });
  const ph = R() * TAU;
  const at = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  const six = [0, 1, 2, 3, 4, 5].map((k) => (k / 6) * TAU + ph);
  const burstEl = mk(`left:-16px;top:-16px;width:32px;height:32px;opacity:0;scale:${(0.3 + (d * big) / 13).toFixed(2)}`, box);
  burstEl.innerHTML = `<svg width="32" height="32" viewBox="-16 -16 32 32"><g fill="none" stroke="${rim}" stroke-linecap="round"><circle r="5.5" stroke-width="1.2" stroke-dasharray="3 4"/><path stroke-width="1.1" d="${six.map((a) => `M${at(a, 8)}L${at(a, 11.5)}`).join('')}"/><path stroke-width="2" d="${[0, 2, 4].map((k) => `M${at(six[k] + 0.5, 13.5)}h0`).join('')}"/></g></svg>`;
  burstEl.animate([{ opacity: 1, transform: 'scale(0.7)' }, { opacity: 0.9, transform: 'scale(1.1)', offset: 0.4 }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 380, fill: 'forwards' }).onfinish = () => box.remove();
}

type Flight = { x: number; y: number; d: number; look: Look; /** koliko još živi (ms) */ ms: number; /** brzina kojom kreće (px/s) */ v: number; sway: Sway; /** koliko se njiše kad se rasprši */ wide: number; /** odmak u stranu koji se putem izgubi, i koliko ga na kraju odnese */ from?: number; drift?: number; delay?: number; grow: [number, number]; done?: () => void };
/** Izvan ispune: diže se sve sporije, njiše se i na kraju života pukne. */
function fly(layer: HTMLElement, { x, y, d, look, ms, v, sway, wide, from = 0, drift = 0, delay = 0, grow, done }: Flight) {
  const { box, ball } = bubble(layer, d, look);
  const up = (v * ms) / 1800;
  const kf: Keyframe[] = [];
  const n = Math.ceil(ms / 140);
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    const t = (p * ms) / 1000;
    const a = sway.a + (wide - sway.a) * Math.min(1, t / 1.5);
    const dx = a * Math.sin(sway.ph + sway.f * t * TAU) + from * Math.exp(-3 * t) + drift * (1 - Math.exp(-1.5 * t));
    kf.push({ offset: p, transform: `translate(${(x + dx).toFixed(2)}px,${(y - up * (1 - Math.pow(1 - p, 1.8))).toFixed(2)}px)` });
  }
  const size = Math.min(900, ms * 0.6);
  ball.animate([{ transform: `scale(${grow[0]})`, opacity: delay ? 0 : 1 }, { opacity: 1, offset: 0.2 }, { transform: `scale(${grow[1]})`, opacity: 1 }], { duration: size, delay, easing: 'ease-out', fill: 'both' });
  box.animate(kf, { duration: ms, delay, fill: 'both' }).onfinish = () => {
    done?.();
    pop(box, ball, d, grow[1], look.rim);
  };
}

/** Zapis za provjere: koliko je koji mjehurić živio. */
function note(ms: number, out: boolean, tap: boolean, look: Look, colour: string): () => void {
  stat.count++;
  if (out) stat.escapes++;
  if (!TEST) return () => undefined;
  const e = { at: performance.now(), life: ms, out, tap, rim: look.rim, colour, end: 0 };
  stat.log.push(e);
  return () => (e.end = performance.now());
}

/** Novi mjehurić u tekućini: naraste uz dno, diže se i njiše; ostane pod površinom ili izađe iz nje. */
function rise(r: Rec, force: boolean) {
  const { w, h } = r;
  const ms = life();
  const out = force || R() < ESCAPE_P;
  const look = lookOf(r.colour);
  const end = note(ms, out, false, look, r.colour);
  r.alive++;
  const rad = 1.3 + R() * 1.5;
  const d = rad * 2;
  // vodoravno unutar zaobljenih krajeva pilule
  const pad = Math.min(h / 2 + 2, w / 2 - 2); // bez rezanja: ostaje u ravnom dijelu pilule
  const x0 = pad + R() * Math.max(0, w - 2 * pad);
  const y0 = h - rad - 2;
  // (malo pod površinom, jer se ona pri nagibu na jednoj strani spusti; tko izlazi, prođe kroz nju)
  const y1 = out ? 0 : rad + 1.5 + h * 0.08;
  const v = 8 + rad * 3 + R() * 5;
  const climb = Math.min((Math.abs(y0 - y1) / v) * 1000, out ? ms * 0.6 : Infinity);
  const inside = out ? climb : ms;
  const sway = { a: 1.2 + R() * 2.4, f: 0.35 + R() * 0.5, ph: R() * TAU };
  const bias = out ? 0 : (R() - 0.5) * 1.2; // ponekad ubrza, ponekad uspori
  const at = (t: number): [number, number] => {
    const p = Math.min(1, t / climb);
    const q = p + (bias * Math.sin(p * TAU)) / TAU;
    const x = x0 + Math.sin(sway.ph + (sway.f * t * TAU) / 1000) * sway.a;
    return [Math.min(w - rad, Math.max(rad, x)), y0 + (y1 - y0) * q + (p < 1 ? 0 : 0.6 * Math.sin((t - climb) / 420))];
  };
  const { box, ball } = bubble(r.el, d, look);
  const n = Math.ceil(inside / 140);
  const kf = Array.from({ length: n + 1 }, (_, i): Keyframe => {
    const [x, y] = at((i / n) * inside);
    return { offset: i / n, transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)` };
  });
  ball.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out', fill: 'both' });
  const a = box.animate(kf, { duration: inside, fill: 'forwards' });
  const gone = () => {
    r.alive = Math.max(0, r.alive - 1);
    end();
  };
  a.oncancel = gone;
  a.onfinish = () => {
    if (!out || !r.el.isConnected) {
      gone();
      if (r.el.isConnected) pop(box, ball, d, 1, look.rim);
      return;
    }
    const layer = layerOf(r.el);
    const o = layer.getBoundingClientRect();
    const q = r.el.getBoundingClientRect();
    const ph = sway.ph + (sway.f * inside * TAU) / 1000;
    fly(layer, { x: q.left - o.left + x0, y: q.top - o.top + y1, d, look, ms: ms - inside, v: (Math.abs(y0 - y1) / climb) * 1000, sway: { ...sway, ph }, wide: 4 + R() * 3, from: at(inside)[0] - x0 - Math.sin(ph) * sway.a, grow: [1, 1.45], done: gone });
    box.remove();
  };
}

/** Mjehurići koji na dodir izađu oko gumba `host` (Profesionalac): žive i puknu kao i svi drugi. */
export function burst(host: unknown, colour: string) {
  const el = host as HTMLElement | null;
  if (!WEB || !el?.offsetWidth || reduced()) return;
  const layer = layerOf(el);
  const o = layer.getBoundingClientRect();
  const q = el.getBoundingClientRect();
  // (20 % manje nego prije: bilo ih je 3–6)
  for (let i = Math.round((3 + Math.floor(R() * 4)) * 0.8); i > 0; i--) {
    const side = Math.floor(R() * 3); // 0 gore, 1 lijevo, 2 desno
    const x = side === 0 ? q.width * (0.1 + R() * 0.8) : side === 1 ? -2 : q.width + 2;
    const y = side === 0 ? -2 : q.height * (0.2 + R() * 0.6);
    const look = lookOf(colour, true);
    const ms = life();
    fly(layer, {
      x: q.left - o.left + x, y: q.top - o.top + y, d: 8 + R() * 11, look, ms, v: 14 + R() * 12,
      sway: { a: 0, f: 0.4 + R() * 0.4, ph: R() * TAU }, wide: 3 + R() * 3, drift: side === 0 ? (R() - 0.5) * 14 : (side === 1 ? -1 : 1) * (6 + R() * 12),
      delay: i * (50 + R() * 80), grow: [0.3, 1], done: note(ms, true, true, look, colour)
    });
  }
}

function tick() {
  if (document.hidden) return;
  if (TEST && (window as unknown as { __pjenaOff?: boolean }).__pjenaOff) return; // mjerenje: bez mjehurića
  const now = performance.now();
  const rm = reduced();
  recs.forEach((r) => {
    if (!r.vis || r.paused || now < r.next) return;
    r.next = now + nextIn();
    if (rm || r.alive >= (r.w * r.h > 4000 ? 4 : 3)) return;
    rise(r, forced);
    forced = false;
  });
  if (forced && !rm) {
    // ručno: odmah u prvoj vidljivoj ispuni
    for (const r of recs) {
      if (r.vis && !r.paused) {
        rise(r, true);
        forced = false;
        break;
      }
    }
  }
}

function add(r: Rec): () => void {
  recs.add(r);
  if (!timer) timer = setInterval(tick, 250);
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => es.forEach((e) => (r.vis = e.isIntersecting))) : null;
  if (io) io.observe(r.el);
  else r.vis = true;
  return () => {
    io?.disconnect();
    recs.delete(r);
    if (!recs.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

if (TEST && WEB && typeof window !== 'undefined') {
  (window as unknown as { __pjena: unknown }).__pjena = {
    get count() { return stat.count; },
    get escapes() { return stat.escapes; },
    get alive() { return recs.size; },
    get log() { return stat.log; },
    get fills() { return [...recs].map((r) => ({ el: r.el, vis: r.vis, paused: r.paused, alive: r.alive, w: r.w, h: r.h })); },
    force() { forced = true; }
  };
}

const FADE = 300;
/**
 * Mjehurići u odabranoj ispuni w × h, od točke (`at`, `at`) roditelja; stavi se iza natpisa, jer su ispred svega. `k`: koliko je
 * element odabran (0–1) – mjehurići se gase zajedno s njim.
 */
export function Foam({ w, h, colour, k = 1, at = 0 }: { w: number; h: number; colour: string; k?: number; at?: number }) {
  const on = useApp((s) => s.sparkling) && WEB && w > 0 && h >= 10;
  const paused = useContext(LiquidPause);
  const ref = useRef<unknown>(null);
  const rec = useRef<Rec | null>(null);
  // (kad se Pjenušavo ugasi, mjehurići koji su još tu polako nestanu)
  const [kept, setKept] = useState(on);
  useEffect(() => {
    const id = setTimeout(() => setKept(on), on ? 0 : FADE);
    return () => clearTimeout(id);
  }, [on]);
  useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (!on || !el?.style) return;
    const r: Rec = { el, w: 0, h: 0, colour: '', vis: false, paused: false, next: performance.now() + 300 + R() * 1500, alive: 0 };
    rec.current = r;
    return add(r);
  }, [on]);
  // (nova boja ili veličina ne dira mjehuriće koji se već dižu)
  useEffect(() => {
    if (rec.current) Object.assign(rec.current, { w, h, colour, paused });
  }, [on, w, h, colour, paused]);
  if (!on && !kept) return null;
  return <View ref={ref as never} pointerEvents="none" aria-hidden style={[{ position: 'absolute', zIndex: 2, left: at, top: at, width: w, height: h, opacity: on ? k : 0 }, on ? null : ({ transition: `opacity ${FADE}ms` } as object)]} />;
}
