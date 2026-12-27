// „Pjenušavo” (postavka `sparkling`, uz bilo koju boju teme): u odabranim ispunama (Chip, polje, značke, razine)
// povremeno se diže sitan mjehurić (21. 12.: 50 % više i 70 % češće), a svaki ima 20 % šanse da izleti iz ispune malo
// iznad okvira (~0,5–0,8 cm) i pukne.
// Samo web: jedan zajednički tajmer (250 ms, bez rAF-a i bez React osvježavanja) rađa mjehuriće u ispunama koje
// su na zaslonu (IntersectionObserver) i nisu pod LiquidPause; sam pomak rade CSS/WAAPI animacije
// (transform, opacity). Izletnik se crta u fiksnom sloju iznad aplikacije (ništa ga ne reže). Nativno: ništa.
import React, { useContext, useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { mix } from '../theme';
import { useApp } from '../store';
import { LiquidPause } from './liquid';

type Rec = { el: HTMLElement; w: number; h: number; rim: string; vis: boolean; paused: boolean; next: number; alive: number };

const recs = new Set<Rec>();
let timer: ReturnType<typeof setInterval> | null = null;
let layer: HTMLElement | null = null;
let sinceEscape = 0;
let forced = false;
const stat = { count: 0, escapes: 0 };
const ESCAPE_GAP = 0; // (izletnici bez razmaka)
const ESCAPE_P = 0.2; // svaki mjehurić: 20 % šanse da izleti (vlasnik, 27. 12.: dvostruko više nego prije)
const FLY_MIN = 18; // koliko iznad okvira odleti (CSS px): ~0,5–0,8 cm
const FLY_ADD = 12;

const R = Math.random;
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// (70 % češće nego prije: bilo je 1,5–3 s)
const nextIn = () => (1500 + R() * 1500) / 1.7;

function mk(css: string, parent: HTMLElement): HTMLElement {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;pointer-events:none;' + css;
  parent.appendChild(d);
  return d;
}

function bubbleEl(parent: HTMLElement, d: number, rim: string, css = ''): HTMLElement {
  const b = mk(`left:${-d / 2}px;top:${-d / 2}px;width:${d}px;height:${d}px;box-sizing:border-box;border-radius:50%;border:${d > 5 ? 1.2 : 0.8}px solid ${rim};background:rgba(255,255,255,0.22);box-shadow:0 0 0 0.6px rgba(70,50,10,0.4);${css}`, parent);
  if (d >= 3.2) mk(`left:${d * 0.2}px;top:${d * 0.16}px;width:${d * 0.26}px;height:${d * 0.26}px;border-radius:50%;background:rgba(255,255,255,0.8)`, b);
  return b;
}

function overlay(): HTMLElement {
  if (!layer || !layer.isConnected) {
    layer = document.createElement('div');
    layer.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483000;pointer-events:none';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}

/** Izlet izvan ispune: naraste, odleprša ~1 cm, zastane i pukne (isti crtkani rub i zrake kao BubbleLayer). */
function escape(x: number, y: number, rim: string, D: number) {
  stat.escapes++;
  const g = mk(`left:${x}px;top:${y}px;width:0;height:0`, overlay());
  const FLY = FLY_MIN + R() * FLY_ADD;
  const b = bubbleEl(g, D, rim);
  const A = 4 + R() * 3;
  const ph = R() * 6.28;
  const dir = R() < 0.5 ? -1 : 1;
  const T1 = 1300 + R() * 500;
  const kf: Keyframe[] = [];
  const N = 28;
  for (let i = 0; i <= N; i++) {
    const p = i / N;
    const up = 1 - Math.pow(1 - Math.min(1, p / 0.82), 3); // usporava
    const sway = Math.sin(ph + p * 2 * Math.PI * 2.2) * A * (0.35 + 0.65 * Math.min(1, p * 2)) * dir;
    const bob = p > 0.82 ? Math.sin((p - 0.82) * 40) * 1.2 : 0;
    kf.push({ offset: p, transform: `translate(${sway.toFixed(2)}px,${(-FLY * up + bob).toFixed(2)}px)` });
  }
  g.animate(kf, { duration: T1, fill: 'forwards' });
  b.animate([{ transform: 'scale(0.5)' }, { transform: 'scale(1)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: T1, fill: 'forwards' });
  // pucanje: opna se raspe (rub i zrake), kratke kapljice
  b.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.4)' }], { duration: 110, delay: T1, fill: 'forwards' });
  // (prasak razmjeran mjehuriću – izletnici su sad česti i obične veličine)
  const pop = mk(`left:-16px;top:-16px;width:32px;height:32px;opacity:0;transform-origin:16px 16px;scale:${(0.45 + D / 16).toFixed(2)}`, g);
  let s = `<svg width="32" height="32" viewBox="-16 -16 32 32" xmlns="http://www.w3.org/2000/svg"><circle r="5.5" fill="none" stroke="${rim}" stroke-width="1.2" stroke-dasharray="3 4" stroke-linecap="round"/>`;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.283 + ph;
    s += `<line x1="${(Math.cos(a) * 8).toFixed(1)}" y1="${(Math.sin(a) * 8).toFixed(1)}" x2="${(Math.cos(a) * 11.5).toFixed(1)}" y2="${(Math.sin(a) * 11.5).toFixed(1)}" stroke="${rim}" stroke-width="1.1" stroke-linecap="round"/>`;
  }
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * 6.283 + ph + 0.5;
    s += `<circle cx="${(Math.cos(a) * 13.5).toFixed(1)}" cy="${(Math.sin(a) * 13.5).toFixed(1)}" r="1" fill="${rim}"/>`;
  }
  pop.innerHTML = s + '</svg>';
  const pa = pop.animate([{ opacity: 1, transform: 'scale(0.7)' }, { opacity: 0.9, transform: 'scale(1.1)', offset: 0.4 }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 380, delay: T1 - 30, fill: 'forwards' });
  pa.onfinish = () => g.remove();
}

function spawn(r: Rec, force: boolean) {
  const { w, h } = r;
  const esc = force || (sinceEscape >= ESCAPE_GAP && R() < ESCAPE_P);
  if (force) forced = false;
  sinceEscape++;
  stat.count++;
  r.alive++;
  const rad = 0.8 + R() * (esc ? 1.6 : 1.4);
  const d = rad * 2;
  // vodoravno unutar zaobljenih krajeva pilule
  const pad = Math.min(h / 2 + 2, w / 2 - 2); // bez rezanja: ostaje u ravnom dijelu pilule
  const x0 = pad + R() * Math.max(0, w - 2 * pad);
  const yb = h - rad - 2;
  const yt = esc ? rad + 2 : rad + 1;
  const b = bubbleEl(r.el, d, r.rim);
  if (esc) {
    sinceEscape = 0;
    b.style.zIndex = '1';
  }
  const dur = (esc ? 1500 : 1700 + R() * 1700) * (R() < 0.25 ? 0.6 : 1);
  const A = 1.2 + R() * 2.4;
  const f = 1 + R() * 1.6;
  const ph = R() * 6.28;
  const bias = (R() - 0.5) * 1.2; // ponekad ubrza, ponekad uspori
  const kf: Keyframe[] = [];
  const N = 10;
  for (let i = 0; i <= N; i++) {
    const p = i / N;
    const q = p + (bias * Math.sin(p * 2 * Math.PI)) / (2 * Math.PI);
    const x = Math.min(w - rad, Math.max(rad, x0 + Math.sin(ph + p * f * 2 * Math.PI) * A));
    kf.push({ offset: p, transform: `translate(${x.toFixed(2)}px,${(yb + (yt - yb) * q).toFixed(2)}px)`, opacity: esc ? 1 : p < 0.08 ? p / 0.08 : p > 0.8 ? (1 - p) / 0.2 : 1 });
  }
  const a = b.animate(kf, { duration: dur, fill: 'forwards' });
  a.onfinish = () => {
    r.alive--;
    if (esc && r.el.isConnected) {
      const bb = r.el.getBoundingClientRect();
      escape(bb.left + x0, bb.top + yt, r.rim, Math.max(4, d * 1.6));
    }
    b.remove();
  };
  a.oncancel = () => {
    r.alive = Math.max(0, r.alive - 1);
    b.remove();
  };
}

function tick() {
  if (document.hidden) return;
  if (process.env.EXPO_PUBLIC_STRESS === '1' && (window as unknown as { __pjenaOff?: boolean }).__pjenaOff) return; // mjerenje: bez mjehurića
  const now = performance.now();
  const rm = reduced();
  recs.forEach((r) => {
    if (!r.vis || r.paused || now < r.next) return;
    r.next = now + nextIn();
    // (50 % više nego prije: bilo je najviše 2, u većoj ispuni 3)
    if (rm || r.alive >= (r.w * r.h > 4000 ? 5 : 3)) return;
    spawn(r, forced);
  });
  if (forced && !rm) {
    // ručno: odmah u prvoj vidljivoj ispuni
    for (const r of recs) {
      if (r.vis && !r.paused) {
        spawn(r, true);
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
    r.el.replaceChildren();
    if (!recs.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

if (process.env.EXPO_PUBLIC_STRESS === '1' && Platform.OS === 'web' && typeof window !== 'undefined') {
  (window as unknown as { __pjena: unknown }).__pjena = {
    get count() { return stat.count; },
    get escapes() { return stat.escapes; },
    get alive() { return recs.size; },
    force() { forced = true; }
  };
}

/** Mjehurići u odabranoj ispuni w × h (crta se na istom mjestu kao tekuća ispuna, iza natpisa). */
export function Foam({ w, h, colour }: { w: number; h: number; colour: string }) {
  const on = useApp((s) => s.sparkling) && Platform.OS === 'web' && w > 0 && h >= 10;
  const paused = useContext(LiquidPause);
  const ref = useRef<unknown>(null);
  useEffect(() => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!on || !el || !el.style) return;
    return add({ el, w, h, rim: mix(colour, '#FFFFFF', 0.55), vis: false, paused, next: performance.now() + 500 + R() * 1200, alive: 0 });
  }, [on, w, h, colour, paused]);
  if (!on) return null;
  return <View ref={ref as never} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }} />;
}
