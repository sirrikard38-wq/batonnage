// Savjeti (vlasnik, 24. 12.): pri prvom dolasku na zaslon jedna kratka rečenica, a nakon nasumično 20–40 s bez dodira
// zasvijetli neki dio zaslona i kaže što se s njim može. Ništa ne prekidaju: dodir prolazi kroz savjet do aplikacije, a
// savjet se od njega ugasi. Gase se u postavkama („Savjeti”). Samo web.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, useWindowDimensions, View, ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '../data/form';
import { Place, Tip, TIPS } from '../data/savjeti';
import { useT } from '../i18n';
import { Box, boxOf, busyScreen, usePlace } from '../logic/gdje';
import { quietFor } from '../logic/idle';
import { tiltWorks } from '../logic/tilt';
import { useTour } from '../logic/vodic';
import { useApp, useHydrated } from '../store';
import { scanBusy, useScan } from '../store/scan';
import { MAX_W } from '../theme';
import { bgState } from './bgState';
import { besideOf, Bubble, clampBox, ensureLightCss, frameOf, Glow, GlowHandle, HIDE_MS, MAX_BUBBLE, PAD, seenIn, Sentence, softly, TiltPhone, useLightColour } from './Svjetlo';

/** Bez dodira nasumično 20–40 s, svaki put drukčije. */
const IDLE = [20000, 40000];
/** Prvi savjet dođe kad se zaslon smiri. */
const SETTLE = 1200;
/** Koliko savjet stoji: dovoljno da se rečenica mirno pročita. */
const readMs = (text: string) => 4500 + 60 * text.length;

type Test = { idle?: [number, number]; settle?: number; read?: number; only?: string };
/** (samo provjere: kraće čekanje ili točno jedan savjet, odmah) */
const test = (): Test => (process.env.EXPO_PUBLIC_STRESS === '1' && (window as unknown as { __savjeti?: Test }).__savjeti) || {};
const idleWait = () => {
  const [a, b] = test().idle || IDLE;
  return a + Math.random() * (b - a);
};
const touchScreen = () => typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

// što je od otvaranja aplikacije već pokazano: isti savjet se ne ponavlja dok na tom zaslonu ima drugih
const used = new Map<Place, Set<string>>();
/** Zasloni na kojima se čita ili rješava: tamo se savjeti ne vrte ispočetka. */
const ONCE: Place[] = ['vino', 'skola', 'kviz'];

/** Savjeti koji bi sad imali smisla na ovom zaslonu, nasumičnim redom; `first` = samo onaj za prvi dolazak. */
function choose(place: Place, first: boolean): Tip[] {
  const here = TIPS.filter((x) => x.place === place && (!first || x.first) && (x.how !== 'nagni' || tiltWorks()) && ((x.how !== 'povuci' && !x.touch) || touchScreen()));
  const only = test().only;
  if (only) return here.filter((x) => x.id === only);
  const done = used.get(place) || new Set<string>();
  let left = here.filter((x) => !done.has(x.id));
  if (!left.length && !first && !ONCE.includes(place)) {
    used.delete(place);
    left = here;
  }
  return left.map((x) => ({ x, k: Math.random() })).sort((a, b) => a.k - b.k).map((q) => q.x);
}
const markUsed = (x: Tip) => {
  const set = used.get(x.place) || new Set<string>();
  set.add(x.id);
  used.set(x.place, set);
};

type Now = { tip: Tip; n: number; el: HTMLElement | null };

function Hints() {
  ensureLightCss();
  const { lang } = useT();
  const insets = useSafeAreaInsets();
  const max = Math.min(MAX_BUBBLE, Math.min(useWindowDimensions().width, MAX_W) - 24);
  const place = usePlace();
  const colour = useLightColour();
  const [now, setNow] = useState<Now | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [on, setOn] = useState(false);
  const layer = useRef<ViewInstance>(null);
  const glow = useRef<GlowHandle>(null);
  // (od kada se čeka: dolazak na zaslon, kraj prošlog savjeta ili povratak u aplikaciju)
  const since = useRef(0);
  const wait = useRef(0);
  const count = useRef(0);
  const live = useRef<Now | null>(null);
  const frame = useCallback(() => frameOf(layer.current as unknown as HTMLElement, insets), [insets]);

  const again = useCallback((ms = idleWait()) => {
    since.current = performance.now();
    wait.current = ms;
  }, []);
  const hide = useCallback(() => {
    const mine = live.current;
    if (!mine) return;
    live.current = null;
    setOn(false);
    again();
    setTimeout(() => setNow((q) => (q === mine ? null : q)), HIDE_MS + 40);
  }, [again]);

  // novi zaslon: savjet s prošlog se gasi, a čekanje kreće ispočetka
  useEffect(() => {
    again();
    return hide;
  }, [place, again, hide]);

  // ima li se što pokazati (kratka provjera nekoliko puta u sekundi; skupi dio tek kad je čekanje isteklo)
  useEffect(() => {
    const tick = () => {
      if (live.current || !place) return;
      if (document.visibilityState !== 'visible') return again();
      const st = useApp.getState();
      if (!st.hints || useTour.getState().tour) return again();
      const quiet = Math.min(quietFor(), performance.now() - since.current);
      const first = !st.hintsSeen.includes(place) && TIPS.some((x) => x.place === place && x.first);
      if (quiet < (test().only ? 0 : first ? test().settle ?? SETTLE : wait.current)) return;
      if (bgState.moving || useScan.getState().on || scanBusy() || busyScreen()) return again(first ? wait.current : 4000);
      const f = frame();
      for (const tip of choose(place, first)) {
        const el = tip.at === 'pozadina' ? null : seenIn(tip.at, f);
        if (!el && tip.at !== 'pozadina') continue;
        live.current = { tip, n: ++count.current, el };
        setPos(null);
        setNow(live.current);
        return;
      }
      // (ništa od toga se sada ne vidi – npr. stranica je odlistana; pokuša se malo kasnije)
      again(first ? wait.current : 4000);
    };
    const iv = setInterval(tick, 300);
    return () => clearInterval(iv);
  }, [place, again, frame]);

  /** Rečenica je izmjerena: nađi joj mjesto i pojavi se (ako mjesta nema, taj savjet se preskače). */
  const onSize = (w: number, h: number) => {
    const mine = live.current;
    if (!mine || on || mine !== now) return;
    const f = frame();
    const b = mine.el ? clampBox(boxOf(mine.el), f, mine.tip.at) : null;
    const p = besideOf(b, w, h, f);
    markUsed(mine.tip);
    if (!p) {
      live.current = null;
      setNow(null);
      if (mine.tip.first) useApp.getState().seeHint(mine.tip.place);
      return again(1500);
    }
    glow.current?.place(b);
    setPos(p);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (live.current !== mine) return;
      setOn(true);
      if (mine.tip.first) useApp.getState().seeHint(mine.tip.place);
    }));
  };

  // dok stoji: prati dio koji pluta, ugasi se na dodir, listanje ili kad istekne
  useEffect(() => {
    if (!on || !now) return;
    const end = setTimeout(hide, test().read ?? readMs(tr(now.tip.text, lang)));
    const names = ['touchstart', 'mousedown', 'wheel', 'keydown', 'scroll'] as const;
    names.forEach((x) => window.addEventListener(x, hide, { capture: true, passive: true }));
    let raf = 0;
    if (now.el) {
      const el = now.el;
      const f = frame();
      const start = boxOf(el);
      let last: Box = start;
      const step = () => {
        const b = boxOf(el);
        if (!el.isConnected || Math.abs(b.x - start.x) + Math.abs(b.y - start.y) > 40 || !b.w) return hide();
        if (Math.abs(b.x - last.x) + Math.abs(b.y - last.y) + Math.abs(b.w - last.w) + Math.abs(b.h - last.h) > 0.3) {
          last = b;
          glow.current?.place(clampBox(b, f, now.tip.at));
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    return () => {
      clearTimeout(end);
      cancelAnimationFrame(raf);
      names.forEach((x) => window.removeEventListener(x, hide, { capture: true }));
    };
  }, [on, now, hide, frame, lang]);

  const tip = now?.tip;
  return (
    <View ref={layer} {...({ dataSet: { zastor: 'savjet', korak: tip?.at } } as object)} pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
      {now && tip ? (
        <React.Fragment key={now.n}>
          {now.el ? (
            <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, softly(on)]}>
              <Glow ref={glow} colour={colour} shape={now.n * 1.9} swipe={tip.how === 'povuci' && tip.at === 'vrh'} />
            </View>
          ) : null}
          <Bubble colour={colour} shape={now.n * 1.3} pos={pos} on={on} onSize={onSize} maxWidth={max}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              {tip.how === 'nagni' ? <TiltPhone colour={colour} /> : null}
              <Sentence text={tr(tip.text, lang)} center={tip.how !== 'nagni'} room={max - 2 * PAD - (tip.how === 'nagni' ? 54 : 0)} />
            </View>
          </Bubble>
        </React.Fragment>
      ) : null}
    </View>
  );
}

export function Savjeti() {
  const ready = useHydrated();
  return Platform.OS === 'web' && ready ? <Hints /> : null;
}
