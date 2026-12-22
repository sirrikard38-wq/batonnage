import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { whenIdle } from '../logic/idle';
import { Animated, Easing, Image, NativeScrollEvent, Platform, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, View, ViewInstance } from 'react-native';
import { Text } from './Txt';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';
import { GLASSES } from '../data/glasses';
import type { Lang } from '../data/form';
import { body, C } from '../theme';
import { usePhoto } from '../store/photos';
import { MiniGlass } from './Glass';
import { holdLiquids, LiquidPause } from './liquid';
import { Ring, RingProps } from './Ring';
import { LiquidView, useLit, usePal } from './ui';
import { useK } from '../textScale';

/** Traka s čašama: naslov ČAŠA, ime odabrane čaše iznad nje i razmaknute čaše bez okvira. */
export function GlassPicker({ value, onPick, lang, title, placeholder, width }: { value: string | null; onPick: (id: string | null) => void; lang: Lang; title: string; placeholder: string; width: number }) {
  const kk = useK();
  const pal = usePal();
  const n = GLASSES.length;
  const side = 12;
  const rowW = width - side * 2;
  const cell = rowW / n;
  const idx = GLASSES.findIndex((g) => g.id === value);
  const sel = idx >= 0 ? GLASSES[idx] : null;
  const iconW = Math.max(18, Math.min(26, Math.round(cell * 0.6)));
  // ime stoji točno iznad odabrane čaše; skroz lijevo poravnato lijevo, skroz desno desno, inače centrirano
  const [tw, setTw] = useState<{ id: string; w: number } | null>(null);
  const textW = sel && tw && tw.id === sel.id ? tw.w : 0;
  const centre = cell * (idx + 0.5);
  const left = idx === 0 ? centre - iconW / 2 : idx === n - 1 ? centre + iconW / 2 - textW : Math.max(0, Math.min(rowW - textW, centre - textW / 2));
  return (
    <View style={{ paddingTop: 10, alignItems: 'center' }}>
      <Text style={[body(700), { fontSize: 11, letterSpacing: 1.8, color: pal.wine ? pal.text : pal.selText }]}>{title}</Text>
      <View style={{ width: rowW, height: 22 * kk, marginTop: 4 }}>
        {sel ? (
          <Text
            key={sel.id}
            numberOfLines={1}
            onLayout={(e) => setTw({ id: sel.id, w: e.nativeEvent.layout.width })}
            style={[body(600), { position: 'absolute', left, top: 2, maxWidth: rowW, fontSize: 12.5, opacity: textW ? 1 : 0, color: pal.wine ? pal.text : C.text2 }]}
          >
            {sel.name[lang]}
          </Text>
        ) : (
          <Text numberOfLines={1} style={[body(600), { top: 2, fontSize: 12, textAlign: 'center', color: pal.muted }]}>{placeholder}</Text>
        )}
      </View>
      <View style={{ width: rowW, flexDirection: 'row' }}>
        {GLASSES.map((g, i) => {
          const on = i === idx;
          return (
            <Pressable
              key={g.id}
              onPress={() => onPick(on ? null : g.id)}
              accessibilityRole="button"
              accessibilityLabel={g.name[lang]}
              accessibilityState={{ selected: on }}
              style={({ pressed }) => ({ width: cell, height: 56 * kk, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
            >
              <MiniGlass shape={g} width={iconW} height={Math.round(iconW * 1.7)} ink={on ? pal.sel : pal.muted} />
              <LiquidView fill={on ? pal.sel : null} style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3 }} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Ikona skeniranja (okvir) s etiketom boce. */
export function ScanIcon({ size = 26, color = C.text }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 8 V4.5 Q3 3 4.5 3 H8 M16 3 H19.5 Q21 3 21 4.5 V8 M21 16 V19.5 Q21 21 19.5 21 H16 M8 21 H4.5 Q3 21 3 19.5 V16" stroke={color} strokeWidth={1.7} fill="none" strokeLinecap="round" />
      <Path d="M8.5 7.5 H15.5 V16.5 H8.5 Z" stroke={color} strokeWidth={1.3} fill="none" strokeLinejoin="round" />
      <Path d="M10.3 10.5 H13.7 M10.3 13 H13.7" stroke={color} strokeWidth={1.1} strokeLinecap="round" />
    </Svg>
  );
}

/** Sličica fotografije etikete. */
export function PhotoThumb({ id, width, height, radius = 8 }: { id?: string | null; width: number; height: number; radius?: number }) {
  const uri = usePhoto(id);
  return uri ? (
    <Image source={{ uri }} style={{ width, height, borderRadius: radius, backgroundColor: C.panel2 }} resizeMode="cover" accessibilityIgnoresInvertColors />
  ) : (
    <View style={{ width, height, borderRadius: radius, backgroundColor: C.panel2 }} />
  );
}

/** Vlastita fotografija u arhivi: dodir je otvori u punoj veličini (podatak slike se čita tek kad postoji). */
export function OwnPhoto({ id, width, height, onOpen }: { id: string; width: number; height: number; onOpen: (uri: string) => void }) {
  const uri = usePhoto(id);
  return (
    <Pressable onPress={() => uri && onOpen(uri)} accessibilityRole="button" accessibilityLabel="Etiketa">
      <PhotoThumb id={id} width={width} height={height} radius={8} />
    </Pressable>
  );
}

/** Logo Bâtonnage – lukovi vrtloga u obliku bačve i štap iznad. */
export function LogoMark({ size = 40, ink = C.text, accent = C.gold }: { size?: number; ink?: string; accent?: string }) {
  const rows: [number, number, number][] = [[31, 13, 200], [42, 18.5, 260], [53, 18.5, 320], [64, 13, 20]];
  const arcs = rows.map(([yc, rx, a0]) => {
    let d = '';
    for (let k = 0; k <= 40; k++) {
      const a = ((a0 + (300 * k) / 40) * Math.PI) / 180;
      d += (k ? ' L' : 'M') + (32 + rx * Math.cos(a)).toFixed(1) + ' ' + (yc + 3.8 * Math.sin(a)).toFixed(1);
    }
    return d;
  }).join(' ');
  return (
    <Svg width={size} height={size * 1.125} viewBox="0 0 64 72">
      <Path d="M32 7 V26" stroke={ink} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={32} cy={5} r={3.2} fill={ink} />
      <Path d={arcs} fill="none" stroke={accent} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

/** Lista pretplatnika: `emit` javi svima, `sub` prijavi i vrati odjavu. */
function hub<A extends unknown[]>() {
  const fs = new Set<(...a: A) => void>();
  return {
    emit: (...a: A) => fs.forEach((f) => f(...a)),
    sub: (f: (...a: A) => void) => {
      fs.add(f);
      return () => void fs.delete(f);
    },
  };
}
/** Kanal između stranica koje se listaju i onoga što ih prati (svjetlo i nazivi kategorija, traka lekcija). */
export type PosChannel = {
  /**
   * Položaj stranica dok se miču (npr. 1,4 = 40 % puta od 2. prema 3.); null: stale su. `auto`: klizanje je pokrenuo dodir,
   * a ne prst koji ih vuče.
   */
  emit: (p: number | null, auto?: boolean) => void;
  sub: (f: (p: number | null, auto?: boolean) => void) => () => void;
  /** Dodir na naziv: krug kategorija kreće odmah, i kad ga je prst upravo poslao drugamo. */
  go: (page: number) => void;
  onGo: (f: (page: number) => void) => () => void;
};
export function makePosChannel(): PosChannel {
  const at = hub<[p: number | null, auto?: boolean]>();
  const go = hub<[page: number]>();
  return { emit: at.emit, sub: at.sub, go: go.emit, onGo: go.sub };
}

// Je li prst na zaslonu (web): prati se na razini prozora – touchend/touchcancel tamo uvijek stignu. Dok prst stoji,
// Pager ne „lijepi” stranicu sam za najbližu (inače bi pri zastoju prsta usred puta skočila ispod njega). Ako se kraj
// dodira ipak izgubi, nakon FINGER_MAX ms se smatra da prsta više nema.
let fingers = 0;
let fingerAt = 0;
const FINGER_MAX = 2500;
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const down = (e: TouchEvent) => {
    fingers = e.touches.length;
    fingerAt = performance.now();
  };
  const up = (e: TouchEvent) => {
    fingers = e.touches.length;
  };
  window.addEventListener('touchstart', down, { passive: true, capture: true });
  window.addEventListener('touchend', up, { passive: true, capture: true });
  window.addEventListener('touchcancel', up, { passive: true, capture: true });
}
const fingerDown = () => fingers > 0 && performance.now() - fingerAt < FINGER_MAX;

/** Stranice koje se listaju prstom lijevo-desno: kategorije u krug (na webu ih vodi Ring) ili redom, od prve do zadnje. */
export function Pager({ grab, light, ...p }: RingProps & Pick<ScrollPagerProps, 'loop' | 'light'>) {
  return Platform.OS === 'web' && p.loop !== false ? <Ring {...p} grab={grab} /> : <ScrollPager {...p} light={light} />;
}

type ScrollPagerProps = Omit<RingProps, 'grab'> & {
  loop?: boolean;
  /** lagane stranice (tekst): slažu se brzo jedna za drugom, bez dugog čekanja na mirovanje */
  light?: boolean;
};
/**
 * Listanje samog preglednika (Akademija), a izvan weba i kategorije u krug: tada su na krajevima kopije prve i zadnje
 * stranice, a kad se stane na kopiju, tiho se skoči na pravu. Dodir prelazi ravno na odabranu stranicu.
 */
function ScrollPager({ width, index, onIndex, pages, pos, loop = true, eager = true, light = false }: ScrollPagerProps) {
  const n = pages.length;
  const off = loop ? 1 : 0; // u krugu su na krajevima kopije prve i zadnje stranice
  const ref = useRef<ScrollViewInstance>(null);
  const [heights, setHeights] = useState<number[]>([]);
  const paused = useContext(LiquidPause);
  // Mjesta (stranice i njihove kopije na krajevima kruga) koja su već složena. Odmah se složi samo trenutna
  // stranica (otvaranje je zato brzo), odmah zatim – jedna po jedna – njene susjedne, a ostale dok aplikacija
  // miruje. Jednom složena stranica ostaje.
  const [mounted, setMounted] = useState<number[]>([]);
  const born = useRef(0);
  useEffect(() => {
    born.current = performance.now();
  }, []);
  const total = loop ? n + 2 : n;
  useEffect(() => {
    const here = index + off;
    const near = [here, here + 1, here - 1].filter((k) => k >= 0 && k < total);
    // (u krugu: nakon povlačenja preko kraja tiho se skače na pravu zadnju / prvu stranicu – i ona je „susjedna”)
    if (loop && index === 0) near.push(n);
    if (loop && index === n - 1) near.push(1);
    const all = eager ? [...near, ...Array.from({ length: total }, (_, k) => k)] : near;
    const next = all.find((k) => !mounted.includes(k));
    if (next === undefined) return;
    if (next === here) {
      // trenutna je već na ekranu (složena u ovom iscrtavanju): samo je zapamti
      const id = setTimeout(() => setMounted((m) => (m.includes(next) ? m : [...m, next])), 0);
      return () => clearTimeout(id);
    }
    const isNear = near.includes(next);
    const add = () => setMounted((m) => (m.includes(next) ? m : [...m, next]));
    // Slaže se kad aplikacija miruje – ne dok je prst na zaslonu ili se sadržaj pomiče. Susjedne stranice
    // čekaju najviše 0,7 s (moraju biti spremne za sljedeće listanje), ostale do 4 s.
    // Lagane stranice (tekst) ne čekaju: susjedne su tu nakon najviše 0,25 s, sve ostale ubrzo za njima
    // (prvih pola sekunde ništa – tada stranica još ulazi na zaslon).
    if (light) {
      const settle = Math.max(0, 500 - (performance.now() - born.current));
      return whenIdle(add, settle + (isNear ? 30 : 120), settle + (isNear ? 250 : 900));
    }
    return whenIdle(add, isNear ? 120 : 400, isNear ? 700 : 4000);
  }, [index, off, loop, n, total, mounted, eager, light]);
  // Dodir na daleku stranicu (web): dok klizi, tražena (`real`) stoji odmah do trenutne (na mjestu `slot`), a prava susjeda
  // je skrivena – klizne se jedan korak i vide se samo stara i nova. Kad stane, tiho se prijeđe na njezino pravo mjesto
  // (izgled je isti). Pomiče se samo sadržaj stranice, a okvir koji je „magnetno” mjesto ostaje gdje jest: WebKit pamti
  // koje je mjesto po redu, pa bi se inače na tren našao na krivoj stranici.
  const swap = useRef<{ from: number; slot: number; real: number; undo: () => void } | null>(null);
  // Stranica koja pri listanju uđe u kadar, a još nije složena, složi se odmah – nikad ne klizi prazna
  // (inače bi se sadržaj pojavio tek kad listanje stane).
  const ensure = (ks0: number[]) =>
    setMounted((m) => {
      const sw = swap.current;
      const ks = sw ? ks0.map((k) => (k === sw.slot ? sw.real : k)) : ks0;
      const add = ks.filter((k) => k >= 0 && k < total && !m.includes(k));
      return add.length ? [...m, ...add] : m;
    });
  const shown = useRef(index);
  const busy = useRef(false);
  const lastX = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frame = useRef(0);
  const go = (slot: number, animated: boolean) => ref.current?.scrollTo({ x: slot * width, animated });
  const scroller = () => (Platform.OS === 'web' ? ((ref.current as unknown as { getScrollableNode?: () => HTMLElement | null } | null)?.getScrollableNode?.() ?? null) : null);
  // stvarni položaj (web): kad prst uleti u prijelaz na dodir, stranica ne mora biti tamo kamo je prijelaz krenuo
  const realX = (fallback: number) => {
    const el = scroller();
    return el && el.clientWidth > 0 ? el.scrollLeft : fallback;
  };
  const beside = (from: number, slot: number, real: number): boolean => {
    const kids = scroller()?.firstElementChild?.children;
    const a = kids?.[slot]?.firstElementChild as HTMLElement | null | undefined;
    const b = kids?.[real]?.firstElementChild as HTMLElement | null | undefined;
    if (!a || !b || a === b) return false;
    a.style.visibility = 'hidden';
    b.style.left = `${(slot - real) * width}px`;
    swap.current = {
      from,
      slot,
      real,
      undo: () => {
        a.style.visibility = '';
        b.style.left = '';
      },
    };
    return true;
  };
  // zamjena je gotova: stranica na svojem pravom mjestu, u istoj sličici u kojoj se tamo i odlista (true: bilo je zamjene)
  const unswap = (): boolean => {
    const sw = swap.current;
    if (!sw) return false;
    swap.current = null;
    sw.undo();
    if (Math.round(lastX.current / width) === sw.slot) {
      lastX.current = sw.real * width;
      go(sw.real, false);
    }
    return true;
  };
  // položaj u stranicama; između trenutne i daleke tražene razmjerno, kao da su susjedne
  const posAt = (f: number) => {
    const sw = swap.current;
    const t = sw ? (f - sw.from) / (sw.slot - sw.from) : -1;
    return sw && t >= 0 && t <= 1 ? sw.from + (sw.real - sw.from) * t : f;
  };
  // klizanje koje je pokrenuo dodir: kamo ide, koliko se najviše primaklo (kad se udalji od cilja, preuzeo ga je prst) i
  // koliko je puta moralo krenuti iznova
  const auto = useRef<{ slot: number; best: number; tries: number } | null>(null);
  // dodir dok prethodno listanje još traje: ono se prvo dovrši, pa odmah kreće ovo
  const queued = useRef<number | null>(null);
  const waitX = useRef(NaN);
  // gdje su stranice zadnji put stale (događaj listanja s tog mjesta ne znači novo listanje)
  const rest = useRef(NaN);

  // Visina koju stranice zauzimaju uvijek dolazi iz stvarnog položaja listanja, nikad iz odabrane stranice: između dviju
  // stranica je razmjerna položaju – dok prst vuče, dok stoji i dok se stranica sama dovršava ili vraća. Zato se štap za
  // listanje (BatonScroll) i sve ispod nikad ne trznu, nego se rastegnu ili skupe s prstom.
  // VAŽNO: sam okvir koji se lista (ScrollView, „magnetno” listanje) nikad ne mijenja veličinu dok se lista – na iPhoneu
  // bi to poremetilo samo listanje (21. 12.). Visok je kao najviša stranica, a razmjernu visinu dobiva omotač oko njega
  // koji višak obreže (izravno na elementu, bez ponovnog crtanja stranica pri svakom pomaku).
  const wrap = useRef<ViewInstance>(null);
  // visina samog okvira (web): najviša izmjerena stranica, mijenja se samo dok listanje miruje
  const tallestOf = (hs: number[]) => hs.reduce((m, h) => Math.max(m, h || 0), 0) || undefined;
  const [frameH, setFrameH] = useState<number | undefined>(undefined);
  const hRef = useRef(heights);
  const pageAt = (k: number) => (loop ? (k === 0 ? n - 1 : k === n + 1 ? 0 : k - 1) : k);
  const pageOf = (k: number) => pageAt(swap.current?.slot === k ? swap.current.real : k);
  const setLiveH = (h: number | undefined) => {
    if (Platform.OS !== 'web' || !h) return;
    const node = wrap.current as unknown as HTMLElement | null;
    if (node && node.style) node.style.height = `${h}px`;
  };
  const liveH = (f: number) => {
    const a = Math.max(0, Math.min(total - 1, Math.floor(f)));
    const b = Math.min(total - 1, a + 1);
    const ha = heights[pageOf(a)];
    const hb = heights[pageOf(b)];
    // (stranica koja još nije izmjerena ne mijenja visinu – kad se izmjeri, sljedeći pomak je uzme u obzir)
    if (!ha && !hb) return;
    setLiveH(ha && hb ? ha + (hb - ha) * Math.max(0, Math.min(1, f - a)) : ha || hb);
  };
  // (listanje u tijeku: visina samog okvira tada se ne mijenja)
  const moving = useRef(false);
  // i izvan listanja (nova izmjerena visina stranice, prvo slaganje) visina je ona stvarnog položaja; dok okvir još nije
  // postavljen na svoju stranicu, uzme se odabrana
  useLayoutEffect(() => {
    if (!width) return;
    const want = swap.current ? swap.current.slot : shown.current + off;
    const f = realX(want * width) / width;
    liveH(!busy.current && !moving.current && Math.abs(f - want) > 1.01 ? want : f);
  });
  useEffect(() => {
    hRef.current = heights;
    if (!moving.current && !busy.current) setFrameH(tallestOf(heights));
  }, [heights]);
  const later = (f: () => void, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(f, ms);
  };
  const settle = () => {
    // prst još stoji (usred puta): pričekaj da ga pusti
    if (fingerDown()) return later(settle, 140);
    // (zaslon je u međuvremenu skriven: položaj se ne može ni očitati ni promijeniti)
    const el = scroller();
    if (el && !el.clientWidth) return later(settle, 500);
    const x = realX(lastX.current);
    const a = auto.current;
    const goal = a ? a.slot : Math.round(x / width);
    if (Math.abs(x - goal * width) > 1) {
      // Još klizi: pričekaj. Stoji, a nije na stranici: pošalji je do kraja – preglednik zna prekinuti klizanje koje je
      // pokrenuo dodir (nakon tri uzaludna pokušaja prijeđe se bez klizanja).
      if (Math.abs(x - waitX.current) < 0.5) go(goal, !a || ++a.tries < 4);
      waitX.current = x;
      return later(settle, 100);
    }
    const next = queued.current;
    queued.current = null;
    auto.current = null;
    busy.current = false;
    moving.current = false;
    lastX.current = x;
    unswap();
    rest.current = lastX.current;
    const slot = Math.round(lastX.current / width);
    const real = pageAt(slot);
    if (next !== null && next !== real) {
      shown.current = real;
      slideTo(next);
      return;
    }
    setFrameH(tallestOf(hRef.current));
    // „magnetno”: uvijek stani točno na stranicu (na kopiji tiho skoči na pravu)
    if (loop && (slot === 0 || slot === n + 1)) {
      rest.current = (real + 1) * width;
      go(real + 1, false);
    } else if (Math.abs(lastX.current - slot * width) > 0.5) go(slot, true);
    if (real !== shown.current) {
      shown.current = real;
      onIndex(real);
    }
    pos?.emit(null);
  };
  // Klizanje na dodir. `wait`: raspored se upravo promijenio (zamjena, tihi skok, tek složena stranica) – preglednik tada u
  // sljedećoj sličici sam ponovno poravna stranicu i prekine klizanje koje je već krenulo, pa se kreće tek iza toga.
  const slide = (slot: number, wait: boolean) => {
    auto.current = { slot, best: Infinity, tries: 0 };
    busy.current = true;
    waitX.current = NaN;
    cancelAnimationFrame(frame.current);
    if (!wait) go(slot, true);
    else
      frame.current = requestAnimationFrame(() => {
        frame.current = requestAnimationFrame(() => go(slot, true));
      });
    later(settle, 150);
  };
  // Dodir (naziv kategorije, kotač): uvijek jedan glatki korak, u krugu najkraćim putem. Daleka stranica se zato pokaže
  // odmah do trenutne (vidi `beside`) – dugo klizanje preko više stranica u istom vremenu izgleda kao trzaj.
  const slideTo = (to: number) => {
    const x = realX((shown.current + off) * width);
    if (Math.abs(x - Math.round(x / width) * width) > 1) {
      // usred prethodnog listanja: do obližnje stranice samo skrene, inače se ono prvo dovrši
      if (!loop && !swap.current && Math.abs(to - x / width) < 2) {
        queued.current = null;
        shown.current = to;
        slide(to, false);
      } else {
        queued.current = to;
        if (!busy.current) later(settle, 140);
      }
      return;
    }
    // stoji: kreće se od stranice koja se stvarno vidi (prethodno listanje možda još nije zaključeno ili ni krenulo)
    queued.current = null;
    cancelAnimationFrame(frame.current);
    lastX.current = x;
    let wait = unswap();
    const at = Math.round(lastX.current / width);
    const from = pageAt(at);
    const here = from + off;
    let d = to - from;
    if (loop) {
      d = ((d % n) + n) % n;
      if (d > n / 2) d -= n;
    }
    shown.current = to;
    // (s kopije na kraju kruga tiho na pravu stranicu; ako je tražena baš ova, time se zaustavi i klizanje koje tek kreće)
    if (at !== here || !d) {
      wait = true;
      lastX.current = here * width;
      go(here, false);
    }
    if (!d) {
      auto.current = null;
      busy.current = false;
      later(settle, 60);
      return;
    }
    const dir = Math.sign(d);
    const real = to + off;
    let slot = here + dir; // u krugu može biti i kopija na kraju
    if (Math.abs(d) > 1) {
      wait = true;
      if (!beside(here, slot, real)) {
        slot = real;
        go(real - dir, false);
      }
    }
    slide(slot, wait || !mounted.includes(slot));
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
  }, []);
  // promjena izvana (dodir)
  useEffect(() => {
    if (!width) return;
    if (shown.current === index) queued.current = null;
    else slideTo(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, width, n]);
  useEffect(() => {
    if (!(width > 0)) return;
    // (nova širina: sve odmah na svoje mjesto)
    cancelAnimationFrame(frame.current);
    swap.current?.undo();
    swap.current = null;
    auto.current = null;
    go(shown.current + off, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    lastX.current = e.nativeEvent.contentOffset.x;
    // (zakašnjeli događaj nakon što su stranice već stale)
    if (!moving.current && Math.abs(lastX.current - rest.current) < 1) return;
    moving.current = true;
    holdLiquids(220);
    const f = lastX.current / width;
    ensure([Math.floor(f + 0.01), Math.ceil(f - 0.01)]);
    liveH(f);
    const a = auto.current;
    if (a) {
      const d = Math.abs(lastX.current - a.slot * width);
      if (d > a.best + width * 0.06) auto.current = null;
      else a.best = Math.min(a.best, d);
    }
    // bez kruga položaj se javlja i pri prijelazu na dodir (oznaka klizi kroz kategorije)
    if (!loop) pos?.emit(posAt(f), auto.current !== null || queued.current !== null);
    if (busy.current) {
      // stigla je: zaključi (dodir koji čeka kreće odmah)
      if (a && a.best <= 1) later(settle, queued.current !== null ? 0 : 80);
      return;
    }
    // dok se povlači prstom, svjetlo oko čaše prati točan položaj
    if (loop) pos?.emit(lastX.current / width - 1);
    later(settle, 140);
  };
  if (!width) return null;
  const slots = loop ? [n - 1, ...pages.map((_, i) => i), 0] : pages.map((_, i) => i);
  const isOn = (k: number) => k === index + off || mounted.includes(k);
  const WEB = Platform.OS === 'web';
  // (okvir koji se lista je na webu visok kao najviša izmjerena stranica; ta se visina mijenja samo dok listanje miruje –
  // ako se usred listanja tek složi viša stranica, okvir naraste kad listanje stane)
  return (
    <View ref={wrap} style={WEB ? { width, overflow: 'hidden' } : undefined}>
    <ScrollView
      ref={ref}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={16}
      // povlačenje mišem (računalo) ne smije označavati tekst
      // (flexGrow/flexShrink 0: ScrollView se inače rasteže i steže prema omotaču – a okvir mora zadržati svoju visinu)
      style={[{ width, height: WEB ? frameH : heights[index] || undefined }, WEB ? ({ userSelect: 'none', flexGrow: 0, flexShrink: 0 } as object) : null]}
      contentContainerStyle={{ alignItems: 'flex-start' }}
    >
      {slots.map((pi, k) => (
        <View
          key={k}
          style={{ width }}
          onLayout={
            loop && (k === 0 || k === n + 1)
              ? undefined
              : (e) => {
                  const h = Math.ceil(e.nativeEvent.layout.height);
                  setHeights((hs) => (hs[pi] === h ? hs : Object.assign([...hs], { [pi]: h })));
                }
          }
        >
          {/* tekuće animacije žive samo na stranici koja se gleda */}
          {isOn(k) ? <LiquidPause.Provider value={paused || k !== index + off}>{pages[pi]}</LiquidPause.Provider> : null}
        </View>
      ))}
    </ScrollView>
    </View>
  );
}

/** Ikone donje trake. */
// lukovi vrtloga iz loga, smanjeni za ikonu 24 × 24
const LOGO_ARCS = ([[10.6, 4.6, 200], [13.8, 6.4, 260], [17, 6.4, 320], [20.2, 4.6, 20]] as const)
  .map(([yc, rx, a0]) => {
    let d = '';
    for (let k = 0; k <= 24; k++) {
      const a = ((a0 + (300 * k) / 24) * Math.PI) / 180;
      d += (k ? ' L' : 'M') + (12 + rx * Math.cos(a)).toFixed(2) + ' ' + (yc + 1.35 * Math.sin(a)).toFixed(2);
    }
    return d;
  })
  .join(' ');

export function TabIcon({ name, color }: { name: string; color: string }) {
  const p = { stroke: color, strokeWidth: 1.6, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {name === 'index' ? <><Path d="M8 3h8l-1 7a3 3 0 0 1-6 0z" {...p} /><Path d="M12 13v6M8 21h8" {...p} /></> : null}
      {name === 'trazi' ? <><Circle cx={11} cy={11} r={7} {...p} /><Path d="M20 20l-3.5-3.5" {...p} /></> : null}
      {/* Podrum: ikona aplikacije – bâtonnage štap s vrtlogom (u crtama, kao ostale ikone) */}
      {name === 'podrum' ? <><Circle cx={12} cy={2.6} r={1.5} fill={color} /><Path d="M12 4.2 V9.2" {...p} /><Path d={LOGO_ARCS} {...p} /></> : null}
    </Svg>
  );
}

/** Vadičep (ikona postavki): drška u obliku slova T i spirala; pri otvaranju se dvaput zavrne, nagne i poskoči. */
export function Corkscrew({ size = 44, color = C.gold, open = false }: { size?: number; color?: string; open?: boolean }) {
  const k = useLit(open, 900);
  // dok su postavke otvorene, spirala se vrlo polako vrti
  const [spin, setSpin] = useState(0);
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      if (now - last < 50) return;
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      setSpin((v) => v + dt * 0.9);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [open]);
  // pri otvaranju se spirala uvrće (zrcali se dva puta) i cijeli vadičep se digne ~pola centimetra,
  // kao da izvlači čep; pri zatvaranju se vrati dolje
  const sx = Math.cos(k * Math.PI * 4 + (open ? spin : 0));
  const rise = -19 * (k * k * (3 - 2 * k));
  let d = 'M24 20';
  for (let i = 0; i < 8; i++) {
    const y = 20 + i * 3.3;
    d += ` Q${(24 + (i % 2 ? -7 : 7) * sx).toFixed(2)} ${(y + 1.65).toFixed(2)} 24 ${(y + 3.3).toFixed(2)}`;
  }
  return (
    <View style={{ transform: [{ translateY: rise }] }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Path d="M8 9 Q24 3 40 9" stroke={color} strokeWidth={4.5} strokeLinecap="round" fill="none" />
        <Path d="M24 8 V20" stroke={color} strokeWidth={3} strokeLinecap="round" />
        <Path d={d} stroke={color} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

/**
 * Riječ ispod vadičepa („Postavke”): vidi se dok su postavke zatvorene. Pri otvaranju se glatko povuče prema
 * vadičepu i nestane, a kad se postavke zatvore (i kapljica se povuče), polako se vrati.
 */
export function CorkLabel({ open, label, color = C.gold }: { open: boolean; label: string; color?: string }) {
  const [k] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    Animated.timing(k, { toValue: open ? 1 : 0, duration: open ? 280 : 460, delay: open ? 0 : 220, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, [open, k]);
  return (
    <Animated.View
      style={{
        height: k.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }),
        opacity: k.interpolate({ inputRange: [0, 0.65], outputRange: [1, 0], extrapolate: 'clamp' }),
        transform: [{ translateY: k.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }, { scale: k.interpolate({ inputRange: [0, 1], outputRange: [1, 0.82] }) }],
        overflow: 'hidden',
        alignItems: 'center',
      }}
    >
      <Text style={[body(700), { fontSize: 11, letterSpacing: 1.8, color }]}>{label.toUpperCase()}</Text>
    </Animated.View>
  );
}

// viseća kapljica: vrlo polako se rastegne i vrati (gusto kao med) – nikad ne padne
let hangCss = false;
function ensureHangCss() {
  if (hangCss || typeof document === 'undefined') return;
  hangCss = true;
  const st = document.createElement('style');
  st.textContent = '@keyframes bt-hang{0%,100%{transform:scale(1,1)}40%{transform:scale(.96,1.06)}65%{transform:scale(.985,1.025)}}';
  document.head.appendChild(st);
}

/** Duga, gusta kapljica: tanak vrat od vrha (vadičepa) i okrugla kap na dnu. */
function HangingDrop({ length, colour }: { length: number; colour: string }) {
  const W = 18;
  const cx = W / 2;
  const R = 5.4;
  const yb = length - R - 0.6;
  const n0 = 1.5; // vrat uz vadičep
  const n1 = 1.05; // najtanji dio vrata
  const d =
    `M${cx - n0} 0 C${cx - n0} ${length * 0.3} ${cx - n1} ${length * 0.42} ${cx - n1} ${length * 0.55}` +
    ` C${cx - n1} ${yb - R * 1.7} ${cx - R} ${yb - R * 1.05} ${cx - R} ${yb}` +
    ` A${R} ${R} 0 0 0 ${cx + R} ${yb}` +
    ` C${cx + R} ${yb - R * 1.05} ${cx + n1} ${yb - R * 1.7} ${cx + n1} ${length * 0.55}` +
    ` C${cx + n1} ${length * 0.42} ${cx + n0} ${length * 0.3} ${cx + n0} 0 Z`;
  const web = Platform.OS === 'web';
  if (web) ensureHangCss();
  return (
    <View style={[{ width: W, height: length }, web ? ({ transformOrigin: '50% 0', animation: 'bt-hang 4.2s ease-in-out infinite' } as object) : null]}>
      <Svg width={W} height={length} viewBox={`0 0 ${W} ${length}`}>
        <Defs>
          <LinearGradient id="bt-hang-g" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colour} stopOpacity={0.7} />
            <Stop offset="0.7" stopColor={colour} stopOpacity={0.92} />
            <Stop offset="1" stopColor={colour} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Path d={d} fill="url(#bt-hang-g)" />
        {/* odsjaj na kapi */}
        <Ellipse cx={cx - R * 0.38} cy={yb - R * 0.35} rx={1.3} ry={2} fill="rgba(255,250,238,.75)" />
      </Svg>
    </View>
  );
}

/**
 * Postavke „iscure” iz vadičepa: iz vrha vadičepa se izduži duga, gusta kapljica koja visi (nikad ne padne)
 * i dodiruje prvi redak, a redovi se jedan za drugim izliju (rastu iz točke ispod, lagano se zanjišu i smire).
 * `lift` = koliko kapljica seže iznad (do vrha vadičepa). Zatvaranje ide unatrag pa se sakrije.
 */
export function PourOut({ open, colour, lift = 0, children: kids }: { open: boolean; colour: string; lift?: number; children: React.ReactNode }) {
  const children = React.Children.toArray(kids);
  const n = children.length;
  const [k] = useState(() => new Animated.Value(open ? 1 : 0));
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useEffect(() => {
    Animated.timing(k, { toValue: open ? 1 : 0, duration: open ? 260 + n * 140 : 320, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(({ finished }) => {
      if (finished && !open) setShown(false);
    });
  }, [open, n, k]);
  if (!shown) return null;
  const step = 1 / (n + 1);
  const length = lift + 12;
  return (
    <View style={{ alignItems: 'center' }}>
      {/* kapljica iz vadičepa: izduži se odozgo i ostane visjeti; kap miruje tik iznad prvog retka, a kad se
          polako rastegne, dotakne ga */}
      <Animated.View
        pointerEvents="none"
        style={[
          { marginTop: -lift, marginBottom: 0, height: length, zIndex: 2, opacity: k.interpolate({ inputRange: [0, 0.08], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ scaleY: k.interpolate({ inputRange: [0, step * 1.4], outputRange: [0.04, 1], extrapolate: 'clamp' }) }] },
          Platform.OS === 'web' ? ({ transformOrigin: '50% 0' } as object) : null,
        ]}
      >
        <HangingDrop length={length} colour={colour} />
      </Animated.View>
      <View style={{ gap: 14, alignSelf: 'stretch', alignItems: 'center' }}>
        {children.map((c, i) => {
          const a = step * (i + 0.6);
          const b = Math.min(1, a + step * 1.6);
          return (
            <Animated.View
              key={i}
              style={{
                alignSelf: 'stretch',
                alignItems: 'center',
                opacity: k.interpolate({ inputRange: [a, b], outputRange: [0, 1], extrapolate: 'clamp' }),
                transform: [
                  { translateY: k.interpolate({ inputRange: [a, b], outputRange: [-18 - i * 8, 0], extrapolate: 'clamp' }) },
                  // kap se izduži pa razlije u redak
                  { scaleX: k.interpolate({ inputRange: [a, a + (b - a) * 0.5, b], outputRange: [0.15, 1.06, 1], extrapolate: 'clamp' }) },
                  { scaleY: k.interpolate({ inputRange: [a, a + (b - a) * 0.5, b], outputRange: [1.4, 0.94, 1], extrapolate: 'clamp' }) }
                ]
              }}
            >
              {c}
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}
