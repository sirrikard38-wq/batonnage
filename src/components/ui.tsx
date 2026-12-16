import React, { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, PressableProps, StyleProp, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { body, C, head, mix, Palette, paletteFor } from '../theme';
import { blob, useLiquidClock } from './liquid';
import { useColourFade } from './useColourFade';
import { useT } from '../i18n';

// Boja sučelja ovisi o vinu koje je otvoreno (wine = boja vina) i o tome koliko je
// dio zaslona daleko od kotača s čašom (d: 0 = uz kotač, 1 = najdalje).
type ToneVal = { wine: string | null; d: number };
const ToneCtx = createContext<ToneVal>({ wine: null, d: 0.5 });

/** Postavi boju vina i/ili udaljenost od kotača za sve unutra. */
export function Tone({ wine, d, children }: { wine?: string | null; d?: number; children: React.ReactNode }) {
  const parent = useContext(ToneCtx);
  const w = wine === undefined ? parent.wine : wine;
  const dd = d ?? parent.d;
  const v = useMemo(() => ({ wine: w, d: dd }), [w, dd]);
  return <ToneCtx.Provider value={v}>{children}</ToneCtx.Provider>;
}

/** Trenutna paleta (zlatna bez vina, inače u boji vina). */
export function usePal(): Palette {
  const t = useContext(ToneCtx);
  return paletteFor(t.wine, t.d);
}

/** Paleta za istu boju vina, ali na zadanoj udaljenosti od kotača. */
export function usePalAt(d: number): Palette {
  const t = useContext(ToneCtx);
  return paletteFor(t.wine, d);
}

/** Osnovne boje teme prevedi u boje trenutne palete (bijelo → slova, sivo → sporedno, zlatno → odabrano). */
export function tint(pal: Palette, color?: string): string {
  if (color === undefined || color === C.text || color === C.text2) return pal.text;
  if (color === C.muted) return pal.muted;
  if (color === C.gold) return pal.selText;
  return color;
}

type TP = TextProps & { size?: number; color?: string; w?: 400 | 500 | 600 | 700; center?: boolean; style?: StyleProp<TextStyle> };

/** Naslov (DM Serif Display). */
export function H({ size = 24, color, center, style, ...rest }: TP) {
  const pal = usePal();
  return <Text {...rest} style={[head, { fontSize: size, lineHeight: Math.round(size * 1.12), color: tint(pal, color), textAlign: center ? 'center' : undefined }, style]} />;
}

/** Običan tekst (Manrope). */
export function T({ size = 14, color, w = 400, center, style, ...rest }: TP) {
  const pal = usePal();
  return <Text {...rest} style={[body(w), { fontSize: size, lineHeight: Math.round(size * 1.45), color: tint(pal, color), textAlign: center ? 'center' : undefined }, style]} />;
}

/** Mala oznaka velikim slovima. */
export function Label({ children, color, style }: { children: React.ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  const pal = usePal();
  // izvan vina oznake su zlatne, uz vino su slova u boji vina
  const c = color !== undefined ? tint(pal, color) : pal.wine ? pal.text : pal.selText;
  return <Text style={[body(700), { fontSize: 11, letterSpacing: 1.8, color: c }, style]}>{children}</Text>;
}

/** Glatko „paljenje” 0 → 1 (i gašenje) čim se stanje promijeni; vraća trenutnu jačinu. */
export function useLit(on: boolean, ms = 300): number {
  const [k, setK] = useState(on ? 1 : 0);
  const cur = useRef(k);
  useEffect(() => {
    cur.current = k;
  });
  useEffect(() => {
    const from = cur.current;
    const to = on ? 1 : 0;
    if (from === to) return;
    let raf = 0;
    let start = 0;
    const step = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - t, 3);
      setK(from + (to - from) * e);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [on, ms]);
  return k;
}

const alphaHex = (a: number) => Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');

type Drip = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number };

/**
 * Kapljice s gumba. Svaki novi `fire` pusti jedan nalet:
 * - 'drip': 2–3 kapljice kapnu s donjeg ruba,
 * - 'splash': nasumičan broj (2–7) i smjer – iskaču odozgo, slijeva, zdesna ili kapnu odozdo.
 */
function useDrip(fire: number, w: number, h: number, mode: 'drip' | 'splash'): Drip[] {
  const [drops, setDrops] = useState<Drip[]>([]);
  const done = useRef(fire);
  useEffect(() => {
    if (fire === done.current || !w) return;
    done.current = fire;
    const R = Math.random;
    let list: Drip[];
    if (mode === 'drip') {
      list = Array.from({ length: R() < 0.5 ? 2 : 3 }, (_, i) => ({ x: w * (0.3 + R() * 0.4), y: h - 2, vx: (R() - 0.5) * 16, vy: 15 + R() * 40, r: 1.4 + R(), age: -i * 0.09, life: 0.6 }));
    } else {
      list = Array.from({ length: 2 + Math.floor(R() * 6) }, (_, i) => {
        const side = Math.floor(R() * 4); // 0 gore, 1 desno, 2 dolje, 3 lijevo
        const base = { r: 1.4 + R() * 1.6, age: -i * (0.03 + R() * 0.05), life: 0.55 + R() * 0.3 };
        if (side === 0) return { ...base, x: w * (0.15 + R() * 0.7), y: 1, vx: (R() - 0.5) * 90, vy: -(70 + R() * 130) };
        if (side === 1) return { ...base, x: w - 4, y: h * (0.25 + R() * 0.5), vx: 40 + R() * 110, vy: -(20 + R() * 110) };
        if (side === 3) return { ...base, x: 4, y: h * (0.25 + R() * 0.5), vx: -(40 + R() * 110), vy: -(20 + R() * 110) };
        return { ...base, x: w * (0.2 + R() * 0.6), y: h - 2, vx: (R() - 0.5) * 30, vy: 10 + R() * 50 };
      });
    }
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016;
      last = now;
      list = list
        .map((d) => (d.age < 0 ? { ...d, age: d.age + dt } : { ...d, vy: d.vy + 500 * dt, x: d.x + d.vx * dt, y: d.y + d.vy * dt, age: d.age + dt }))
        .filter((d) => d.age < d.life);
      setDrops(list);
      if (list.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      setDrops([]);
    };
  }, [fire, w, h, mode]);
  return drops;
}

/**
 * Šanse za kapljice i mjehuriće ovise o razini u analizi (Početnik / Amater / Profesionalac).
 * Izvan analize nema pravila pa vrijedi zadano (odgovori 15 %, gumbi prema `drip`).
 */
export type DripPolicy = { drop: number; bubble: number };
const DripCtx = createContext<DripPolicy | null>(null);
/** Dio ekrana bez ispune: neodabrane oznake su samo obrub i tekst (npr. Traži kad se isključe okviri). */
export const PlainCtx = createContext(false);
/** Je li ovaj dio bez ispune okvira. */
export const usePlain = () => useContext(PlainCtx);
/** Obrub okvira bez ispune: malo svjetliji, da se okvir vidi preko pozadine. */
export const PLAIN_LINE = 'rgba(244,230,206,0.32)';
export const DripPolicyProvider = DripCtx.Provider;
type Fx = 'drip' | 'bubble' | null;
function roll(p: DripPolicy): Fx {
  const r = Math.random();
  return r < p.drop ? 'drip' : r < p.drop + p.bubble ? 'bubble' : null;
}

type Bubble = { x: number; y: number; vx: number; vy: number; r: number; age: number; life: number; ph: number };

/** Mjehurići: izađu oko gumba, malo lebde i puknu (zadnji dio života: napuhnu se, rub se raspe u kapljice). */
function useBubbles(fire: number, w: number, h: number): Bubble[] {
  const [list, setList] = useState<Bubble[]>([]);
  const done = useRef(fire);
  useEffect(() => {
    if (fire === done.current || !w) return;
    done.current = fire;
    const R = Math.random;
    let bs: Bubble[] = Array.from({ length: 3 + Math.floor(R() * 4) }, (_, i) => {
      const side = Math.floor(R() * 3); // 0 gore, 1 lijevo, 2 desno
      const x = side === 0 ? w * (0.1 + R() * 0.8) : side === 1 ? -2 : w + 2;
      const y = side === 0 ? -2 : h * (0.2 + R() * 0.6);
      return { x, y, vx: side === 1 ? -(8 + R() * 18) : side === 2 ? 8 + R() * 18 : (R() - 0.5) * 20, vy: -(18 + R() * 30), r: 4 + R() * 5.5, age: -i * (0.05 + R() * 0.08), life: 0.9 + R() * 0.6, ph: R() * 6 };
    });
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016;
      last = now;
      bs = bs.map((b) => (b.age < 0 ? { ...b, age: b.age + dt } : { ...b, x: b.x + (b.vx + Math.sin(b.ph + b.age * 9) * 14) * dt, y: b.y + b.vy * dt, vx: b.vx * (1 - 1.5 * dt), age: b.age + dt })).filter((b) => b.age < b.life);
      setList(bs);
      if (bs.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      setList([]);
    };
  }, [fire, w, h]);
  return list;
}

function BubbleLayer({ w, h, bubbles, colour }: { w: number; h: number; bubbles: Bubble[]; colour: string }) {
  if (!bubbles.length) return null;
  const rim = mix(colour, '#FFFFFF', 0.55);
  return (
    <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      {bubbles.map((b, i) => {
        if (b.age < 0) return null;
        const pop = Math.max(0, (b.age / b.life - 0.78) / 0.22); // 0 → 1 dok puca
        const r = b.r * (1 + pop * 0.45);
        return (
          <G key={i} opacity={1 - pop}>
            <Circle cx={b.x} cy={b.y} r={r} fill={colour} fillOpacity={0.12 * (1 - pop)} stroke={rim} strokeOpacity={0.9} strokeWidth={1.2} strokeDasharray={pop > 0 ? `${2 + (1 - pop) * 6} ${2 + pop * 6}` : undefined} />
            {pop === 0 ? <Circle cx={b.x - r * 0.35} cy={b.y - r * 0.38} r={r * 0.22} fill="#FFFFFF" fillOpacity={0.7} /> : null}
            {pop > 0
              ? [0, 1, 2, 3, 4, 5].map((k) => {
                  const a = (k / 6) * Math.PI * 2 + b.ph;
                  const r0 = r + 1 + pop * 3;
                  const r1 = r0 + 2 + pop * 3;
                  return <Line key={k} x1={b.x + Math.cos(a) * r0} y1={b.y + Math.sin(a) * r0} x2={b.x + Math.cos(a) * r1} y2={b.y + Math.sin(a) * r1} stroke={rim} strokeWidth={1.1} strokeLinecap="round" />;
                })
              : null}
          </G>
        );
      })}
    </Svg>
  );
}

/** Kapljice ili mjehurići bilo gdje (npr. na razinama u analizi): crta se preko elementa veličine w × h. */
export function FxLayer({ fire, kind, w, h, colour }: { fire: number; kind: 'drip' | 'bubble'; w: number; h: number; colour: string }) {
  const drops = useDrip(kind === 'drip' ? fire : 0, w, h, 'splash');
  const bubbles = useBubbles(kind === 'bubble' ? fire : 0, w, h);
  if (!w) return null;
  return (
    <>
      {drops.length ? (
        <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
          {drops.map((d, i) => (d.age < 0 ? null : <Circle key={i} cx={d.x} cy={d.y} r={d.r * (1 - (d.age / d.life) * 0.4)} fill={colour} fillOpacity={Math.max(0, 1 - d.age / d.life)} />))}
        </Svg>
      ) : null}
      <BubbleLayer w={w} h={h} bubbles={bubbles} colour={colour} />
    </>
  );
}

/** Sam valoviti obris – jedini dio koji se osvježava ~20 puta u sekundi (gumb oko njega se ne crta ispočetka). */
const LiquidShape = React.memo(function LiquidShape({ w, h, k, fill, seed, boost = 1 }: { w: number; h: number; k: number; fill: string; seed: number; boost?: number }) {
  const t = useLiquidClock(k > 0) + seed;
  if (k <= 0) return null;
  if (h > w * 1.2) {
    // uspravni oblik (npr. traka boje vina): isti tekući obris, okrenut za 90°
    return (
      <G transform={`translate(${w} 0) rotate(90)`}>
        <Path d={blob(-0.5, h + 0.5, -0.5, w + 0.5, t, 0.6 * boost * Math.min(1, w / 24), 0, (w < 16 ? 0.06 : 0.03) * boost)} fill={fill} fillOpacity={k} />
      </G>
    );
  }
  // mali oblici (točkice, tanke trake) valovitost dobivaju razmjerno svojoj visini
  return <Path d={blob(-0.5, w + 0.5, -0.5, h + 0.5, t, 0.6 * boost * Math.min(1, h / 24), 0, (h < 16 ? 0.06 : 0.03) * boost)} fill={fill} fillOpacity={k} />;
});

/** Tekuća ispuna gumba (valoviti rub koji diše) i kapljice; crta se iza natpisa. */
function LiquidFill({ w, h, k, fill, seed, drops, boost }: { w: number; h: number; k: number; fill: string; seed: number; drops: Drip[]; boost?: number }) {
  if (k <= 0 && !drops.length) return null;
  return (
    <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <LiquidShape w={w} h={h} k={k} fill={fill} seed={seed} boost={boost} />
      {drops.map((d, i) => (d.age < 0 ? null : <Circle key={i} cx={d.x} cy={d.y} r={d.r * (1 - (d.age / d.life) * 0.4)} fill={fill} fillOpacity={Math.max(0, 1 - d.age / d.life)} />))}
    </Svg>
  );
}

/** Bilo koji ispunjeni oblik (značka, traka, točkica) kao tekućina; bez `fill` je obična prazna podloga. */
export function LiquidView({ fill, style, children }: { fill?: string | null; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const [sz, setSz] = useState<{ w: number; h: number } | null>(null);
  const seed = useSeed();
  return (
    <View
      style={style}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSz((s) => (s && s.w === w && s.h === h ? s : { w, h }));
      }}
    >
      {sz && fill ? <LiquidFill w={sz.w} h={sz.h} k={1} fill={fill} seed={seed} drops={NO_DROPS} /> : null}
      {children}
    </View>
  );
}

const NO_DROPS: Drip[] = [];

const useSeed = () => {
  const id = useId();
  return useMemo(() => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 17, [id]);
};

// natpis gumba uvijek u jednom redu (Safari je znao prelomiti zadnje slovo, npr. „Maglićast / o”)
const NOWRAP = (Platform.OS === 'web' ? { whiteSpace: 'nowrap' } : {}) as unknown as TextStyle;

type ChipProps = {
  label: string;
  on?: boolean;
  onPress?: () => void;
  small?: boolean;
  dashed?: boolean;
  accessibilityLabel?: string;
  ref?: React.Ref<React.ComponentRef<typeof View>>;
  /** Dio kliznog izbora (SlideChips): ispunu, sjaj i tamna slova crta skupina, a sam gumb izgleda neodabrano. */
  slid?: boolean;
  /** Javi kad se promijeni veličina (ili položaj) gumba. */
  onSize?: (l: { x: number; y: number; width: number; height: number }) => void;
};

// Web: širinu gumba drži nevidljivi podebljani natpis iz CSS-a (odabir ne mijenja veličinu gumba ni pomiče redak),
// pa gumbu treba samo jedan natpis. Kad se učitaju fontovi, veličine se izmjere iznova.
let chipCss = false;
function ensureChipCss() {
  if (chipCss || typeof document === 'undefined') return;
  chipCss = true;
  const st = document.createElement('style');
  st.textContent = '[data-bold]::after{content:attr(data-bold);display:block;font-weight:700;height:0;visibility:hidden;overflow:hidden;pointer-events:none;user-select:none}';
  document.head.appendChild(st);
}
let fontsTick = 0;
const fontSubs = new Set<() => void>();
let fontsWatched = false;
function watchFonts(f: () => void) {
  fontSubs.add(f);
  if (!fontsWatched && typeof document !== 'undefined' && document.fonts) {
    fontsWatched = true;
    const bump = () => {
      fontsTick++;
      fontSubs.forEach((g) => g());
    };
    document.fonts.addEventListener?.('loadingdone', bump);
    void document.fonts.ready.then(bump);
  }
  return () => void fontSubs.delete(f);
}
/** Raste svaki put kad se učita neki font (tada se širine natpisa mijenjaju). */
export const useFontsTick = () => useSyncExternalStore(watchFonts, () => fontsTick, () => 0);

const WEB = Platform.OS === 'web';

export function Chip({ label, on, onPress, small, dashed, accessibilityLabel, ref, slid, onSize }: ChipProps) {
  const pal = usePal();
  // ispuna, rub, sjaj i boja slova pale se zajedno od trenutka dodira – glatko, kao svjetlo (0,5 s)
  const lit = !!on && !slid;
  const k = useLit(lit, 500);
  // kad se zbog kontrasta promijeni boja slova na odabranom (npr. pri promjeni boje vina), i to se glatko pretopi
  const ink = useColourFade(pal.ink, 500);
  const offText = pal.wine ? pal.text : C.text2;
  const plain = useContext(PlainCtx);
  const offLine = plain ? (dashed ? 'rgba(244,230,206,0.4)' : PLAIN_LINE) : dashed ? C.dim : C.chipLine;
  // odabrano je „tekuće”: lagano valoviti rub i disanje (blaže od Škole vina)
  const [sz, setSz] = useState<{ w: number; h: number } | null>(null);
  const seed = useSeed();
  // pri odabiru kapne par kapljica (15 % šanse; u analizi prema razini, Profesionalac ponekad dobije mjehuriće)
  const policy = useContext(DripCtx);
  const [fire, setFire] = useState(0);
  const [bfire, setBfire] = useState(0);
  const drops = useDrip(fire, sz ? sz.w : 0, sz ? sz.h : 0, 'drip');
  const bubbles = useBubbles(bfire, sz ? sz.w : 0, sz ? sz.h : 0);
  const liquid = !!sz;
  // Web: veličina gumba mjeri se samo kad treba (odabran je ili iz njega kaplje), ne za svaki gumb na stranici –
  // stotinu neodabranih odgovora tako ne košta ništa.
  const own = useRef<React.ComponentRef<typeof View> | null>(null);
  const fonts = useFontsTick();
  const measure = useCallback(() => {
    const el = own.current as unknown as HTMLElement | null;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (w && h) setSz((q) => (q && q.w === w && q.h === h ? q : { w, h }));
  }, []);
  const needs = lit || fire > 0 || bfire > 0;
  useLayoutEffect(() => {
    // mjerenje rasporeda prije iscrtavanja (ispuna mora odmah biti točne veličine)
    if (WEB && needs) measure();
  }, [needs, label, small, fonts, measure]);
  if (WEB) ensureChipCss();
  return (
    <Pressable
      ref={(el) => {
        own.current = el;
        if (typeof ref === 'function') ref(el);
        else if (ref) (ref as { current: React.ComponentRef<typeof View> | null }).current = el;
      }}
      onPress={() => {
        if (on === false && !dashed) {
          const fx = policy ? roll(policy) : Math.random() < 0.15 ? 'drip' : null;
          if (fx && WEB) measure();
          if (fx === 'drip') setFire((f) => f + 1);
          else if (fx === 'bubble') setBfire((f) => f + 1);
        }
        onPress?.();
      }}
      onLayout={
        WEB
          ? undefined
          : (e) => {
              const { width: w, height: h } = e.nativeEvent.layout;
              setSz((q) => (q && q.w === w && q.h === h ? q : { w, h }));
              onSize?.(e.nativeEvent.layout);
            }
      }
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      accessibilityLabel={accessibilityLabel || label}
      {...({ dataSet: k > 0.5 ? { solid: '1' } : {} } as object)}
      style={({ pressed }) => ({
        minHeight: small ? 34 : 40,
        paddingHorizontal: small ? 11 : 12,
        borderRadius: 999,
        borderWidth: 1,
        borderStyle: dashed ? 'dashed' : 'solid',
        borderColor: !liquid ? (k >= 1 ? pal.sel : mix(offLine, pal.sel, k)) : k <= 0 ? offLine : offLine + alphaHex(1 - k),
        // neodabrani odgovor ima tamnu prozirnu podlogu, da se slova čitaju i preko žive pozadine (bez ispune: samo obrub)
        backgroundColor: !liquid && k > 0 ? pal.sel + alphaHex(k) : plain ? 'transparent' : 'rgba(16,8,14,0.6)',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
        zIndex: drops.length || bubbles.length ? 2 : 0,
        ...(k > 0 ? { shadowColor: pal.sel, shadowOpacity: 0.35 * k, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } } : null)
      })}
    >
      {/* rub gumba je 1 px – ispuna počinje na vanjskom rubu */}
      {liquid && (k > 0 || drops.length || bubbles.length) ? <View pointerEvents="none" style={{ position: 'absolute', left: -1, top: -1 }}><LiquidFill w={sz.w} h={sz.h} k={k} fill={pal.sel} seed={seed} drops={drops} /><BubbleLayer w={sz.w} h={sz.h} bubbles={bubbles} colour={pal.sel} /></View> : null}
      {WEB ? (
        <Text {...({ dataSet: { bold: label } } as object)} style={[body(lit ? 700 : 500), { textAlign: 'center', fontSize: small ? 12 : 14, color: k >= 1 ? ink : mix(offText, ink, k) }, NOWRAP]}>{label}</Text>
      ) : (
        // širinu uvijek drži podebljani (nevidljivi) natpis – odabir ne mijenja veličinu gumba ni pomiče redak
        <View>
          <Text style={[body(700), { fontSize: small ? 12 : 14, opacity: 0 }, NOWRAP]} accessibilityElementsHidden importantForAccessibility="no" aria-hidden>{label}</Text>
          <Text style={[body(lit ? 700 : 500), { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: small ? 12 : 14, color: k >= 1 ? ink : mix(offText, ink, k) }, NOWRAP]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

type Box = { x: number; y: number; w: number; h: number };
type Track = { rows: { y: number; h: number; left: number; right: number; t0: number; first: number; last: number }[]; s: number[]; e: number[] };

/**
 * Put kojim tekućina klizi kroz odgovore: redovi se nižu jedan iza drugog u jednu „traku”, pa tekućina
 * na kraju retka isteče i nastavi s početka sljedećeg – redom kroz sve odgovore između.
 */
function trackOf(boxes: Box[], join: number): Track {
  const rows: Track['rows'] = [];
  const rowOf: number[] = [];
  boxes.forEach((b, i) => {
    let r = rows[rows.length - 1];
    if (!r || Math.abs(b.y - r.y) > b.h / 2) {
      r = { y: b.y, h: b.h, left: b.x, right: b.x + b.w, t0: 0, first: i, last: i };
      rows.push(r);
    } else {
      r.left = Math.min(r.left, b.x);
      r.right = Math.max(r.right, b.x + b.w);
      r.last = i;
    }
    rowOf[i] = rows.length - 1;
  });
  let t = 0;
  for (const r of rows) {
    r.t0 = t;
    t += r.right - r.left + join;
  }
  const s: number[] = [];
  const e: number[] = [];
  boxes.forEach((b, i) => {
    const r = rows[rowOf[i]];
    s[i] = r.t0 + (b.x - r.left);
    e[i] = s[i] + b.w;
  });
  return { rows, s, e };
}

const sameBoxes = (a: Box[], b: Box[]) => a.length === b.length && a.every((q, i) => q.x === b[i].x && q.y === b[i].y && q.w === b[i].w && q.h === b[i].h);
const spring = (x0: number, v: number, to: number, k: number, c: number, dt: number): [number, number] => {
  const nv = v + (k * (to - x0) - c * v) * dt;
  return [x0 + nv * dt, nv];
};
// prednji rub tekućine je brži, stražnji kasni – pa se u pokretu malo rastegne (kao u Školi vina)
const LEAD = [700, 36] as const;
const TRAIL = [220, 22] as const;
const REST = [300, 14] as const;

/** Sami oblici tekućine kliznog izbora: lagano se njišu po zajedničkom satu (osvježavaju se samo oni). */
const SlideBlobs = React.memo(function SlideBlobs({ segs, k, fill, speed, stretch, lead, seed }: { segs: { x: number; y: number; w: number; h: number; row: number }[]; k: number; fill: string; speed: number; stretch: number; lead: number; seed: number }) {
  const t = useLiquidClock(k > 0) + seed;
  return (
    <>
      {segs.map((g) => {
        // uzak ostatak (istječe iz retka ili tek ulazi) se stisne u kap; rastegnuta tekućina se malo stanji
        const hh = (g.w >= g.h ? g.h : g.h * (0.45 + 0.55 * (g.w / g.h))) - Math.min(4, stretch * 0.1);
        const top = g.y + (g.h - hh) / 2;
        const amp = 0.6 * Math.min(1, g.h / 24) + Math.min(1.8, speed / 280);
        return <Path key={g.row} d={blob(g.x - 0.5, g.x + g.w + 0.5, top - 0.5, top + hh + 0.5, t, amp, lead, g.h < 16 ? 0.06 : 0.03)} fill={fill} fillOpacity={k} />;
      })}
    </>
  );
});

/**
 * Tekućina kliznog izbora: jedna zlatna ispuna koja od starog odgovora klizne do novog (kroz sve između),
 * sa sjajem i tamnim slovima preko nje. Kad ništa nije odabrano, izblijedi; kad se odabere prvi put, upali se.
 */
function SlideLiquid({ boxes, index, layoutKey, labels, small, join }: { boxes: Box[]; index: number; layoutKey: string; labels: string[]; small?: boolean; join: number }) {
  const pal = usePal();
  const ink = useColourFade(pal.ink, 500);
  const k = useLit(index >= 0, 500);
  const seed = useSeed();
  const track = useMemo(() => (boxes.length && boxes.length === labels.length ? trackOf(boxes, join) : null), [boxes, labels.length, join]);
  // sličica klizanja (postavlja je samo petlja animacije); `to` je odgovor prema kojem klizi
  const [anim, setAnim] = useState<{ L: number; R: number; v: number; tw: number; to: number; key: string; done: boolean } | null>(null);
  // odabir prije zadnje promjene: odatle tekućina kreće (pri novom rasporedu odgovora nema klizanja)
  const [sel, setSel] = useState({ idx: index, from: index, key: layoutKey });
  if (sel.idx !== index || sel.key !== layoutKey) setSel({ idx: index, from: sel.key === layoutKey ? sel.idx : index, key: layoutKey });
  const st = useRef({ at: -1, L: NaN, R: NaN, vL: 0, vR: 0, idx: -1, key: '', moving: false });
  const latest = useRef(track);
  useEffect(() => {
    latest.current = track;
  });

  // odabran je drugi odgovor: tekućina klizne do njega (prvi odabir i promjena rasporeda samo je postave)
  useEffect(() => {
    const s = st.current;
    const T = latest.current;
    const prev = s.idx;
    const sameLayout = s.key === layoutKey;
    s.idx = index;
    s.key = layoutKey;
    if (index < 0 || !T) return;
    if (prev < 0 || !sameLayout || Number.isNaN(s.L)) {
      s.at = index;
      s.L = T.s[index];
      s.R = T.e[index];
      s.vL = s.vR = 0;
      return;
    }
    const from = s.at;
    const ms = Math.min(620, 240 + 70 * Math.abs(index - from));
    let raf = 0;
    let start = 0;
    let last = 0;
    s.moving = true;
    const step = (now: number) => {
      const Tn = latest.current;
      if (!Tn) return;
      if (!start) start = now;
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016;
      last = now;
      const u = Math.min(1, (now - start) / ms);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      s.at = from + (index - from) * ease;
      const n = Tn.s.length;
      const i0 = Math.max(0, Math.min(n - 1, Math.floor(s.at)));
      const i1 = Math.min(n - 1, i0 + 1);
      const f = s.at - i0;
      const tL = Tn.s[i0] + (Tn.s[i1] - Tn.s[i0]) * f;
      const tR = Tn.e[i0] + (Tn.e[i1] - Tn.e[i0]) * f;
      const gap = (tL + tR) / 2 - (s.L + s.R) / 2;
      const dir = Math.abs(gap) < 0.5 ? 0 : Math.sign(gap);
      const pl = dir < 0 ? LEAD : dir > 0 ? TRAIL : REST;
      const pr = dir > 0 ? LEAD : dir < 0 ? TRAIL : REST;
      [s.L, s.vL] = spring(s.L, s.vL, tL, pl[0], pl[1], dt);
      [s.R, s.vR] = spring(s.R, s.vR, tR, pr[0], pr[1], dt);
      if (s.R - s.L < 14) {
        const m = (s.L + s.R) / 2;
        s.L = m - 7;
        s.R = m + 7;
      }
      const done = u >= 1 && Math.abs(s.vL) + Math.abs(s.vR) < 3 && Math.abs(tL - s.L) + Math.abs(tR - s.R) < 0.4;
      if (done) {
        s.at = index;
        s.L = tL;
        s.R = tR;
        s.vL = s.vR = 0;
        s.moving = false;
      }
      setAnim({ L: s.L, R: s.R, v: (s.vL + s.vR) / 2, tw: tR - tL, to: index, key: layoutKey, done });
      if (!done) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      s.moving = false;
    };
  }, [index, layoutKey]);

  // raspored se promijenio dok tekućina miruje (prelom reda, učitan font, prvi izmjereni položaji): prati ga
  useEffect(() => {
    const s = st.current;
    if (!track || s.idx < 0 || s.idx >= track.s.length || s.moving) return;
    s.at = s.idx;
    s.L = track.s[s.idx];
    s.R = track.e[s.idx];
    s.vL = s.vR = 0;
  }, [track]);

  if (!track || k <= 0) return null;
  // gdje je tekućina u ovoj sličici: usred klizanja, na starom mjestu (sličicu prije nego klizanje krene) ili u mirovanju
  const rest = (i: number) => (i >= 0 && i < track.s.length ? { L: track.s[i], R: track.e[i], v: 0, tw: track.e[i] - track.s[i] } : null);
  const sliding = anim && anim.key === layoutKey && anim.to === index && !anim.done ? anim : null;
  const pending = !sliding && index >= 0 && sel.from >= 0 && sel.from !== index && !(anim && anim.key === layoutKey && anim.to === index);
  const fr = sliding || (pending ? (anim && anim.key === layoutKey && anim.to === sel.from && !anim.done ? anim : rest(sel.from)) : rest(index >= 0 ? index : sel.from));
  if (!fr) return null;
  const speed = Math.abs(fr.v);
  const stretch = Math.max(0, fr.R - fr.L - fr.tw);
  const lead = Math.max(-0.2, Math.min(0.2, fr.v / 2600));
  // dio tekućine u svakom retku (dok prelazi iz retka u redak, vidi se u oba)
  const segs: { x: number; y: number; w: number; h: number; row: number }[] = [];
  track.rows.forEach((r, row) => {
    const a = Math.max(fr.L, r.t0);
    const b = Math.min(fr.R, r.t0 + (r.right - r.left));
    if (b - a >= 3) segs.push({ x: r.left + (a - r.t0), y: r.y, w: b - a, h: r.h, row });
  });
  const W = Math.max(...track.rows.map((r) => r.right));
  const HH = Math.max(...track.rows.map((r) => r.y + r.h));
  return (
    <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no" style={{ position: 'absolute', left: 0, top: 0, zIndex: 3 }}>
      {segs.map((g) => (
        <View key={'g' + g.row} style={{ position: 'absolute', left: g.x, top: g.y, width: g.w, height: g.h, borderRadius: g.h / 2, shadowColor: pal.sel, shadowOpacity: 0.35 * k, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }} />
      ))}
      <Svg pointerEvents="none" width={W} height={HH} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <SlideBlobs segs={segs} k={k} fill={pal.sel} speed={speed} stretch={stretch} lead={lead} seed={seed} />
      </Svg>
      {/* slova preko tekućine su tamna (drugi sloj natpisa, odrezan na tekućinu) */}
      {segs.map((g) => {
        const r = track.rows[g.row];
        return (
          <View key={'t' + g.row} {...({ dataSet: { solid: '1' } } as object)} style={{ position: 'absolute', left: g.x, top: g.y, width: g.w, height: g.h, borderRadius: g.h / 2, overflow: 'hidden', opacity: k }}>
            {boxes.slice(r.first, r.last + 1).map((b, q) => (
              <View key={q} style={{ position: 'absolute', left: b.x - g.x, top: b.y - g.y, width: b.w, height: b.h, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={[body(700), { fontSize: small ? 12 : 14, color: ink }, NOWRAP]}>{labels[r.first + q]}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

/**
 * Izbor jednog odgovora od više (npr. boja vina, jezik, javno/privatno): kad se odabere drugi odgovor,
 * prvi se ne ugasi i drugi ne upali – tekućina klizne od jednog do drugog, redom kroz sve odgovore između
 * (i preko redova), kao nazivi lekcija u Školi vina. `children` su dodatni gumbi u istom retku (nisu dio izbora).
 */
export function SlideChips({ items, value, onPick, small, center, gap = 6, rowGap = 8, wrap = true, style, children }: { items: { id: string; label: string; accessibilityLabel?: string }[]; value: string | null | undefined; onPick: (id: string) => void; small?: boolean; center?: boolean; gap?: number; rowGap?: number; wrap?: boolean; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const els = useRef<(React.ComponentRef<typeof View> | null)[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const n = items.length;
  // položaji gumba unutar retka (web: iz rasporeda stranice, da vrijede i kad se gumb samo pomakne)
  const measure = useCallback(() => {
    if (Platform.OS !== 'web') return;
    const next: Box[] = [];
    for (let i = 0; i < n; i++) {
      const el = els.current[i] as unknown as HTMLElement | null;
      if (!el) return;
      next.push({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    }
    setBoxes((prev) => (sameBoxes(prev, next) ? prev : next));
  }, [n]);
  // mjerenje rasporeda prije iscrtavanja (da odabrani odgovor ni na tren ne izgleda neodabrano)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useLayoutEffect(measure);
  // (učitani font mijenja širine natpisa: tada se sve iscrta i izmjeri iznova)
  useFontsTick();
  const index = items.findIndex((it) => it.id === value);
  const labels = items.map((it) => it.label);
  return (
    <View onLayout={measure} style={[{ flexDirection: 'row', alignItems: 'center', gap, rowGap, flexWrap: wrap ? 'wrap' : 'nowrap', justifyContent: center ? 'center' : 'flex-start' }, style]}>
      {items.map((it, i) => (
        <Chip
          key={it.id}
          ref={(el) => {
            els.current[i] = el;
          }}
          small={small}
          label={it.label}
          accessibilityLabel={it.accessibilityLabel}
          on={i === index}
          slid
          onPress={() => onPick(it.id)}
          onSize={(l) => {
            if (Platform.OS === 'web') measure();
            else setBoxes((prev) => Object.assign([...prev], { [i]: { x: l.x, y: l.y, w: l.width, h: l.height } }));
          }}
        />
      ))}
      {children}
      {/* raspored se prepoznaje po odgovorima, ne po natpisima (natpis se smije mijenjati, npr. strelica sortiranja) */}
      <SlideLiquid boxes={boxes} index={index} layoutKey={items.map((it) => it.id).join('|')} labels={labels} small={small} join={gap} />
    </View>
  );
}

export function Btn({ label, onPress, kind = 'primary', style, disabled, drip = 0.15, liquidBoost = 1 }: { label: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'danger'; style?: StyleProp<ViewStyle>; disabled?: boolean; /** Šansa za kapljice pri dodiru (1 = uvijek, nasumičan smjer i broj). */ drip?: number; /** Koliko je izraženija tekućina (1 = kao ostali gumbi). */ liquidBoost?: number }) {
  const primary = kind === 'primary';
  const pal = usePal();
  // ispunjeni gumb je „tekući” kao odabrani odgovori; pri dodiru (uz zadanu šansu) iskoče kapljice
  const [sz, setSz] = useState<{ w: number; h: number } | null>(null);
  const seed = useSeed();
  const [fire, setFire] = useState(0);
  const [bfire, setBfire] = useState(0);
  const policy = useContext(DripCtx);
  const drops = useDrip(fire, sz ? sz.w : 0, sz ? sz.h : 0, drip >= 1 ? 'splash' : 'drip');
  const bubbles = useBubbles(bfire, sz ? sz.w : 0, sz ? sz.h : 0);
  const liquid = primary && !!sz;
  return (
    <Pressable
      onPress={() => {
        // kad kapljice iskoče, radnja (npr. prijelaz na drugi ekran ili prozor) krene malo kasnije da se kapljice vide
        const fx: Fx = primary && !disabled ? (policy ? roll(policy) : Math.random() < drip ? 'drip' : null) : null;
        if (fx) {
          if (fx === 'drip') setFire((f) => f + 1);
          else setBfire((f) => f + 1);
          if (onPress) setTimeout(onPress, 260);
          return;
        }
        onPress?.();
      }}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSz((s) => (s && s.w === w && s.h === h ? s : { w, h }));
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...({ dataSet: primary ? { solid: '1' } : {} } as object)}
      style={({ pressed }) => [{
        minHeight: 48, paddingHorizontal: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
        backgroundColor: primary && !liquid ? pal.sel : primary ? 'transparent' : 'rgba(16,8,14,0.6)', borderWidth: primary ? 0 : 1, borderColor: kind === 'danger' ? C.danger : C.chipLine,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        zIndex: drops.length || bubbles.length ? 3 : 0
      }, style]}
    >
      {liquid ? <LiquidFill w={sz.w} h={sz.h} k={1} fill={pal.sel} seed={seed} drops={drops} boost={liquidBoost} /> : null}
      {liquid ? <BubbleLayer w={sz.w} h={sz.h} bubbles={bubbles} colour={pal.sel} /> : null}
      <Text style={[body(700), { fontSize: 15, color: primary ? pal.ink : kind === 'danger' ? C.danger : pal.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style, gap = 8, wrap, center }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; wrap?: boolean; center?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap', justifyContent: center ? 'center' : 'flex-start' }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: C.line }} />;
}

// Red u popisu koji otvara baš ono što je prst dotaknuo.
// Preglednik (osobito Safari na iPhoneu) javlja „klik” tek nakon što se prst digne; ako se u međuvremenu
// stranica pomakne (zatvori se tipkovnica, učita se popis…), klik padne na susjedni red. Zato se pamti
// red s početka dodira i klik se predaje njemu.
// Pamćenje vrijedi samo za dodir koji je upravo završio: ako se dodir pretvorio u pomicanje popisa (nema klika),
// zapamćeni red se ne smije predati nekom kasnijem dodiru (inače bi se otvorio red iznad ili ispod).
let armedRow: { fn: () => void; at: number; out: number } | null = null;
export function TapRow({ onPress, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'onPress'> & { onPress: () => void }) {
  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        armedRow = { fn: onPress, at: Date.now(), out: 0 };
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (armedRow) armedRow.out = Date.now();
        onPressOut?.(e);
      }}
      onPress={() => {
        const a = armedRow;
        armedRow = null;
        const now = Date.now();
        // klik stiže odmah nakon što se prst digne; stari (otkazani) dodir se ne računa
        if (a && now - a.at < 1500 && (!a.out || now - a.out < 400)) a.fn();
        else onPress();
      }}
    />
  );
}

/** Mala zlatna oznaka „PRIMJER” uz izmišljena vina (privremeno, vidi docs/PRIMJERI.md). */
export function DemoTag() {
  const { t } = useT();
  return <Text style={[body(700), { fontSize: 10, letterSpacing: 1, color: C.gold }]}>{t('demo').toUpperCase()}</Text>;
}

/** Prosječna ocjena vina pored naziva (0–5, tri decimale). */
export function RatingTag({ value, size = 12 }: { value?: number; size?: number }) {
  if (typeof value !== 'number') return null;
  return <Text style={[body(700), { fontSize: size, color: C.gold }]}>{'Ø ' + value.toFixed(3).replace('.', ',')}</Text>;
}
