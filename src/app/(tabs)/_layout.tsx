import { useIsFocused } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { Text } from '../../components/Txt';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { TabIcon } from '../../components/parts';
import { EDGE, isIOS, stackedScreen, useDrag } from '../../components/swipe';
import { tabChanged, tabsSettled } from '../../logic/tabAway';
import { claimNav } from '../../logic/nav';
import { wineColour } from '../../data/glasses';
import { mark } from '../../data/savjeti';
import { Key, useT } from '../../i18n';
import { useColourFade } from '../../components/useColourFade';
import { useFills, useGold } from '../../components/ui';
import { useApp } from '../../store';
import { setBgMoving, setBgTab } from '../../components/bgState';
import { edgeOurs } from '../../components/edgeBack';
import { animIn, clearAnim, coldBackJustNow, nativeBackAnim, setTop } from '../../components/pageAnim';
import { body, C, paletteFor } from '../../theme';

const LABELS: Record<string, Key> = { index: 'tabReview', trazi: 'tabSearch', podrum: 'tabCellar' };

type BarProps = {
  state: { index: number; routes: { key: string; name: string; params?: { w?: string } }[] };
  emitter: { emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  navigateToTab: (routeKey: string) => void;
};

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Je li povlak dovoljno dug ili dovoljno brz da promijeni karticu. */
const swiped = (dx: number, vx: number, width: number) =>
  Math.abs(dx) > width * 0.33 || (Math.abs(vx) > 0.35 && Math.sign(vx) === Math.sign(dx) && Math.abs(dx) > 24);

// kapljica u traci: širina i CSS animacije (rastezanje na putu, „spljošti” se kad stigne; krug na dolasku)
const DROP_W = 28;
const DROP_H = 12;
// središte okrugle glave kapljice unutar njenog crteža: ono pogađa točno središte ikone (i oko njega se kapljica
// zrcali i rasteže, pa glava ostaje na istom mjestu u oba smjera)
const HEAD_X = 18.5;
const RIPPLE = 22;
let dropCss = false;
function ensureDropCss() {
  if (dropCss || typeof document === 'undefined') return;
  dropCss = true;
  const st = document.createElement('style');
  st.textContent =
    '@keyframes bt-drop-stretch{0%{transform:scaleX(calc(var(--dir,1)*1)) scaleY(1)}35%{transform:scaleX(calc(var(--dir,1)*1.7)) scaleY(.86)}78%{transform:scaleX(calc(var(--dir,1)*1.15)) scaleY(.96)}100%{transform:scaleX(calc(var(--dir,1)*.82)) scaleY(1.12)}}' +
    '@keyframes bt-drop-ripple{0%{transform:scale(.4);opacity:.75}100%{transform:scale(1.8);opacity:0}}';
  document.head.appendChild(st);
}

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
  // izvan analize: boja teme iz postavki
  const gold = useGold();
  const winePal = reviewing ? paletteFor(wineColour(draft.type, (draft.values.boja || [])[0]), 1) : undefined;
  const accent = useColourFade(winePal ? winePal.selText : gold);
  // puna tema: i traka je u tamnoj nijansi teme, a dok se ocjenjuje vino, u nijansi vina
  const barFill = useColourFade(useFills({ pal: winePal }).solid(C.bg));
  const n = state.routes.length;

  // položaj svjetla u traci (0 = prva kartica, 1 = druga …); između kartica je razlomak
  const [pos] = useState(() => new Animated.Value(state.index));
  const posNow = useRef(state.index);
  // kapljica: glatko putuje od ikone do ikone; vodi je preglednik sam (CSS prijelaz), pa se ne trza ni
  // kad aplikacija u tom trenutku mijenja karticu. Kad stigne, nestane u ikoni uz mali krug na „vinu”.
  const tabWNow = useRef(0);
  const bar = useRef<React.ComponentRef<typeof View>>(null);
  const dropRef = useRef<React.ComponentRef<typeof View>>(null);
  const shapeRef = useRef<React.ComponentRef<typeof View>>(null);
  const rippleRef = useRef<React.ComponentRef<typeof View>>(null);
  // glava kapljice na središtu ikone kartice p (vodoravno); okomito na izmjerenom središtu ikona
  const dropAt = (p: number) => 8 + tabWNow.current * (p + 0.5) - HEAD_X;
  const dropEl = () => dropRef.current as unknown as HTMLElement | null;
  /** Središte ikona po visini, mjereno u samoj traci (ovisi o fontu natpisa i veličini slova na uređaju). */
  const iconY = useRef(22.5);
  const measureIcons = () => {
    if (Platform.OS !== 'web') return;
    const b = bar.current as unknown as HTMLElement | null;
    const icon = b?.querySelector('[role="tab"] svg');
    if (!b || !icon) return;
    const q = icon.getBoundingClientRect();
    const y = q.top + q.height / 2 - b.getBoundingClientRect().top - b.clientTop;
    if (y > 0) iconY.current = y;
  };
  const dropY = () => iconY.current - DROP_H / 2;
  /** Kapljica prati prst (bez prijelaza). */
  const dropFollow = (p: number, from: number) => {
    const el = dropEl();
    if (!el || !tabWNow.current) return;
    ensureDropCss();
    el.style.transition = 'none';
    const dir = p >= from ? 1 : -1;
    el.style.transform = `translate3d(${dropAt(p)}px,${dropY()}px,0)`;
    el.style.opacity = String(Math.min(1, Math.abs(p - from) * 5));
    const sh = shapeRef.current as unknown as HTMLElement | null;
    if (sh) {
      sh.style.animation = 'none';
      sh.style.transform = `scaleX(${dir * 1.25})`;
    }
  };
  /** Kapljica otputuje do kartice `to` i tamo nestane. */
  const dropTo = (to: number) => {
    const el = dropEl();
    const tw = tabWNow.current;
    if (!el || !tw) return;
    ensureDropCss();
    measureIcons();
    const y = dropY();
    // trenutni položaj (i usred prethodnog puta)
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform);
    const x0 = m.m41 || dropAt(idx.current);
    const x1 = dropAt(to);
    const dist = Math.abs(x1 - x0) / tw;
    if (dist < 0.05) return;
    const ms = Math.round(400 + 200 * Math.min(2, dist));
    const dir = x1 >= x0 ? 1 : -1;
    el.style.transition = 'none';
    el.style.transform = `translate3d(${x0}px,${y}px,0)`;
    el.style.opacity = '1';
    const sh = shapeRef.current as unknown as HTMLElement | null;
    if (sh) {
      sh.style.transform = '';
      sh.style.animation = 'none';
      sh.style.setProperty('--dir', String(dir));
    }
    void el.offsetWidth; // novi početak prijelaza
    el.style.transition = `transform ${ms}ms cubic-bezier(.55,.05,.25,1), opacity 260ms ease ${ms - 160}ms`;
    el.style.transform = `translate3d(${x1}px,${y}px,0)`;
    el.style.opacity = '0';
    if (sh) sh.style.animation = `bt-drop-stretch ${ms}ms cubic-bezier(.4,0,.2,1) both`;
    const rp = rippleRef.current as unknown as HTMLElement | null;
    if (rp) {
      rp.style.animation = 'none';
      // krug na dolasku: točno oko središta ikone
      rp.style.left = `${8 + tw * (to + 0.5) - RIPPLE / 2}px`;
      rp.style.top = `${iconY.current - RIPPLE / 2}px`;
      void rp.offsetWidth;
      rp.style.animation = `bt-drop-ripple 620ms ease-out ${ms - 120}ms forwards`;
    }
  };
  // osvijetljene inačice ikona: na webu se prozirnost mijenja izravno (bez Reacta, pa prijelaz ništa ne koči)
  const litEls = useRef<(HTMLElement | null)[]>([]);
  const litOf = (v: number, i: number) => String(Math.max(0, 1 - Math.abs(v - i)));
  const setPos = (v: number) => {
    posNow.current = v;
    if (Platform.OS === 'web') litEls.current.forEach((el, i) => el && (el.style.opacity = litOf(v, i)));
    else pos.setValue(v);
  };
  /** Prijelaz među karticama koji vodi ova traka (ekrani su na pomaku). */
  const busy = useRef<null | (() => void)>(null);
  /** Svjetlo koje samo doklizi za karticom promijenjenom drugim putem – ekrani su tada već na mjestu. */
  const light = useRef<null | (() => void)>(null);
  /** Kartica dodirnuta (ili povučena) dok je prijelaz još trajao: na nju se ide čim završi – dodir i povlak se nikad ne izgube. */
  const queued = useRef<number | null>(null);
  /** Kamo ide prijelaz koji upravo traje. */
  const goal = useRef(state.index);
  const idx = useRef(state.index);
  useEffect(() => {
    idx.current = state.index;
    // (koja je kartica odabrana zna se i dok je iznad kartica otvorena stranica – za „zavirivanje ispod”)
    setBgTab(state.routes[state.index]?.name || 'index');
  });
  // odlazak s kartice i povratak na nju: nakon više od minute odsutnosti kartica kreće s praznim filterima
  const tabName = state.routes[state.index]?.name || 'index';
  const lastTab = useRef<string | null>(null);
  useEffect(() => {
    if (lastTab.current === tabName) return;
    tabChanged(lastTab.current, tabName);
    lastTab.current = tabName;
  }, [tabName]);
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
      // (sloj kartice stalno spreman za pomak: pri klizanju preglednik ne slaže sloj iznova u prvoj sličici)
      s.style.willChange = 'transform';
    });
    setBgMoving(false);
    // kartice koje su sada skrivene smiju se nevidljivo presložiti (za povratak je sve već namješteno)
    const name = state.routes[i]?.name;
    if (name) tabsSettled(name);
  };
  /** Ekrani na pomaku dx: odabrani prati prst, susjed (ako ga ima) dolazi s ruba. */
  const place = (from: number, to: number | null, dx: number, width: number) => {
    // dok se lista, crtaju se i pozadine kartica koje ulaze na ekran
    setBgMoving(true);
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
    // (i kad dva „natrag” dođu brzo jedan za drugim: svjetlo skrene prema novoj kartici, a ekran je uvijek onaj iz adrese)
    if (busy.current) return;
    settle(state.index);
    light.current?.();
    light.current = null;
    const from = posNow.current;
    if (Math.abs(from - state.index) < 0.01) return;
    dropTo(state.index);
    light.current = tween(280, (k) => setPos(from + (state.index - from) * k), () => (light.current = null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.index]);

  /** Dovrši prijelaz: od pomaka dx (u px) do kartice `to` (ili natrag na `from`). */
  const finish = (from: number, to: number, dx: number, width: number, vx = 0) => {
    busy.current?.();
    light.current?.();
    light.current = null;
    goal.current = to;
    const end = to === from ? 0 : to > from ? -width : width;
    const left = Math.abs(end - dx);
    const ms = Math.max(150, Math.min(360, left / Math.max(1.4, Math.abs(vx))));
    const p0 = posNow.current;
    const other = to !== from ? to : dx < 0 ? from + 1 : from - 1;
    const neighbour = other >= 0 && other < n ? other : null;
    dropTo(to);
    busy.current = tween(
      ms,
      (k) => {
        place(from, neighbour, dx + (end - dx) * k, width);
        setPos(p0 + (to - p0) * k);
      },
      () => {
        setPos(to);
        /** Ekrani se vrate na mjesto; ako je u međuvremenu dodirnuta druga kartica, sad se ide na nju. */
        const arrive = () => {
          busy.current = null;
          settle(idx.current);
          const next = queued.current;
          queued.current = null;
          if (next !== null && next !== idx.current) finish(idx.current, next, 0, window.innerWidth);
        };
        if (to === from) return arrive();
        // skok preko kartice (npr. Analiza → Podrum) ide kroz karticu između, da povijest preglednika bude
        // uvijek ista kao kod listanja: natrag s Podruma je Traži, s Traži je Analiza
        const keys = state.routes.map((r) => r.key);
        const go = (k: number) => {
          navigateToTab(keys[k]);
          // tek kad React prebaci karticu (na sporijem mobitelu to traje i više sličica) ide se dalje, odnosno ekrani se
          // vrate na mjesto – inače bi se na tren opet vidjela stara kartica
          const wait = (tries: number) =>
            requestAnimationFrame(() => {
              if (tries < 1 || (idx.current !== k && tries < 90)) return wait(tries + 1);
              if (k < to) go(k + 1);
              else arrive();
            });
          wait(0);
        };
        go(to > from + 1 ? from + 1 : to);
      },
    );
  };

  // povlačenje prstom: ekran prati prst, susjedna kartica ulazi s ruba, svjetlo u traci klizi razmjerno
  // (dok je otvorena analiza, povlačenje mijenja njene kategorije – to radi sama analiza)
  useDrag({
    // (iPhone: oba ruba je preuzela aplikacija, pa povlačenje s ruba lista kartice kao i svako drugo – sustavova
    // gesta „naprijed” s desnog ruba tako nikad ne krene; gdje rub nije naš, ostaje pregledniku)
    canStart: (x0, width) => !reviewing && !stackedScreen() && scenes().length === n && !(isIOS() && (x0 > width - EDGE || x0 < EDGE) && !edgeOurs(x0)),
    edge: edgeOurs,
    gliding: () => !!busy.current || !!light.current,
    onLate: (dx, vx, width) => {
      if (!swiped(dx, vx, width)) return;
      const from = busy.current ? (queued.current ?? goal.current) : idx.current;
      const to = dx < 0 ? from + 1 : from - 1;
      if (to < 0 || to >= n) return;
      if (busy.current) queued.current = to;
      else finish(from, to, 0, width, vx);
    },
    onMove: (dx, width) => {
      const from = state.index;
      const to = dx < 0 ? from + 1 : from - 1;
      if (to < 0 || to >= n) {
        // nema dalje: ekran se samo malo da povući, kao guma
        const r = Math.sign(dx) * Math.min(70, Math.abs(dx) * 0.3);
        place(from, null, r, width);
        setPos(from - r / width);
        dropFollow(from - r / width, from);
        return;
      }
      place(from, to, dx, width);
      setPos(from - dx / width);
      dropFollow(from - dx / width, from);
    },
    onEnd: (dx, vx, width) => {
      const from = state.index;
      const to = dx < 0 ? from + 1 : from - 1;
      if (to < 0 || to >= n) return finish(from, from, Math.sign(dx) * Math.min(70, Math.abs(dx) * 0.3), width);
      finish(from, swiped(dx, vx, width) ? to : from, dx, width, vx);
    },
  });

  const tabW = w ? (w - 16) / n : 0;
  useEffect(() => {
    tabWNow.current = tabW;
    measureIcons();
  });
  useEffect(() => {
    // (kad se učita font natpisa, ikone se mogu pomaknuti za djelić točke)
    if (Platform.OS === 'web' && typeof document !== 'undefined') void document.fonts?.ready.then(measureIcons);
  }, []);

  return (
    <View
      ref={bar}
      {...mark('kartice')}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', paddingTop: 6, paddingBottom: Math.max(12, insets.bottom), paddingHorizontal: 8, borderTopWidth: 1, borderColor: C.line, backgroundColor: barFill }}
    >
      {/* kapljica (okrugla glava, tanak rep) – putuje od ikone do ikone iznad svega u traci; kad stigne, nestane uz mali krug */}
      <View ref={dropRef} pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: DROP_W, height: DROP_H, opacity: 0, zIndex: 3 }, Platform.OS === 'web' ? ({ willChange: 'transform, opacity' } as object) : null]}>
        <View ref={shapeRef} style={[{ width: DROP_W, height: DROP_H }, Platform.OS === 'web' ? ({ transformOrigin: `${((HEAD_X / DROP_W) * 100).toFixed(2)}% 50%` } as object) : null]}>
          <Svg width={DROP_W} height={DROP_H} viewBox="0 0 28 12">
            <Defs>
              <LinearGradient id="tabdrop" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={accent} stopOpacity={0} />
                <Stop offset="0.55" stopColor={accent} stopOpacity={0.55} />
                <Stop offset="1" stopColor={accent} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Path d="M0.5 6 C7 5.4 12 1.6 18.5 1.1 A4.9 4.9 0 1 1 18.5 10.9 C12 10.4 7 6.6 0.5 6 Z" fill="url(#tabdrop)" />
            <Path d="M17.2 3.6 Q19.4 2.4 21.4 3.4" stroke="rgba(255,250,238,.85)" strokeWidth={1.2} strokeLinecap="round" fill="none" />
          </Svg>
        </View>
      </View>
      <View
        ref={rippleRef}
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, top: 11.5, width: RIPPLE, height: RIPPLE, borderRadius: RIPPLE / 2, borderWidth: 1.5, borderColor: accent, opacity: 0, zIndex: 3 }}
      />
      {state.routes.map((r, i) => {
        const on = state.index === i;
        const lit = Platform.OS === 'web' ? undefined : pos.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' });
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
            {...mark(`kartica-${r.name}`)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={label}
            onPress={() => {
              // (dodir na karticu usred drugog koraka navigacije ili istodobno s drugim gumbom se preskače)
              if (!claimNav(300)) return;
              const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
              if (e.defaultPrevented) return;
              // (prijelaz još traje: na ovu karticu čim završi)
              if (busy.current && scenes().length === n) {
                queued.current = i;
                return;
              }
              // ponovni dodir kartice Analiza dok je analiza otvorena: na popis vina (nacrt ostaje za „Nastavi”)
              if (on) {
                // (ako je analiza dodala korak u povijest, vrati se tim korakom, da ne ostane prazan „natrag”)
                if (reviewing) {
                  if (Platform.OS === 'web' && (window.history.state as { __bat?: string } | null)?.__bat) window.history.back();
                  else setReviewOpen(false);
                }
                return;
              }
              if (Platform.OS === 'web' && scenes().length === n) finish(state.index, i, 0, window.innerWidth);
              else if (i > state.index + 1) {
                navigateToTab(state.routes[state.index + 1].key);
                requestAnimationFrame(() => requestAnimationFrame(() => navigateToTab(r.key)));
              } else navigateToTab(r.key);
            }}
            style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            {face(C.dim)}
            {/* osvijetljena inačica preko prigušene – jača kako svjetlo dolazi */}
            {Platform.OS === 'web' ? (
              <View
                ref={(el) => {
                  const h = el as unknown as HTMLElement | null;
                  litEls.current[i] = h;
                  if (h) h.style.opacity = litOf(posNow.current, i);
                }}
                pointerEvents="none"
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: barFill }}
              >
                {face(accent)}
              </View>
            ) : (
              <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: barFill, opacity: lit }}>
                {face(accent)}
              </Animated.View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const focused = useIsFocused();
  const was = useRef<boolean | null>(null);
  // povratak na kartice sa stranice otvorene iznad njih: kartice glatko uđu slijeva
  useLayoutEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (focused) {
      setTop(el);
      if (was.current === false) {
        clearAnim(el);
        if (!nativeBackAnim()) animIn(el, 'left');
      } else if (was.current === null && coldBackJustNow()) animIn(el, 'left');
    }
    was.current = focused;
  }, [focused]);
  return (
    <View ref={box} style={{ flex: 1 }}>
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
    </View>
  );
}
