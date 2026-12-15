import { Tabs } from 'expo-router/js-tabs';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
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
  // zraka svjetla: glava ide iz sredine jedne ikone u sredinu druge, rep je sporo slijedi,
  // a kad ga sustigne, zraka nestane u odabranoj ikoni
  const [beam] = useState(() => ({ x: new Animated.Value(0), w: new Animated.Value(0), hx: new Animated.Value(0), op: new Animated.Value(0), dot: new Animated.Value(0), flip: new Animated.Value(1), stretch: new Animated.Value(1) }));
  // kad kapljica stigne, na ikoni se raširi mali krug (kao kap koja padne u vino)
  const [ripple] = useState(() => ({ x: new Animated.Value(0), k: new Animated.Value(1) }));
  const traveled = useRef(false);
  // kapljica: položaj (u karticama) i brzina; za odabirom klizi sporije, kao kap po staklu
  const tail = useRef(state.index);
  const vel = useRef(0);
  const beamLoop = useRef(0);
  const tabWNow = useRef(0);
  const kickBeam = () => {
    if (beamLoop.current) return;
    let last = 0;
    const step = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const head = posNow.current;
      // opruga s malo prigušenja: kapljica krene, ubrza i mekano stane (oko pola sekunde po kartici)
      const K = 30;
      const C2 = 2 * Math.sqrt(K) * 0.92;
      vel.current += (-K * (tail.current - head) - C2 * vel.current) * dt;
      tail.current += vel.current * dt;
      const d = head - tail.current;
      const tw = tabWNow.current;
      if (tw) {
        const x = 8 + tw * (tail.current + 0.5);
        const v = vel.current * tw;
        const dir = v >= 0 ? 1 : -1;
        // rep je kratak i duži što kapljica brže ide; glava se malo izduži u smjeru kretanja
        const len = Math.min(30, Math.abs(v) * 0.05);
        beam.w.setValue(Math.max(1, len));
        beam.x.setValue(dir > 0 ? x - 4 - len : x + 4);
        beam.hx.setValue(x - 5);
        beam.flip.setValue(dir);
        beam.stretch.setValue(1 + Math.min(0.5, Math.abs(v) / 900));
        const o = Math.min(1, Math.abs(d) * 6 + Math.abs(vel.current) * 0.8);
        // rep se gasi kako kapljica usporava (pri dolasku ostane samo glava, koja nestane u ikoni)
        beam.op.setValue(o * Math.min(1, len / 14));
        beam.dot.setValue(o);
      }
      if (Math.abs(d) > 0.3) traveled.current = true;
      if (Math.abs(d) < 0.004 && Math.abs(vel.current) < 0.02) {
        tail.current = head;
        vel.current = 0;
        beam.op.setValue(0);
        beam.dot.setValue(0);
        beamLoop.current = 0;
        if (traveled.current && tw && Math.abs(head - Math.round(head)) < 0.01) {
          traveled.current = false;
          ripple.x.setValue(8 + tw * (head + 0.5) - 11);
          ripple.k.setValue(0);
          Animated.timing(ripple.k, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
        }
        return;
      }
      beamLoop.current = requestAnimationFrame(step);
    };
    beamLoop.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(beamLoop.current), []);
  const setPos = (v: number) => {
    posNow.current = v;
    pos.setValue(v);
    kickBeam();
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
        // skok preko kartice (npr. Analiza → Podrum) ide kroz karticu između, da povijest preglednika bude
        // uvijek ista kao kod listanja: natrag s Podruma je Traži, s Traži je Analiza
        const keys = state.routes.map((r) => r.key);
        const go = (k: number) => {
          navigateToTab(keys[k]);
          if (k < to) {
            requestAnimationFrame(() => requestAnimationFrame(() => go(k + 1)));
            return;
          }
          // tek kad React prebaci karticu, ekrani se vrate na mjesto
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              busy.current = null;
              settle(idx.current);
            }),
          );
        };
        go(to > from + 1 ? from + 1 : to);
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
  useEffect(() => {
    tabWNow.current = tabW;
  });

  return (
    <View
      ref={bar}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', paddingTop: 6, paddingBottom: Math.max(12, insets.bottom), paddingHorizontal: 8, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }}
    >
      {/* kapljica: klizi iz sredine jedne ikone u sredinu druge s kratkim repom iza sebe; kad stigne, nestane u ikoni */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 13, height: 8, width: beam.w, opacity: beam.op, transform: [{ translateX: beam.x }] }}>
        <Animated.View style={{ flex: 1, transform: [{ scaleX: beam.flip }] }}>
          <Svg width="100%" height={8} viewBox="0 0 100 8" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="tabbeam" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={accent} stopOpacity={0} />
                <Stop offset="1" stopColor={accent} stopOpacity={0.75} />
              </LinearGradient>
            </Defs>
            <Path d="M0 4 Q55 2.2 100 0.4 L100 7.6 Q55 5.8 0 4 Z" fill="url(#tabbeam)" />
          </Svg>
        </Animated.View>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, top: 12, width: 10, height: 10, borderRadius: 5, backgroundColor: accent, shadowColor: accent, shadowOpacity: 0.8, shadowRadius: 5, shadowOffset: { width: 0, height: 0 }, opacity: beam.dot, transform: [{ translateX: beam.hx }, { scaleX: beam.stretch }] }}
      >
        <View style={{ position: 'absolute', left: 2, top: 2, width: 3.5, height: 2.5, borderRadius: 2, backgroundColor: 'rgba(255,250,238,.9)' }} />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: 6,
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 1.5,
          borderColor: accent,
          opacity: ripple.k.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
          transform: [{ translateX: ripple.x }, { scale: ripple.k.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.7] }) }],
        }}
      />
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
                // (ako je analiza dodala korak u povijest, vrati se tim korakom, da ne ostane prazan „natrag”)
                if (reviewing) {
                  if (Platform.OS === 'web' && (window.history.state as { __bat?: string } | null)?.__bat) window.history.back();
                  else setReviewOpen(false);
                }
                return;
              }
              if (Platform.OS === 'web' && !busy.current && scenes().length === n) finish(state.index, i, 0, window.innerWidth);
              else if (i > state.index + 1) {
                navigateToTab(state.routes[state.index + 1].key);
                requestAnimationFrame(() => requestAnimationFrame(() => navigateToTab(r.key)));
              } else navigateToTab(r.key);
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
      // natrag s kartice vodi na karticu lijevo od nje (Podrum → Traži → Analiza), ne odmah na prvu
      backBehavior="order"
      screenOptions={{ headerShown: false, lazy: false, sceneStyle: { backgroundColor: C.bg } }}
      tabBar={(p) => <TabBar {...(p as unknown as BarProps)} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="trazi" />
      <Tabs.Screen name="podrum" />
    </Tabs>
  );
}
