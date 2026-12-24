import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollViewInstance, View, ViewStyle } from 'react-native';
import { Text } from './Txt';
import { body, C, readable } from '../theme';
import { useK } from '../textScale';
import { lineFitSize, useFills, useFontsTick } from './ui';

// Vodoravni kotačić (kao na budilici, samo lijevo-desno): vrijednost u sredini je odabrana.
//  · kotačić koji stane nakon povlačenja prstom odabere vrijednost u sredini (i kad je to ona od koje je krenuo);
//  · dodir na vrijednost sa strane dovede je u sredinu i odabere je;
//  · dodir na vrijednost u sredini je potvrdi (`onConfirm`, npr. kotačić se zatvori).
// Dodir prstom prepoznaje se iz samih dodirnih događaja, ne iz „click” (iPhone ga ne pošalje ako se niz pritom
// makar malo pomaknuo): dodir je kad se ni kotačić ni stranica nisu pomaknuli, a prst tek malo. Dodir koji zaustavi
// kotačić u vrtnji nije odabir.

const IW0 = 86;
const WEB = Platform.OS === 'web';
const snapWeb = (WEB ? { scrollSnapType: 'x mandatory', overscrollBehavior: 'contain' } : {}) as unknown as ViewStyle;
const snapItem = (WEB ? { scrollSnapAlign: 'center' } : {}) as unknown as ViewStyle;
// pomak prsta (px) od kojeg je listanje za vrijeme dodira od prsta, i najveći pomak prsta koji je još dodir
const SLOP = 9;
const TAP = 20;
// koliko se (ms) kotačić mora mirovati da bi se smatrao zaustavljenim
const REST_MS = 140;

export type HItem = { value: string; big: string; small: string; /** Kako se vrijednost čita (zadano: mali natpis, a bez njega veliki). */ spoken?: string };

type Props = {
  items: HItem[];
  /** Odabrana vrijednost; ako je nema među vrijednostima (npr. prazno), ništa nije odabrano i ništa ne svijetli. */
  value: string;
  /** Gdje kotačić stoji dok ništa nije odabrano (zadano: prva vrijednost). */
  start?: string;
  /** Odabrana je vrijednost (kotačić je stao na njoj ili je dodirnuta sa strane). */
  onPick: (v: string) => void;
  /** Dodir na vrijednost u sredini: odabrana je i potvrđena (zadano: isto što i `onPick`). */
  onConfirm?: (v: string) => void;
  width: number;
  color: string;
  accent: string;
  label: string;
  itemWidth?: number;
  fontSize?: number;
};

type Touch = { x: number; y: number; sl: number; top: number; moved: boolean; stop: boolean; code: boolean };

export function HWheel({ items, value, start, onPick, onConfirm, width, color, accent, label, itemWidth, fontSize = 20 }: Props) {
  // (retci, širine i visina rastu sa slovima: postavka „Veličina slova”)
  const kk = useK();
  const fills = useFills();
  // (mjesto za vrijednost ne širi se preko ~38 % kotačića, inače bi susjedne vrijednosti na uskom zaslonu bile
  // odrezane; uže od osnovne širine ne ide)
  const base = itemWidth || IW0;
  const IW = Math.min(base * kk, Math.max(base, width / 2.6));
  const HH = 64 * kk;
  // uz vrlo velika slova (25 % i više) natpis koji bi sa strane izašao iz kotačića smanji se koliko treba
  // (susjedna vrijednost je nagnuta i umanjena, zato 0,78)
  const fonts = useFontsTick();
  const room = kk > 1.2 ? Math.max(40, Math.min(IW - 12, (2 * (width / 2 - IW)) / 0.78)) : 0;
  const ref = useRef<ScrollViewInstance>(null);
  const [x] = useState(() => new Animated.Value(0));
  const pad = (width - IW) / 2;
  const sel = items.findIndex((i) => i.value === value);
  const first = Math.max(0, items.findIndex((i) => i.value === start));

  // zadnje vrijednosti za rukovatelje događaja (čitaju se tek pri događaju)
  const now = useRef({ items, sel, IW, pad, onPick, onConfirm });
  useLayoutEffect(() => {
    now.current = { items, sel, IW, pad, onPick, onConfirm };
  });
  // na kojoj je vrijednosti (ili prema kojoj ide) kotačić i tko ga je zadnji pomaknuo (prst ili aplikacija)
  const at = useRef(-1);
  const drive = useRef<'user' | 'code' | null>(null);
  const lastX = useRef(0);
  const lastScroll = useRef(0);
  const touch = useRef<Touch | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const node = (): HTMLElement | null => {
    if (!WEB || !ref.current) return null;
    const r = ref.current as unknown as HTMLElement & { getScrollableNode?: () => HTMLElement | null };
    return r.getScrollableNode?.() ?? r;
  };
  const centered = () => {
    const n = now.current;
    const off = node()?.scrollLeft ?? lastX.current;
    return Math.max(0, Math.min(n.items.length - 1, Math.round(off / n.IW)));
  };
  /** Pomak koji radi aplikacija (ništa ne odabire). */
  const roll = (i: number, animated: boolean) => {
    const w = now.current.IW;
    drive.current = 'code';
    at.current = i;
    if (!animated) {
      x.setValue(i * w);
      lastX.current = i * w;
    }
    ref.current?.scrollTo({ x: i * w, animated });
  };
  /** Kotačić se smirio nakon prsta: vrijednost u sredini je odabrana. */
  const settle = () => {
    clearTimer();
    if (drive.current !== 'user' || touch.current) return;
    drive.current = null;
    const i = centered();
    at.current = i;
    const n = now.current;
    if (i !== n.sel) n.onPick(n.items[i].value);
  };
  /** Dodir (ili klik) na vrijednost `i`: u sredini je potvrda, sa strane odabir. */
  const choose = (i: number) => {
    const n = now.current;
    if (i < 0 || i >= n.items.length) return;
    clearTimer();
    if (i === centered()) {
      drive.current = null;
      at.current = i;
      (n.onConfirm || n.onPick)(n.items[i].value);
      return;
    }
    roll(i, true);
    n.onPick(n.items[i].value);
  };
  const fns = useRef({ choose, settle });
  useLayoutEffect(() => {
    fns.current = { choose, settle };
  });

  // kotačić stoji na odabranoj vrijednosti; dok nje nema, na početnoj (a kad se odabir obriše, ostane gdje je).
  // Drugi kotačić na istom mjestu (npr. Berba pa Alkohol) kreće iznova.
  const shownFor = useRef(label);
  useLayoutEffect(() => {
    if (shownFor.current !== label) {
      shownFor.current = label;
      at.current = -1;
    }
    const want = sel >= 0 ? sel : at.current < 0 ? first : -1;
    if (want < 0 || at.current === want) return;
    roll(want, false);
    // (prvi put sadržaj možda još nije složen – ponovi u idućem kadru)
    const raf = requestAnimationFrame(() => {
      if (at.current === want && drive.current === 'code') ref.current?.scrollTo({ x: want * IW, animated: false });
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, first, IW, label]);
  useEffect(() => clearTimer, []);

  // web: dodir, povlačenje i zaustavljanje kotačića prstom
  useEffect(() => {
    const el = node();
    if (!el) return;
    const later = () => {
      clearTimer();
      timer.current = setTimeout(() => fns.current.settle(), REST_MS);
    };
    const down = (e: TouchEvent) => {
      clearTimer();
      if (e.touches.length !== 1) {
        touch.current = null;
        return;
      }
      const p = e.touches[0];
      // (dodir dok se kotačić još vrti od prsta samo ga zaustavi; dok ga pomiče aplikacija, i dalje je dodir)
      const busy = performance.now() - lastScroll.current < 120;
      const stop = drive.current === 'user' && busy;
      const code = drive.current === 'code' && busy;
      touch.current = { x: p.clientX, y: p.clientY, sl: el.scrollLeft, top: el.getBoundingClientRect().top, moved: false, stop, code };
    };
    const move = (e: TouchEvent) => {
      const t = touch.current;
      if (!t || !e.touches.length) return;
      const p = e.touches[0];
      if (Math.abs(p.clientX - t.x) > SLOP || Math.abs(p.clientY - t.y) > SLOP) t.moved = true;
    };
    const up = (e: TouchEvent) => {
      const t = touch.current;
      touch.current = null;
      if (!t) return;
      // dodir na kotačiću ovdje je sav odrađen: bez „click” poslije (inače bi se dodir odradio dvaput, a dodir koji
      // je samo zaustavio vrtnju potvrdio bi vrijednost u sredini)
      if (e.cancelable) e.preventDefault();
      const p = e.changedTouches[0];
      const r = el.getBoundingClientRect();
      // je li se kotačić pomaknuo od prsta i je li se pomaknula stranica (prst je listao, nije dodirnuo)
      const rolled = !t.code && Math.abs(el.scrollLeft - t.sl) > 1.5;
      const paged = Math.abs(r.top - t.top) > 2;
      if (p && !t.stop && !rolled && !paged && Math.hypot(p.clientX - t.x, p.clientY - t.y) < TAP) {
        // dodir: vrijednost pod prstom
        const n = now.current;
        fns.current.choose(Math.floor((el.scrollLeft + p.clientX - r.left - n.pad) / n.IW));
        return;
      }
      // povlačenje (ne i okomito listanje stranice preko kotačića): kad se kotačić smiri, odabrana je sredina
      if (t.stop || rolled || drive.current === 'user') {
        drive.current = 'user';
        later();
      }
    };
    const cancel = () => {
      touch.current = null;
      if (drive.current === 'user') later();
    };
    // kotačić miša, dodirna ploča i strelice također vrte kotačić
    const wheel = () => {
      drive.current = 'user';
    };
    const key = (e: KeyboardEvent) => {
      if (/^(Arrow|Page|Home|End)/.test(e.key)) drive.current = 'user';
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', cancel, { passive: true });
    el.addEventListener('wheel', wheel, { passive: true });
    el.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', cancel);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('keydown', key);
    };
  }, []);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const off = e.nativeEvent.contentOffset.x;
    x.setValue(off);
    lastX.current = off;
    lastScroll.current = performance.now();
    // pomak dok prst vuče kotačić je od prsta
    if (touch.current?.moved) drive.current = 'user';
    if (drive.current !== 'user' || touch.current) return;
    clearTimer();
    timer.current = setTimeout(() => fns.current.settle(), REST_MS);
  };
  // dok ništa nije odabrano, okvir u sredini je samo nišan: ne svijetli kao odabir
  const on = sel >= 0;
  return (
    <View style={{ width, height: HH, alignSelf: 'center' }} accessibilityLabel={label}>
      {/* srednji okvir */}
      <View pointerEvents="none" style={{ position: 'absolute', left: pad + 4, width: IW - 8, top: 4, bottom: 4, borderRadius: 14, borderWidth: on ? 1.5 : 1, borderColor: on ? accent : C.dim + '88', backgroundColor: fills.button(on ? accent + '18' : 'transparent') }} />
      <Animated.ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={IW}
        decelerationRate="fast"
        onScroll={onScroll}
        // (izvorna aplikacija: početak povlačenja i kraj vrtnje)
        onScrollBeginDrag={() => {
          drive.current = 'user';
        }}
        onMomentumScrollEnd={() => fns.current.settle()}
        scrollEventThrottle={16}
        style={[{ flex: 1 }, snapWeb]}
        contentContainerStyle={{ paddingHorizontal: pad }}
      >
        {items.map((it, i) => {
          const r = [(i - 2) * IW, (i - 1) * IW, i * IW, (i + 1) * IW, (i + 2) * IW];
          const opacity = x.interpolate({ inputRange: r, outputRange: [0.2, 0.45, 1, 0.45, 0.2], extrapolate: 'clamp' });
          const scale = x.interpolate({ inputRange: r, outputRange: [0.78, 0.88, 1, 0.88, 0.78], extrapolate: 'clamp' });
          const rotateY = x.interpolate({ inputRange: r, outputRange: ['50deg', '28deg', '0deg', '-28deg', '-50deg'], extrapolate: 'clamp' });
          return (
            <Pressable
              key={it.value}
              // (miš, tipkovnica i čitač zaslona; dodir prstom odradi se iz dodirnih događaja)
              onPress={() => fns.current.choose(i)}
              accessibilityRole="button"
              accessibilityState={{ selected: i === sel }}
              accessibilityLabel={`${label}: ${it.spoken ?? (it.small || it.big)}`}
              style={[{ width: IW, height: HH, alignItems: 'center', justifyContent: 'center' }, snapItem]}
            >
              <Animated.View style={{ alignItems: 'center', opacity, transform: [{ perspective: 300 }, { rotateY }, { scale }] }}>
                <Text numberOfLines={1} style={[body(700), { fontSize: lineFitSize(it.big, fontSize, room, fonts, { w: 700, min: 9 }), color: i === sel ? (fills.full ? readable(accent, fills.chip) : accent) : color }]}>{it.big}</Text>
                {it.small ? <Text style={[body(600), { fontSize: lineFitSize(it.small, 10, room, fonts, { w: 600, min: 7 }), color: C.muted }]}>{it.small}</Text> : null}
              </Animated.View>
            </Pressable>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}
