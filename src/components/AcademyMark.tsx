// Simbol Vinske akademije „Čaša s kapom” (vlasnik, 2. 1. 2027.): veliki u Podrumu umjesto natpisa „Vinska akademija”, s brojem
// sekundi provedenih u učenju, i mali, bez broja, uz opis podkategorije umjesto „Više”. Crtež i vino su u bg/simbol.ts.
// Pri svakom povratku u Podrum broj se pred očima odbroji do novog zbroja, a čaša se za novu znamenku proširi.
// Samo web. Crta se samo dok se vino ljulja ili broj mijenja i dok je simbol na zaslonu; inače ne troši ništa.
import { useIsFocused } from 'expo-router';
import React, { useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { Platform, Pressable, View, type ViewInstance } from 'react-native';
import { mark } from '../data/savjeti';
import { openPage } from '../logic/nav';
import { useApp } from '../store';
import { useK } from '../textScale';
import { C } from '../theme';
import { drawMark, drawMini, levelMark, MARK_H, MarkColours, markWidth, markWine, MarkWine, MINI, miniWine, swayMark } from './bg/simbol';
import { FAST, onFrames } from './frameClock';
import { LiquidScope } from './liquid';
import { still } from './PenCross';
import { useFontsTick, useGold } from './ui';
import { usePress } from './usePress';

const WEB = Platform.OS === 'web';
const WINE = '#7E2036';
/** Piksela po jedinici crteža (veliki simbol je visok 108 px). */
const PX = 1.08;
/** Koliko crtež viri preko mjesta simbola (px). */
const EDGE = 5;
/** Podrum stigne sa starim brojem; kad se smiri, još se toliko (ms) vidi, pa krene prema novom zbroju. */
const REST = 320;
/** Koliko (s) broj putuje do novog zbroja i koliko se čaša širi za svaku novu znamenku. */
const COUNT = 1.4;
const WIDEN = 0.42;
/** Broj i širina idu punim ritmom zaslona (ms po sličici), a vino u ritmu ostalih čaša. */
const FULL = 16;

// (testna gradnja: scripts/provjere/simbol.js čita kut vina i broj crtanja)
const tell = (name: 'big' | 'mini', probe: () => object) => {
  if (process.env.EXPO_PUBLIC_STRESS !== '1') return;
  const w = window as unknown as { __simbol?: Record<string, () => object> };
  w.__simbol = { ...w.__simbol, [name]: probe };
};
const digitsOf = (v: number) => String(Math.round(v)).length;
const soft = (x: number) => x * x * (3 - 2 * x);
const sinceLast = (now: number, last: number) => (last ? Math.min(0.1, Math.max(0, (now - last) / 1000)) : 0.033);

function useColours(): MarkColours {
  const gold = useGold();
  return useMemo(() => ({ gold, wine: WINE, ground: C.bg, ink: C.text }), [gold]);
}

/** Platno u elementu, oštro na svakom zaslonu; `size` ga namjesti, a `g` je pripremljen na njegov lijevi gornji kut. */
function canvasIn(dom: HTMLElement) {
  const cv = document.createElement('canvas');
  Object.assign(cv.style, { position: 'absolute', pointerEvents: 'none' });
  const g = cv.getContext('2d') as CanvasRenderingContext2D;
  dom.appendChild(cv);
  return {
    g,
    size(w: number, h: number, left: number, top: number) {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const W = Math.round(w * dpr);
      const H = Math.round(h * dpr);
      if (cv.width !== W || cv.height !== H) {
        cv.width = W;
        cv.height = H;
      }
      Object.assign(cv.style, { width: `${w}px`, height: `${h}px`, left: `${left}px`, top: `${top}px` });
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
    },
    remove: () => cv.remove()
  };
}

/** Je li element na zaslonu i u vidljivom dijelu aplikacije. */
function watch(dom: HTMLElement, scope: { readonly current: boolean }) {
  let on = false;
  const io = new IntersectionObserver((list) => {
    on = list[list.length - 1].isIntersecting;
  });
  io.observe(dom);
  return { seen: () => on && !scope.current, stop: () => io.disconnect() };
}

type Look = { seconds: number; colours: MarkColours; k: number; here: boolean };

function bigMark(dom: HTMLElement, scope: { readonly current: boolean }, first: Look) {
  const cv = canvasIn(dom);
  const eye = watch(dom, scope);
  let look = first;
  // od kada se na Podrumu smije brojiti (dok se ne vidi ili tek dolazi: nikad)
  let ready = first.here ? 0 : Infinity;
  // shown = broj koji se vidi, n = za koliko je znamenki čaša široka
  let shown = first.seconds;
  let n = digitsOf(shown);
  let from = shown;
  let way = 1;
  let wine: MarkWine = markWine(n);
  let last = 0;
  let lastCount = 0;
  let paints = 0;
  levelMark(wine);
  const paint = () => {
    const { k, colours } = look;
    const w = Math.ceil(markWidth(Math.max(n, digitsOf(look.seconds))) * k) + 2 * EDGE;
    cv.size(w, MARK_H * k + 2 * EDGE, (Math.ceil(markWidth(digitsOf(look.seconds)) * k) - w) / 2, -EDGE);
    cv.g.translate(w / 2, EDGE);
    cv.g.scale(k, k);
    // (dok se čaša skuplja, znamenka koje više nema još je jedinica: 100 → 99)
    const wide = Math.floor(n) + soft(n - Math.floor(n));
    drawMark(cv.g, colours, wide, String(Math.round(shown)).padStart(Math.ceil(wide - 0.001), '1'), wine);
    paints++;
  };
  const counting = () => way < 1 || n !== digitsOf(shown);
  /** Broj ide prema novom zbroju, a širina za njim. */
  const count = (dt: number) => {
    if (way < 1) {
      way = Math.min(1, way + dt / COUNT);
      const q = soft(way);
      shown = way >= 1 ? look.seconds : Math.exp(Math.log(from + 1) * (1 - q) + Math.log(look.seconds + 1) * q) - 1;
    }
    const goal = digitsOf(shown);
    if (n === goal) return;
    n = n < goal ? Math.min(goal, n + dt / WIDEN) : Math.max(goal, n - dt / WIDEN);
    wine = markWine(Math.floor(n) + soft(n - Math.floor(n)), wine);
  };
  const stops = [
    onFrames(FULL, (now) => {
      if (!counting() && now >= ready && shown !== look.seconds && eye.seen()) {
        from = shown;
        way = 0;
      }
      if (!counting() || !eye.seen()) {
        lastCount = 0;
        return;
      }
      count(sinceLast(now, lastCount));
      lastCount = now;
      paint();
    }),
    onFrames(FAST, (now) => {
      if (!eye.seen()) {
        last = 0;
        return;
      }
      const dt = sinceLast(now, last);
      last = now;
      if (swayMark(wine, dt) && !counting()) paint();
    })
  ];
  paint();
  tell('big', () => ({ angle: wine.w.ea, shown, n, paints, seen: eye.seen() }));
  return {
    set(next: Look) {
      if (next.here && !look.here) ready = performance.now() + REST;
      if (!next.here) {
        // (odlazak usred brojanja: broj stane gdje jest, a pri povratku nastavi do tada najnovijeg zbroja)
        ready = Infinity;
        way = 1;
      }
      look = next;
      if (still() && shown !== next.seconds) {
        // (uz smanjeno kretanje novi se zbroj samo upiše)
        shown = next.seconds;
        way = 1;
        if (n !== digitsOf(shown)) wine = markWine((n = digitsOf(shown)), wine);
      }
      paint();
    },
    remove() {
      stops.forEach((stop) => stop());
      eye.stop();
      cv.remove();
    }
  };
}

/** Simbol akademije u Podrumu: dodir otvara akademiju, a broj kaže koliko je sekundi u njoj provedeno. */
export function AcademyMark({ title }: { title: string }) {
  const colours = useColours();
  const k = PX * useK();
  const fonts = useFontsTick();
  const scope = useContext(LiquidScope);
  const here = useIsFocused();
  const seconds = useApp((s) => Math.floor(s.studySeconds || 0));
  const { down, ...press } = usePress();
  const box = useRef<ViewInstance>(null);
  const live = useRef<ReturnType<typeof bigMark> | null>(null);
  const look = useMemo(() => ({ seconds, colours, k, here }), [seconds, colours, k, here]);
  useLayoutEffect(() => {
    const dom = box.current as unknown as HTMLElement | null;
    if (!WEB || !dom) return;
    if (live.current) live.current.set(look);
    else live.current = bigMark(dom, scope, look);
  }, [scope, look, fonts]);
  useLayoutEffect(
    () => () => {
      live.current?.remove();
      live.current = null;
    },
    []
  );
  return (
    <Pressable
      {...press}
      onPress={() => openPage('/skola')}
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${seconds} s`}
      {...mark('akademija', { dataSet: { simbol: 'veliki' } })}
      style={{ width: Math.ceil(markWidth(digitsOf(seconds)) * k), height: MARK_H * k, transform: [{ scale: down ? 0.965 : 1 }], ...PRESS }}
    >
      <View ref={box} pointerEvents="none" style={{ flex: 1 }} />
    </Pressable>
  );
}
const PRESS = (WEB ? { transitionProperty: 'transform', transitionDuration: '0.14s', transitionTimingFunction: 'ease' } : {}) as object;

// ——— mali simbol: svi dijele jedno vino i jedan sat ———
type Mini = { paint: () => void; seen: () => boolean; at: number };
const minis = new Set<Mini>();
let shared: MarkWine | null = null;
let turn = 0;
let lastMini = 0;
let miniPaints = 0;
let stopMinis: (() => void) | null = null;
function tickMinis(now: number) {
  let any = false;
  minis.forEach((m) => {
    any = m.seen() || any;
  });
  if (!any || !shared) {
    lastMini = 0;
    return;
  }
  const dt = sinceLast(now, lastMini);
  lastMini = now;
  if (swayMark(shared, dt)) turn++;
  minis.forEach((m) => {
    if (m.at === turn || !m.seen()) return;
    m.at = turn;
    m.paint();
    miniPaints++;
  });
}
function miniMark(dom: HTMLElement, scope: { readonly current: boolean }, colours: MarkColours, size: number) {
  const wine = (shared = shared ?? miniWine());
  if (!minis.size) levelMark(wine);
  const cv = canvasIn(dom);
  const eye = watch(dom, scope);
  const S = size + 4;
  const paint = () => {
    cv.size(S, S, -2, -2);
    cv.g.translate(S / 2, S / 2);
    cv.g.scale(size / MINI, size / MINI);
    drawMini(cv.g, colours, wine);
  };
  paint();
  const me: Mini = { paint, seen: eye.seen, at: turn };
  minis.add(me);
  tell('mini', () => ({ angle: wine.w.ea, paints: miniPaints, count: minis.size, seen: [...minis].filter((m) => m.seen()).length }));
  stopMinis = stopMinis ?? onFrames(FAST, tickMinis);
  return () => {
    minis.delete(me);
    if (!minis.size) {
      stopMinis?.();
      stopMinis = null;
    }
    eye.stop();
    cv.remove();
  };
}

/** Isti simbol, malen i bez broja: uz opis podkategorije vodi na njezin odlomak u akademiji. */
export function AcademyMini() {
  const colours = useColours();
  const scope = useContext(LiquidScope);
  const size = Math.round(34 * Math.min(1.2, useK()));
  const box = useRef<ViewInstance>(null);
  useLayoutEffect(() => {
    const dom = box.current as unknown as HTMLElement | null;
    if (WEB && dom) return miniMark(dom, scope, colours, size);
  }, [scope, colours, size]);
  return <View ref={box} {...({ dataSet: { simbol: 'mali' } } as object)} style={{ width: size, height: size }} />;
}
