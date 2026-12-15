import { Tabs } from 'expo-router/js-tabs';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { TabIcon } from '../../components/parts';
import { isIOS, stackedScreen, useDrag } from '../../components/swipe';
import { wineColour } from '../../data/glasses';
import { Key, useT } from '../../i18n';
import { useColourFade } from '../../components/useColourFade';
import { useApp } from '../../store';
import { body, C, paletteFor } from '../../theme';

const LABELS: Record<string, Key> = { index: 'tabReview', trazi: 'tabSearch', podrum: 'tabCellar' };

type BarProps = {
  state: { index: number; routes: { key: string; name: string; params?: { w?: string } }[] };
  emitter: { emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  navigateToTab: (routeKey: string) => void;
};

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Kratka animacija vrijednosti 0→1 kroz requestAnimationFrame; vraća funkciju za prekid. */
function tween(ms: number, frame: (k: number) => void, done: () => void) {
  const t0 = performance.now();
  let id = 0;
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / ms);
    frame(easeOut(t));
    if (t < 1) id = requestAnimationFrame(step);
    else done();
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

function TabBar({ state, emitter, navigateToTab }: BarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const draft = useApp((s) => s.draft);
  // na kartici Analiza naglasak dobije nijansu boje vina koje se ocjenjuje
  const cur = state.routes[state.index];
  const reviewOpen = useApp((s) => s.reviewOpen);
  const setReviewOpen = useApp((s) => s.setReviewOpen);
  const reviewing = cur?.name === 'index' && !!draft.wineId && reviewOpen;
  const accent = useColourFade(paletteFor(reviewing ? wineColour(draft.type, (draft.values.boja || [])[0]) : null, 1).selText);
  const n = state.routes.length;

  // položaj svjetla u traci (0 = prva kartica, 1 = druga …); između kartica je razlomak
  const [pos] = useState(() => new Animated.Value(state.index));
  const posNow = useRef(state.index);
  const setPos = (v: number) => {
    posNow.current = v;
    pos.setValue(v);
  };
  const bar = useRef<React.ComponentRef<typeof View>>(null);
  const busy = useRef<null | (() => void)>(null);
  const idx = useRef(state.index);
  useEffect(() => {
    idx.current = state.index;
  });
  const [w, setW] = useState(0);

  /** Ekrani kartica (svi su učitani i leže jedan na drugome), istim redom kao kartice. */
  const scenes = (): HTMLElement[] => {
    if (Platform.OS !== 'web') return [];
    const el = bar.current as unknown as HTMLElement | null;
    const box = el?.previousElementSibling as HTMLElement | null;
    return box ? (Array.from(box.children) as HTMLElement[]) : [];
  };
  /** Mirno stanje: vidi se samo odabrana kartica, nitko nije pomaknut. */
  const settle = (i: number, tries = 0) => {
    if (Platform.OS !== 'web') return;
    const all = scenes();
    // ostale kartice se učitaju malo nakon odabrane – pričekaj dok sve ne budu na mjestu
    if (all.length !== n) {
      if (tries < 120) requestAnimationFrame(() => !busy.current && settle(idx.current, tries + 1));
      return;
    }
    all.forEach((s, k) => {
      s.style.transform = '';
      s.style.visibility = k === i ? '' : 'hidden';
    });
  };
  /** Ekrani na pomaku dx: odabrani prati prst, susjed (ako ga ima) dolazi s ruba. */
  const place = (from: number, to: number | null, dx: number, width: number) => {
    scenes().forEach((s, k) => {
      if (k === from) {
        s.style.visibility = '';
        s.style.transform = `translate3d(${dx}px,0,0)`;
      } else if (k === to) {
        s.style.visibility = '';
        s.style.transform = `translate3d(${dx + (to > from ? width : -width)}px,0,0)`;
      } else s.style.visibility = 'hidden';
    });
  };

  useEffect(() => {
    // kartica se promijenila nekim drugim putem (poveznica, natrag): svjetlo doklizi, ekrani se smire
    if (busy.current) return;
    settle(state.index);
    const from = posNow.current;
    if (Math.abs(from - state.index) < 0.01) return;
    busy.current = tween(280, (k) => setPos(from + (state.index - from) * k), () => (busy.current = null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.index]);

  /** Dovrši prijelaz: od pomaka dx (u px) do kartice `to` (ili natrag na `from`). */
  const finish = (from: number, to: number, dx: number, width: number, vx = 0) => {
    busy.current?.();
    const end = to === from ? 0 : to > from ? -width : width;
    const left = Math.abs(end - dx);
    const ms = Math.max(150, Math.min(360, left / Math.max(1.4, Math.abs(vx))));
    const p0 = posNow.current;
    const other = to !== from ? to : dx < 0 ? from + 1 : from - 1;
    const neighbour = other >= 0 && other < n ? other : null;
    busy.current = tween(
      ms,
      (k) => {
        place(from, neighbour, dx + (end - dx) * k, width);
        setPos(p0 + (to - p0) * k);
      },
      () => {
        setPos(to);
        if (to === from) {
          busy.current = null;
          settle(from);
          return;
        }
        navigateToTab(state.routes[to].key);
        // tek kad React prebaci karticu, ekrani se vrate na mjesto
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            busy.current = null;
            settle(idx.current);
          }),
        );
      },
    );
  };

  // povlačenje prstom: ekran prati prst, susjedna kartica ulazi s ruba, svjetlo u traci klizi razmjerno
  // (dok je otvorena analiza, povlačenje mijenja njene kategorije – to radi sama analiza)
  useDrag({
    canStart: (x0, width) => !reviewing && !stackedScreen() && !busy.current && scenes().length === n && !(isIOS() && (x0 < 24 || x0 > width - 24)),
    onMove: (dx, width) => {
      const from = state.index;
      const to = dx < 0 ? from + 1 : from - 1;
      if (to < 0 || to >= n) {
        // nema dalje: ekran se samo malo da povući, kao guma
        const r = Math.sign(dx) * Math.min(70, Math.abs(dx) * 0.3);
        place(from, null, r, width);
        setPos(from - r / width);
        return;
      }
      place(from, to, dx, width);
      setPos(from - dx / width);
    },
    onEnd: (dx, vx, width) => {
      const from = state.index;
      const to = dx < 0 ? from + 1 : from - 1;
      const fast = Math.abs(vx) > 0.35 && Math.sign(vx) === Math.sign(dx) && Math.abs(dx) > 24;
      if (to < 0 || to >= n) return finish(from, from, Math.sign(dx) * Math.min(70, Math.abs(dx) * 0.3), width);
      finish(from, Math.abs(dx) > width * 0.33 || fast ? to : from, dx, width, vx);
    },
  });

  const tabW = w ? (w - 16) / n : 0;
  const steps = state.routes.map((_, i) => i);
  // zraka se na putu između kartica izduži i stanji, kao kap tekućine koja teče
  const stretch = pos.interpolate({
    inputRange: steps.flatMap((i) => (i < n - 1 ? [i, i + 0.5] : [i])),
    outputRange: steps.flatMap((i) => (i < n - 1 ? [1, 1.9] : [1])),
  });
  const glowOp = pos.interpolate({
    inputRange: steps.flatMap((i) => (i < n - 1 ? [i, i + 0.5] : [i])),
    outputRange: steps.flatMap((i) => (i < n - 1 ? [1, 0.45] : [1])),
  });

  return (
    <View
      ref={bar}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', paddingTop: 6, paddingBottom: Math.max(12, insets.bottom), paddingHorizontal: 8, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }}
    >
      {tabW ? (
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', top: -1, left: 8, width: tabW, height: 58, transform: [{ translateX: Animated.multiply(pos, tabW) }] }}
        >
          {/* sjaj ispod zrake */}
          <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 58, opacity: glowOp }}>
            <Svg width={tabW} height={58}>
              <Defs>
                <RadialGradient id="tabglow" cx="50%" cy="0%" rx="50%" ry="100%" fx="50%" fy="0%">
                  <Stop offset="0" stopColor={accent} stopOpacity={0.22} />
                  <Stop offset="1" stopColor={accent} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect x={0} y={0} width={tabW} height={58} fill="url(#tabglow)" />
            </Svg>
          </Animated.View>
          {/* tanka zraka svjetlosti/tekućine */}
          <Animated.View
            style={{
              position: 'absolute',
              top: 0,
              left: tabW * 0.3,
              width: tabW * 0.4,
              height: 2,
              borderRadius: 2,
              backgroundColor: accent,
              shadowColor: accent,
              shadowOpacity: 0.9,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 0 },
              transform: [{ scaleX: stretch }],
            }}
          />
        </Animated.View>
      ) : null}
      {state.routes.map((r, i) => {
        const on = state.index === i;
        const lit = pos.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' });
        const label = t(LABELS[r.name] || 'tabReview').toUpperCase();
        const face = (col: string) => (
          <>
            <TabIcon name={r.name} color={col} />
            <Text style={[body(700), { fontSize: 11, letterSpacing: 0.8, color: col }]}>{label}</Text>
          </>
        );
        return (
          <Pressable
            key={r.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={label}
            onPress={() => {
              const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
              if (e.defaultPrevented) return;
              // ponovni dodir kartice Analiza dok je analiza otvorena: na popis vina (nacrt ostaje za „Nastavi”)
              if (on) {
                if (reviewing) setReviewOpen(false);
                return;
              }
              if (Platform.OS === 'web' && !busy.current && scenes().length === n) finish(state.index, i, 0, window.innerWidth);
              else navigateToTab(r.key);
            }}
            style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            {face(C.dim)}
            {/* osvijetljena inačica preko prigušene – jača kako svjetlo dolazi */}
            <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: C.bg, opacity: lit }}>
              {face(accent)}
            </Animated.View>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      detachInactiveScreens={false}
      screenOptions={{ headerShown: false, lazy: false, sceneStyle: { backgroundColor: C.bg } }}
      tabBar={(p) => <TabBar {...(p as unknown as BarProps)} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="trazi" />
      <Tabs.Screen name="podrum" />
    </Tabs>
  );
}
