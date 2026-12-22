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

/**
 * Vodoravno listanje kategorija prstom, u krug (nakon Zaključnog opet Vidno, kao na kotaču).
 * Na krajevima su kopije prve i zadnje stranice; kad se stane na kopiju, tiho se skoči na pravu.
 * Dodir na kotač prelazi ravno na odabranu kategoriju (bez treptanja kroz one između).
 */
/** Kanal kojim listanje javlja trenutni položaj (npr. 1,4 = 40 % puta od 2. prema 3. kategoriji). */
export type PosChannel = { emit: (p: number | null) => void; sub: (f: (p: number | null) => void) => () => void };
export function makePosChannel(): PosChannel {
  const fs = new Set<(p: number | null) => void>();
  return {
    emit: (p) => fs.forEach((f) => f(p)),
    sub: (f) => {
      fs.add(f);
      return () => {
        fs.delete(f);
      };
    }
  };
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

export function Pager({ width, index, onIndex, pages, pos, loop = true, eager = true, light = false }: { width: number; index: number; onIndex: (i: number) => void; pages: React.ReactNode[]; pos?: PosChannel; loop?: boolean; /** ostale stranice složi unaprijed dok aplikacija miruje (inače tek kad im se priđe) */ eager?: boolean; /** lagane stranice (tekst): slažu se brzo jedna za drugom, bez dugog čekanja na mirovanje */ light?: boolean }) {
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
  // Stranica koja pri listanju uđe u kadar, a još nije složena, složi se odmah – nikad ne klizi prazna
  // (inače bi se sadržaj pojavio tek kad listanje stane).
  const ensure = (ks: number[]) =>
    setMounted((m) => {
      const add = ks.filter((k) => k >= 0 && k < total && !m.includes(k));
      return add.length ? [...m, ...add] : m;
    });
  const shown = useRef(index);
  const busy = useRef(false);
  const lastX = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const go = (slot: number, animated: boolean) => ref.current?.scrollTo({ x: slot * width, animated });
  // stvarni položaj (web): kad prst uleti u prijelaz na dodir, stranica ne mora biti tamo kamo je prijelaz krenuo
  const realX = (fallback: number) => {
    const node = (ref.current as unknown as { getScrollableNode?: () => unknown } | null)?.getScrollableNode?.();
    const x = node && typeof (node as { scrollLeft?: unknown }).scrollLeft === 'number' ? (node as { scrollLeft: number }).scrollLeft : null;
    return x ?? fallback;
  };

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
  const pageOf = (k: number) => (loop ? (k === 0 ? n - 1 : k === n + 1 ? 0 : k - 1) : k);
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
  // i izvan listanja (nova izmjerena visina stranice, prvo slaganje) visina je ona stvarnog položaja; dok okvir još nije
  // postavljen na svoju stranicu, uzme se odabrana
  useLayoutEffect(() => {
    if (!width) return;
    const want = shown.current + off;
    const f = realX(want * width) / width;
    liveH(Math.abs(f - want) > 1.01 ? want : f);
  });
  // (listanje u tijeku: visina samog okvira tada se ne mijenja)
  const moving = useRef(false);
  useEffect(() => {
    hRef.current = heights;
    if (!moving.current) setFrameH(tallestOf(heights));
  }, [heights]);
  const settle = () => {
    // prst još stoji (usred puta): pričekaj da ga pusti
    if (fingerDown()) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(settle, 140);
      return;
    }
    busy.current = false;
    moving.current = false;
    setFrameH(tallestOf(hRef.current));
    const slot = Math.round(lastX.current / width);
    const real = loop ? (((slot - 1) % n) + n) % n : Math.max(0, Math.min(n - 1, slot));
    // „magnetno”: uvijek stani točno na stranicu (na kopiji tiho skoči na pravu)
    if (loop && (slot === 0 || slot === n + 1)) go(real + 1, false);
    else if (Math.abs(lastX.current - slot * width) > 0.5) go(slot, true);
    if (real !== shown.current) {
      shown.current = real;
      onIndex(real);
    }
    pos?.emit(null);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  // promjena izvana (dodir na kotač): najkraćim putem, jedan glatki korak
  useEffect(() => {
    if (!width || shown.current === index) return;
    if (!loop) {
      // bez kruga: do susjedne glatko; do udaljenije tiho stani uz nju pa klizni jedan korak
      // (dugo klizanje preko više stranica u istom vremenu izgleda kao trzaj)
      const far = index - shown.current;
      shown.current = index;
      busy.current = true;
      if (Math.abs(far) > 1) {
        go(index - Math.sign(far), false);
        requestAnimationFrame(() => go(index, true));
      } else go(index, true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        lastX.current = realX(index * width);
        settle();
      }, 650);
      return;
    }
    const from = shown.current;
    let d = (((index - from) % n) + n) % n;
    if (d > n / 2) d -= n;
    shown.current = index;
    busy.current = true;
    const dir = d > 0 ? 1 : -1;
    // ako je cilj dalje od susjedne, tiho stani uz njega pa klizni jedan korak
    if (Math.abs(d) > 1) go(index + 1 - dir, false);
    else go(from + 1, false);
    const slot = Math.abs(d) > 1 ? index + 1 : from + 1 + dir; // može biti kopija na kraju
    requestAnimationFrame(() => go(slot, true));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      lastX.current = realX(slot * width);
      settle();
    }, 650);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, width, n]);
  useEffect(() => {
    if (width > 0) go(shown.current + off, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    lastX.current = e.nativeEvent.contentOffset.x;
    moving.current = true;
    holdLiquids(220);
    const f = lastX.current / width;
    ensure([Math.floor(f + 0.01), Math.ceil(f - 0.01)]);
    liveH(f);
    // bez kruga položaj se javlja i pri prijelazu na dodir (oznaka klizi kroz kategorije)
    if (!loop) pos?.emit(lastX.current / width);
    if (busy.current) return;
    // dok se povlači prstom, svjetlo oko čaše prati točan položaj
    if (loop) pos?.emit(lastX.current / width - 1);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(settle, 140);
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
