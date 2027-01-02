// Boca i čaša uz naziv podkategorije u analizi (crtež: bg/bocica.ts). Dodir na naziv ide u krug kao i dosad: boca toči i opis se
// otvori, uspravi se, čaša se prevrne, uspravi se. Kad kreće točiti, prvo izleti čep, svaki put na drugi od deset načina; čep
// izleti i dok stranica putuje pored boce prema vrhu (`bottlesIn`).
// Crta se samo dok se nešto miče i dok je ikona na zaslonu. Platno je u mirovanju malo, a naraste dok čep leti.
import React, { useContext, useLayoutEffect, useRef } from 'react';
import { View, type ViewInstance } from 'react-native';
import { type Bottle, drawBottle, POP, soft, type Way } from './bg/bocica';
import { onFrames } from './frameClock';
import { LiquidScope } from './liquid';
import { still } from './PenCross';
import type { PourStage } from './Spill';

const W = 30;
const H = 31;
/** Piksela po jedinici crteža. */
const K = H / 34;
/** Koliko platno viri preko ikone (px: lijevo, desno, gore, dolje) u mirovanju i dok čep leti. */
const REST = [13, 4, 3, 3];
const WIDE = [62, 34, 62, 8];
const WAYS = Object.keys(POP) as Way[];
const STRESS = process.env.EXPO_PUBLIC_STRESS === '1';
let last: Way | null = null;
/** Način za ovaj put: nasumičan, ali ne isti kao prošli. */
function draw(): Way {
  // (testna gradnja: provjere zadaju način)
  const only = STRESS ? (window as unknown as { __bocica?: Way }).__bocica : null;
  const from = WAYS.filter((w) => w !== last);
  last = only || from[Math.floor(Math.random() * from.length)];
  return last;
}

const shelf = new Map<HTMLElement, (way: Way) => void>();
/** Boce na stranici kategorije, za put pored njih: `pop` bocu natjera da pukne, a čep izleti `lead` sekundi poslije. */
export const bottlesIn = (page: HTMLElement) =>
  [...shelf]
    .filter(([el]) => page.contains(el))
    .map(([el, pop]) => {
      const way = draw();
      return { el, lead: POP[way], pop: () => pop(way) };
    });

const toward = (v: number, to: number, dt: number, s: number) => (v < to ? Math.min(to, v + dt / s) : Math.max(to, v - dt / s));
type Look = { stage: PourStage; ink: string; wine: string };

function bottle(dom: HTMLElement, scope: { readonly current: boolean }, first: Look) {
  const cv = document.createElement('canvas');
  Object.assign(cv.style, { position: 'absolute', pointerEvents: 'none' });
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  dom.appendChild(cv);
  let look = first;
  let way = WAYS[0];
  const s: Bottle = { t: -1, pour: 0, full: 0, tip: 0, cork: 1, passing: false, now: 0, ink: '', wine: '' };
  /** Stanje u kojem bi ikona bila da je sve već odigrano. */
  const settle = () => Object.assign(s, { t: look.stage === 1 ? 9 : -1, pour: look.stage === 1 ? 1 : 0, full: look.stage === 1 || look.stage === 2 ? 1 : 0, tip: look.stage === 3 ? 1 : 0, cork: look.stage === 1 ? 0 : 1, passing: false });
  const paint = () => {
    const [l, r, up, down] = s.t >= 0 ? WIDE : REST;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = W + l + r;
    const h = H + up + down;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      Object.assign(cv.style, { left: `${-l}px`, top: `${-up}px`, width: `${w}px`, height: `${h}px` });
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.translate(l + (W - 30 * K) / 2 + 3 * K, up + 10.5 * K);
    g.scale(K, K);
    drawBottle(g, way, { ...s, pour: soft(s.pour), tip: soft(s.tip), ink: look.ink, wine: look.wine });
  };

  let stop: (() => void) | null = null;
  let seen = false;
  let before = 0;
  const sleep = () => {
    stop?.();
    stop = null;
    before = 0;
  };
  const step = (now: number, slow: boolean) => {
    // (skrivena kartica ili ikona izvan zaslona: sve stoji)
    if (scope.current || !seen) {
      before = 0;
      return;
    }
    const tp = POP[way];
    // dok vino samo teče, dosta je i rjeđih sličica
    if (s.pour >= 1 && s.full >= 1 && s.t > tp + 3 && !slow) return;
    const dt = before ? Math.min(0.08, Math.max(0, (now - before) / 1000)) : 0;
    before = now;
    s.now += dt;
    if (s.t >= 0) {
      const was = s.t;
      s.t += dt;
      if (was < tp && s.t >= tp) s.cork = 0;
    }
    const open = look.stage === 1 && s.t > tp + (way === 'vodoskok' ? 0.05 : 0.3);
    const full = (open && s.pour > 0.3) || look.stage === 2 ? 1 : 0;
    const tip = look.stage === 3 ? 1 : 0;
    s.pour = toward(s.pour, open ? 1 : 0, dt, 0.6);
    s.full = toward(s.full, full, dt, 1.3);
    s.tip = toward(s.tip, tip, dt, 0.7);
    // čep se vrati u grlo kad se opis zatvori, a kad je boca pukla u prolazu, malo poslije
    if (s.passing ? s.t > 2.4 : look.stage !== 1 && s.t > tp + 0.5 && s.pour < 0.25) s.cork = toward(s.cork, 1, dt, 0.42);
    if (s.cork >= 1 && s.t > tp) Object.assign(s, { t: -1, passing: false });
    paint();
    if (s.t < 0 && s.pour === 0 && s.full === full && s.tip === tip) sleep();
  };
  const wake = () => {
    stop ??= onFrames(16, step);
  };
  const io = new IntersectionObserver((list) => {
    seen = list[list.length - 1].isIntersecting;
    // (pukla je u prolazu i više se ne vidi: idući put je opet začepljena)
    if (seen || !s.passing) return;
    settle();
    paint();
    sleep();
  });
  io.observe(dom);
  const pop = (passing: boolean, next = draw()) => {
    way = next;
    if (STRESS) dom.dataset.nacin = way;
    Object.assign(s, { t: 0, cork: 1, passing });
    wake();
  };
  shelf.set(dom, (next) => {
    if (s.t < 0 && look.stage !== 1 && !still()) pop(true, next);
  });
  settle();
  paint();
  return {
    set(to: Look) {
      const was = look.stage;
      look = to;
      if (was === to.stage) return paint();
      if (still()) {
        settle();
        return paint();
      }
      // (boca kojoj je čep upravo izletio već je otvorena, pa samo toči)
      if (to.stage === 1 && s.cork < 1) Object.assign(s, { t: Math.max(s.t, POP[way] + 0.3), cork: 0, passing: false });
      else if (to.stage === 1) pop(false);
      wake();
    },
    stop() {
      sleep();
      io.disconnect();
      shelf.delete(dom);
      cv.remove();
      // (Safari platna inače dugo drži u memoriji)
      cv.width = cv.height = 0;
    },
  };
}

export function Bocica({ stage, ink, wine }: Look) {
  const scope = useContext(LiquidScope);
  const box = useRef<ViewInstance>(null);
  const look = useRef<Look>({ stage, ink, wine });
  const icon = useRef<ReturnType<typeof bottle> | null>(null);
  useLayoutEffect(() => {
    look.current = { stage, ink, wine };
    icon.current?.set(look.current);
  }, [stage, ink, wine]);
  useLayoutEffect(() => {
    const dom = box.current as unknown as HTMLElement | null;
    if (!dom) return;
    const it = (icon.current = bottle(dom, scope, look.current));
    return () => {
      icon.current = null;
      it.stop();
    };
  }, [scope]);
  return <View ref={box} {...({ dataSet: { bocica: '' } } as object)} style={{ width: W, height: H }} />;
}
