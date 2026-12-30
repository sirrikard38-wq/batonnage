import React, { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, PressableProps, StyleProp, TextProps, TextStyle, View, ViewProps, ViewStyle } from 'react-native';
import { Text, TextInput } from './Txt';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { accentColour, accentPalette, AccentId, body, C, head, mix, Palette, paletteFor, readable } from '../theme';
import { blob, useLiquidClock } from './liquid';
import { CROSS, PenCross, whole, wipe } from './PenCross';
import { Foam } from './pjena';
import { Izgled, Podloga, useIzgled } from './podloge';
import { useRub } from './rub';
import { useColourFade } from './useColourFade';
import { useT } from '../i18n';
import { useApp } from '../store';
import { getK, onScaleChange, useK } from '../textScale';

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

/** Boja teme iz postavki (vrsta i njezina nijansa). */
export const accentOf = (s: { accent: AccentId; accentHue: string | null }) => accentColour(s.accent, s.accentHue);

/** Trenutna paleta (zlatna bez vina, inače u boji vina). */
export function usePal(): Palette {
  const t = useContext(ToneCtx);
  const accent = useApp(accentOf);
  return t.wine ? paletteFor(t.wine, t.d) : accentPalette(accent);
}
/** Boja teme (naglasna boja aplikacije izvan otvorenog vina; zadano zlatna). */
export const useGold = (): string => useApp(accentOf);

/** Paleta za istu boju vina, ali na zadanoj udaljenosti od kotača. */
export function usePalAt(d: number): Palette {
  const t = useContext(ToneCtx);
  const accent = useApp(accentOf);
  return t.wine ? paletteFor(t.wine, d) : accentPalette(accent);
}

/** Osnovne boje teme prevedi u boje trenutne palete (bijelo → slova, sivo → sporedno, zlatno → odabrano). */
export function tint(pal: Palette, color?: string): string {
  if (color === undefined || color === C.text || color === C.text2) return pal.text;
  if (color === C.muted) return pal.muted;
  if (color === C.gold) return pal.selText;
  return color;
}

type TP = TextProps & { size?: number; color?: string; w?: 400 | 500 | 600 | 700 | 800; center?: boolean; style?: StyleProp<TextStyle> };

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

/** Podloga sitne upute: tamna, 50 % prozirna. */
const HINT_BG = 'rgba(20,11,20,0.5)';
/**
 * Sitna uputa (objašnjenje uz pitanje, kotačić, ocjenu…): svjetlija slova na tamnoj zaobljenoj pločici prozirnoj 50 %,
 * pa se čita i na živoj pozadini (vlasnik, 22. 12.). Pločica je široka koliko tekst (najviše cijeli redak) i raste sa
 * slovima (postavka „Veličina slova”).
 */
export function Hint({ children, size = 12, color = C.muted, center = true, style, textStyle }: { children: React.ReactNode; size?: number; color?: string; center?: boolean; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle> }) {
  const kk = useK();
  const izgled = useIzgled();
  const podloge = useFills();
  return (
    <View style={[{ alignSelf: center ? 'center' : 'flex-start', maxWidth: '100%', backgroundColor: izgled ? 'rgba(10,5,10,0.62)' : podloge.solid(HINT_BG), borderRadius: 12 * kk, paddingHorizontal: 12 * kk, paddingVertical: 5 * kk }, style]}>
      <T size={size} color={color} center={center} style={textStyle}>
        {children}
      </T>
    </View>
  );
}

// mjerilo širine teksta za FitLine (zapamćeno po fontu, veličini, debljini i tekstu)
let lineMeter: CanvasRenderingContext2D | null | undefined;
const lineWidths = new Map<string, number>();
function lineWidth(text: string, size: number, w: 400 | 500 | 600 | 700, fontsTick: number, family?: string): number {
  if (Platform.OS !== 'web' || typeof document === 'undefined' || !text) return 0;
  // (kad se učita font, mjeri se iznova: zamjenski font ima drugačiju širinu)
  const fam = family || String(body(w).fontFamily);
  const key = `${fontsTick}|${w}|${size}|${fam}|${text}`;
  const hit = lineWidths.get(key);
  if (hit !== undefined) return hit * getK();
  if (lineMeter === undefined) lineMeter = document.createElement('canvas').getContext('2d');
  if (!lineMeter) return 0;
  lineMeter.font = `${w} ${size}px ${fam}`;
  const width = lineMeter.measureText(text).width;
  if (lineWidths.size > 800) lineWidths.clear();
  lineWidths.set(key, width);
  return width * getK();
}

/**
 * Širina teksta u fontu aplikacije (px), s razmakom među slovima (`spacing`, kao letterSpacing). Na webu se mjeri
 * (`fontsTick` iz `useFontsTick`: kad se učita font, mjeri se iznova), drugdje je procjena.
 */
export function textWidth(text: string, size: number, w: 400 | 500 | 600 | 700, fontsTick: number, spacing = 0): number {
  if (!text) return 0;
  const m = lineWidth(text, size, w, fontsTick);
  return (m || text.length * size * 0.62) + spacing * text.length;
}

// Riječi naslova: prijelom je na razmacima i iza crtice, a i iza zareza ili kose crte bez razmaka (npr.
// „Durenmeyer,Carrefour,CMI”).
const SOFT_BREAK = /([,/])(?=[^\s,/])/g;
/** Tekst s nevidljivim mjestom prijeloma iza zareza i kose crte bez razmaka (inače bi to bila jedna duga riječ). */
export const breakable = (text: string) => text.replace(SOFT_BREAK, '$1\u200B');
/** Riječ koja ni najmanjim slovima ne stane u redak lomi se gdje treba (umjesto da izađe preko ruba). */
export const BREAK_ANY = (Platform.OS === 'web' ? { overflowWrap: 'anywhere' } : {}) as unknown as TextStyle;

/**
 * Veličina slova s kojom najdulja riječ teksta stane u širinu `avail` (px): ako je neka riječ šira od mjesta, slova
 * se smanje točno koliko treba, ali ne ispod `min` (tada se riječ lomi – BREAK_ANY). `family` = font (zadano Manrope).
 */
export function wordFitSize(text: string, size: number, avail: number, fontsTick: number, opts: FitOpts = {}): number {
  if (!avail || !text) return size;
  let longest = 0;
  // (riječ se smije prelomiti i iza crtice, npr. „Vinogradarsko-vinarska”)
  for (const word of breakable(text).replace(/[-–]/g, '$&\u200B').split(/[\s\u200B]+/)) longest = Math.max(longest, lineWidth(word, size, opts.w ?? 400, fontsTick, opts.family));
  return shrinkTo(longest, size, avail, opts);
}
type FitOpts = { min?: number; w?: 400 | 500 | 600 | 700; family?: string };
function shrinkTo(natural: number, size: number, avail: number, opts: FitOpts): number {
  // (mala rezerva: zaokruživanje širine slova u pregledniku)
  const room = avail - 2;
  return natural > room ? Math.max(opts.min ?? Math.round(size * 0.6), Math.floor(((size * room) / natural) * 10) / 10) : size;
}
/** Kao wordFitSize, ali za cijeli tekst u jednom retku (što ni najmanjim slovima ne stane, skrati se s „…”). */
export function lineFitSize(text: string, size: number, avail: number, fontsTick: number, opts: FitOpts = {}): number {
  if (!avail || !text) return size;
  return shrinkTo(lineWidth(text, size, opts.w ?? 400, fontsTick, opts.family), size, avail, opts);
}

/**
 * Naslov vina (H) i oznake iza njega u retku koji se prelama: naslov se lomi samo među riječima, a riječ šira od
 * retka (npr. „Espéridesfontaine” na uskom zaslonu) smanji slova naslova – ništa ne izlazi preko ruba ni pod susjeda.
 */
export function TitleRow({ text, size, gap = 8, style, children }: { text: string; size: number; gap?: number; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const [avail, setAvail] = useState(0);
  const fonts = useFontsTick();
  const fs = wordFitSize(text, size, avail, fonts, { family: String(head.fontFamily) });
  return (
    <View onLayout={(e) => setAvail(Math.floor(e.nativeEvent.layout.width))} style={[{ flexDirection: 'row', alignItems: 'baseline', gap, flexWrap: 'wrap' }, style]}>
      <H size={fs} style={BREAK_ANY}>{breakable(text)}</H>
      {children}
    </View>
  );
}

/**
 * Razine (Početnik, Amater, Profesionalac) u jednom retku širokom `room` px: zadano svaka dobije trećinu; kad natpis u
 * trećinu ne stane (uzak zaslon, engleski), svaka dobije koliko joj treba, a ako ni tako ne stanu, slova se smanje.
 * `extra` = što svaka razina zauzima osim natpisa (razmaci, značka s brojem).
 */
export function useLevelFit(labels: string[], room: number, extra: number[], size = 14): { size: number; equal: boolean } {
  const fonts = useFontsTick();
  if (!room || Platform.OS !== 'web') return { size, equal: true };
  const nat = labels.map((l) => lineWidth(l, size, 600, fonts) + 1);
  if (nat.every((n, i) => n + extra[i] <= room / labels.length)) return { size, equal: true };
  const sum = nat.reduce((a, b) => a + b, 0);
  const ext = extra.reduce((a, b) => a + b, 0);
  const fs = sum + ext <= room ? size : Math.max(9, Math.floor(((size * (room - ext)) / sum) * 10) / 10);
  return { size: fs, equal: false };
}

/** Mjere malih gumba koji zajedno stoje u jednom retku (vidi useChipFit). */
export type ChipFit = { pad: number; gap: number; size: number };
/**
 * Mali gumbi s točkom (izbor boje teme) uvijek u jednom retku širokom `room` px: kad s uobičajenim razmacima ne stanu
 * (velika slova, uzak zaslon), stisnu se razmaci, a tek ako ni to nije dosta, i slova.
 */
export function useChipFit(labels: string[], room: number): ChipFit {
  const fonts = useFontsTick();
  const n = labels.length;
  const text = labels.reduce((a, l) => a + Math.ceil(lineWidth(l, 12, 700, fonts)), 0);
  // (svaki gumb osim natpisa: rub 2 × 1, točka 10 i razmak iza nje 6)
  const free = room - n * 18;
  if (text + n * 22 + (n - 1) * 8 <= free) return { pad: 11, gap: 8, size: 12 };
  const left = free - (n - 1) * 6;
  const pad = Math.max(6, Math.min(11, Math.floor((left - text) / (2 * n))));
  return { pad, gap: 6, size: Math.min(12, Math.floor((120 * (left - 2 * n * pad)) / text) / 10) };
}

/**
 * Tekst koji uvijek stane u jedan redak (npr. navod izvora podataka): ako je dulji od mjesta – zbog duljeg teksta
 * (drugi izvor, drugi jezik) ili užeg zaslona – slova se smanje točno koliko treba, nikad ne prelazi u drugi redak.
 */
export function FitLine({ text, size = 12, min = 5, w = 400, color, center = true, style }: { text: string; size?: number; /** najmanja veličina slova */ min?: number; w?: 400 | 500 | 600 | 700; color?: string; center?: boolean; style?: StyleProp<TextStyle> }) {
  const pal = usePal();
  const [avail, setAvail] = useState(0);
  const fonts = useFontsTick();
  const natural = avail ? lineWidth(text, size, w, fonts) : 0;
  // (mala rezerva: zaokruživanje širine slova u pregledniku)
  const room = avail - 3;
  const fs = natural > room && room > 0 ? Math.max(min, Math.floor(((size * room) / natural) * 10) / 10) : size;
  return (
    <View onLayout={(e) => setAvail(Math.floor(e.nativeEvent.layout.width))} style={{ alignSelf: 'stretch' }}>
      <Text oneLine style={[body(w), { fontSize: fs, lineHeight: Math.round(fs * 1.45), color: tint(pal, color), textAlign: center ? 'center' : undefined }, style]}>
        {text}
      </Text>
    </View>
  );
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
/** Boja ruba s dodatnom prozirnošću `a` – i za „rgba(…)” i za „#RRGGBB” (rub se stapa s ispunom dok se odgovor pali). */
const lineAlpha = (c: string, a: number): string => {
  const m = /^rgba?\(([^)]+)\)$/.exec(c);
  if (!m) return c + alphaHex(a);
  const p = m[1].split(',').map((x) => parseFloat(x));
  return `rgba(${p[0]},${p[1]},${p[2]},${((p[3] ?? 1) * Math.max(0, Math.min(1, a))).toFixed(3)})`;
};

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
/** Je li odabrana puna tema (vrijedi svugdje, i na stranicama koje i u prozirnoj temi imaju svoje podloge). */
export const useFull = () => useApp((s) => !s.traziPlain);
/**
 * Podloge elemenata. Puna tema: neprozirna tamna nijansa boje teme, a uz otvoreno vino boje tog vina. Prozirna tema:
 * kao prije (`own`: kad se zove iz dijela koji sam određuje prozirnost ili boju za ono ispod sebe) – `box` je bez podloge gdje je dio zaslona proziran, `solid` (prozori, stranice) zadrži svoju boju.
 */
export function useFills(own: { plain?: boolean; pal?: Palette } = {}) {
  const here = usePal();
  const ctx = useContext(PlainCtx);
  const pal = own.pal ?? here;
  const plain = own.plain ?? ctx;
  const full = useFull();
  const izgled = useIzgled();
  return useMemo(
    () => izgled ? ({
      full: false,
      chip: 'transparent',
      box: () => 'rgba(16,10,15,0.82)',
      solid: () => 'rgba(16,10,15,0.86)',
      button: () => 'rgba(16,10,15,0.7)',
      cross: CROSS
    }) : ({
      full,
      chip: full ? pal.fill : plain ? 'transparent' : 'rgba(16,8,14,0.6)',
      box: (bg: string = C.panel) => (full ? pal.box : plain ? 'transparent' : bg),
      solid: (bg: string = C.panel) => (full ? pal.box : bg),
      /** Gumbi i polja koji i u prozirnoj temi imaju svoju podlogu. */
      button: (bg: string = 'transparent') => (full ? pal.fill : bg),
      /** Križić („obriši”) na gumbu. */
      cross: full ? readable(CROSS, pal.fill, 2.2) : CROSS
    }),
    [pal, plain, full, izgled]
  );
}
/**
 * Boje obruba prema postavci „Obrub” (bijeli ili crni): za odgovore i polja, za crtkani rub i za okvire.
 * Vrijedi u cijeloj aplikaciji, uz bilo koju temu (prozirnu ili punu).
 */
export type Lines = { chip: string; dash: string; box: string };
const LINES: Record<'white' | 'black', Lines> = {
  white: { chip: 'rgba(244,230,206,0.55)', dash: 'rgba(244,230,206,0.6)', box: 'rgba(244,230,206,0.34)' },
  black: { chip: 'rgba(0,0,0,0.92)', dash: 'rgba(0,0,0,0.92)', box: 'rgba(0,0,0,0.88)' }
};
export const useLines = (): Lines => LINES[useApp((s) => s.outline)] || LINES.white;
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
export function LiquidView({ fill, style, children, bubbly }: { fill?: string | null; style?: StyleProp<ViewStyle>; children?: React.ReactNode; bubbly?: boolean }) {
  const [sz, setSz] = useState<{ w: number; h: number } | null>(null);
  const seed = useSeed();
  return (
    <View
      // (značka ima svoju podlogu: slova na njoj ne dobivaju tamni obrub pozadine – na podlozi bi bio mutna mrlja)
      {...({ dataSet: SOLID } as object)}
      style={style}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSz((s) => (s && s.w === w && s.h === h ? s : { w, h }));
      }}
    >
      {sz && fill ? <LiquidFill w={sz.w} h={sz.h} k={1} fill={fill} seed={seed} drops={NO_DROPS} /> : null}
      {sz && fill && bubbly ? <Foam w={sz.w} h={sz.h} colour={fill} /> : null}
      {children}
    </View>
  );
}

const NO_DROPS: Drip[] = [];
/** Oznaka „ima svoju podlogu”: slova unutra ne dobivaju tamni obrub koji se daje slovima na živoj pozadini. */
const SOLID = { solid: '1' };
const NOT_SOLID = {};
/**
 * Okvir s vlastitom podlogom (kad su okviri uključeni): slova u njemu ne dobivaju tamni obrub – on treba samo
 * slovima koja su izravno na živoj pozadini; na podlozi okvira bio bi samo mutna mrlja oko slova.
 */
export const boxed = (plain: boolean) => ({ dataSet: plain ? NOT_SOLID : SOLID }) as object;

const useSeed = () => {
  const id = useId();
  return useMemo(() => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 17, [id]);
};

// natpis gumba uvijek u jednom redu (Safari je znao prelomiti zadnje slovo, npr. „Maglićast / o”)
const NOWRAP = (Platform.OS === 'web' ? { whiteSpace: 'nowrap' } : {}) as unknown as TextStyle;

type ChipProps = {
  label: string;
  on?: boolean;
  onPress?: (button?: unknown) => void;
  small?: boolean;
  dashed?: boolean;
  accessibilityLabel?: string;
  /** Točka u ovoj boji ispred natpisa (izbor boje teme). */
  dot?: string;
  /** Križić („obriši”) ispred natpisa; `onPress` dobije gumb, za `erase`. */
  cross?: boolean;
  /** Gumb je radnja, ne prekidač (npr. „U redu”, „Filteri”): `on` je samo izgled, čitač zaslona ne čuje „pritisnuto”. */
  action?: boolean;
  /** Gumb otvara i zatvara ploču (npr. „Filteri”): javlja je li otvorena. */
  expanded?: boolean;
  /** Dug natpis (npr. naziv vina iz baze) ide u više redaka – gumb nikad nije širi od mjesta u kojem stoji. */
  wrap?: boolean;
  /** Mjere za gumbe koji zajedno moraju stati u jedan redak (useChipFit). */
  fit?: ChipFit;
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
    // promjena veličine slova mijenja i širine natpisa: sve što mjeri tekst mjeri iznova
    onScaleChange(bump);
  }
  return () => void fontSubs.delete(f);
}
/** Raste svaki put kad se učita neki font (tada se širine natpisa mijenjaju). */
export const useFontsTick = () => useSyncExternalStore(watchFonts, () => fontsTick, () => 0);

const WEB = Platform.OS === 'web';

/** (primjer) Podloga izmjerenog gumba: veličina se uzme iz rasporeda prije iscrtavanja. */
function useMjera(ovisi: unknown[]) {
  const own = useRef<React.ComponentRef<typeof View> | null>(null);
  const [sz, setSz] = useState<{ w: number; h: number } | null>(null);
  const fonts = useFontsTick();
  const kk = useK();
  useLayoutEffect(() => {
    const el = own.current as unknown as HTMLElement | null;
    if (!el) return;
    const mjeri = () => setSz((q) => (q && q.w === el.offsetWidth && q.h === el.offsetHeight ? q : { w: el.offsetWidth, h: el.offsetHeight }));
    mjeri();
    const r = new ResizeObserver(mjeri);
    r.observe(el);
    return () => r.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fonts, kk, ...ovisi]);
  return { own, sz };
}
const BOJA_GLATKO = { transitionProperty: 'color', transitionDuration: '0.34s' } as object;
function ChipPodloga({ izgled, label, on, onPress, small, dashed, accessibilityLabel, wrap, fit, action }: ChipProps & { izgled: Izgled }) {
  const { own, sz } = useMjera([label, small]);
  const k = useLit(!!on, 380);
  const seed = useSeed();
  ensureChipCss();
  return (
    <Pressable
      ref={own}
      onPress={() => onPress?.(own.current)}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      {...({ 'aria-pressed': on === undefined || action ? undefined : !!on, dataSet: izgled.id === 3 ? NOT_SOLID : SOLID } as object)}
      accessibilityLabel={accessibilityLabel || label}
      style={({ pressed }) => ({ minHeight: small ? 36 : 42, paddingLeft: 14 - (izgled.pomak || 0), paddingRight: 14 + (izgled.pomak || 0), alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1, ...(wrap ? { maxWidth: '100%' as const, paddingVertical: 6 } : null) })}
    >
      {sz ? <Podloga s={izgled} k={k} w={sz.w} h={sz.h} seed={seed} blijedo={dashed} /> : null}
      <Text {...({ dataSet: { bold: label } } as object)} style={[body(on ? 700 : 600), BOJA_GLATKO, { textAlign: 'center', fontSize: fit ? fit.size : small ? 12.5 : 14, color: k > 0.5 ? izgled.ink : izgled.tx }, wrap ? null : NOWRAP]}>{label}</Text>
    </Pressable>
  );
}
export function Chip(props: ChipProps) {
  const izgled = useIzgled();
  return izgled ? <ChipPodloga {...props} izgled={izgled} /> : <ChipSada {...props} />;
}
function ChipSada({ label, on, onPress, small, dashed, accessibilityLabel, dot, cross, action, expanded, wrap, fit }: ChipProps) {
  const pal = usePal();
  const fs = fit ? fit.size : small ? 12 : 14;
  // ispuna, rub, sjaj i boja slova pale se zajedno od trenutka dodira – glatko, kao svjetlo (0,5 s)
  const lit = !!on;
  const k = useLit(lit, 500);
  // kad se zbog kontrasta promijeni boja slova na odabranom (npr. pri promjeni boje vina), i to se glatko pretopi
  const ink = useColourFade(pal.ink, 500);
  const offText = pal.wine ? pal.text : C.text2;
  const plain = useContext(PlainCtx);
  const fills = useFills();
  const lines = useLines();
  const offLine = dashed ? lines.dash : lines.chip;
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
  }, [needs, label, small, fonts, fs, fit?.pad, measure]);
  // dok nije odabran, kroz obrub mu polako putuju jedan do dva vala
  useRub(own, offLine, 1 - k);
  if (WEB) ensureChipCss();
  return (
    <Pressable
      ref={own}
      onPress={() => {
        if (on === false && !dashed) {
          const fx = policy ? roll(policy) : Math.random() < 0.15 ? 'drip' : null;
          if (fx && WEB) measure();
          if (fx === 'drip') setFire((f) => f + 1);
          else if (fx === 'bubble') setBfire((f) => f + 1);
        }
        onPress?.(own.current);
      }}
      onLayout={
        WEB
          ? undefined
          : (e) => {
              const { width: w, height: h } = e.nativeEvent.layout;
              setSz((q) => (q && q.w === w && q.h === h ? q : { w, h }));
            }
      }
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      // (web: gumb koji se uključuje i isključuje javlja svoje stanje čitaču zaslona; radnja ne, ploča javlja otvorenost)
      {...({ 'aria-pressed': on === undefined || action ? undefined : !!on, 'aria-expanded': expanded } as object)}
      accessibilityLabel={accessibilityLabel || label}
      // tamni obrub slova treba samo gumbu bez podloge (obrub i slova izravno na živoj pozadini) dok nije odabran
      {...({ dataSet: k > 0 || !plain ? SOLID : NOT_SOLID } as object)}
      style={({ pressed }) => ({
        minHeight: small ? 34 : 40,
        paddingHorizontal: fit ? fit.pad : small ? 11 : 12,
        ...(wrap ? { maxWidth: '100%' as const, paddingVertical: 6 } : null),
        borderRadius: 999,
        borderWidth: 1,
        borderStyle: dashed ? 'dashed' : 'solid',
        borderColor: !liquid ? (k > 0 ? pal.sel : offLine) : k <= 0 ? offLine : lineAlpha(offLine, 1 - k),
        // neodabrani odgovor ima tamnu prozirnu podlogu, da se slova čitaju i preko žive pozadine (bez ispune: samo obrub)
        backgroundColor: !liquid && k > 0 ? pal.sel + alphaHex(k) : fills.chip,
        alignItems: 'center',
        justifyContent: 'center',
        ...(dot || cross ? { flexDirection: 'row' as const, gap: 6 } : null),
        opacity: pressed ? 0.75 : 1,
        zIndex: drops.length || bubbles.length ? 2 : 0,
        ...(k > 0 ? { shadowColor: pal.sel, shadowOpacity: 0.35 * k, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } } : null)
      })}
    >
      {/* rub gumba je 1 px – ispuna počinje na vanjskom rubu */}
      {liquid && (k > 0 || drops.length || bubbles.length) ? <View pointerEvents="none" style={{ position: 'absolute', left: -1, top: -1 }}><LiquidFill w={sz.w} h={sz.h} k={k} fill={pal.sel} seed={seed} drops={drops} /><Foam w={sz.w} h={sz.h} colour={pal.sel} /><BubbleLayer w={sz.w} h={sz.h} bubbles={bubbles} colour={pal.sel} /></View> : null}
      {/* točka u boji koju gumb nudi (izbor boje teme); na odabranom – ispunjenom tom bojom – dobije taman rub */}
      {dot ? <View pointerEvents="none" style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dot, borderWidth: 1, borderColor: k > 0 ? mix(dot, ink, k) : dot }} /> : null}
      {cross ? <PenCross size={18} color={fills.cross} /> : null}
      {WEB ? (
        <Text {...({ dataSet: { bold: label } } as object)} style={[body(lit ? 700 : 500), { textAlign: 'center', fontSize: fs, color: k >= 1 ? ink : mix(offText, ink, k) }, wrap ? null : NOWRAP]}>{label}</Text>
      ) : (
        // širinu uvijek drži podebljani (nevidljivi) natpis – odabir ne mijenja veličinu gumba ni pomiče redak
        <View>
          <Text style={[body(700), { fontSize: fs, opacity: 0 }, wrap ? null : NOWRAP]} accessibilityElementsHidden importantForAccessibility="no" aria-hidden>{label}</Text>
          <Text style={[body(lit ? 700 : 500), { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: fs, color: k >= 1 ? ink : mix(offText, ink, k) }, wrap ? null : NOWRAP]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const FIELD_FADE = (WEB ? { transitionProperty: 'opacity', transitionDuration: '0.18s' } : {}) as object;
// (predug upis u polju koje nije u fokusu završi trotočkom, a ne usred slova)
const FIELD_INPUT = (WEB ? { outlineStyle: 'none', textOverflow: 'ellipsis' } : {}) as object;
// razmak upisanog od ruba polja (mjesto za križić) i mjerilo širine teksta u polju (za ponuđeni nastavak)
const FIELD_PAD = 28;
let meter: CanvasRenderingContext2D | null | undefined;
function fieldTextWidth(text: string): number {
  if (!WEB || typeof document === 'undefined' || !text) return 0;
  if (meter === undefined) meter = document.createElement('canvas').getContext('2d');
  if (!meter) return 0;
  meter.font = `700 16px ${String(body(700).fontFamily)}`;
  return meter.measureText(text).width * getK();
}

type ShellProps = {
  /** Natpis praznog polja (npr. „Naziv”). */
  label: string;
  /** Natpis iznad vrijednosti (zadano isti kao `label`; npr. „Ocjena od”). */
  caption?: string;
  /** Polje ima vrijednost (svijetli). */
  lit: boolean;
  /** Polje je otvoreno: u njega se piše ili je ispod njega otvoren popis / kotačić. */
  active: boolean;
  onPress: () => void;
  onClear: () => void;
  /** Polje je gumb koji otvara izbor (ne polje za upis). */
  button?: boolean;
  /** Što polje govori čitaču zaslona (za gumb). */
  spoken?: string;
  /** Znak desno dok je polje prazno (npr. strelica popisa). */
  mark?: string;
  /** Usko polje (vrijednost poznate duljine): križić i znak su uz sam rub, a natpis se odmakne od njih samo koliko treba. */
  compact?: boolean;
  /** Promjena bez prijelaza (npr. polje se zatvori dok se kartica ne vidi – pri povratku se ništa ne smije micati). */
  still?: boolean;
  /** Vrijednost zauzima cijelu visinu polja (npr. u dva retka): natpis iznad nje se tada ne vidi. */
  tall?: (width: number) => boolean;
  style?: StyleProp<ViewStyle>;
  children: (c: { color: string; ink: string; k: number; width: number }) => React.ReactNode;
};

// Usko polje (vrijednost poznate duljine): križić (potezi ~12 px) stoji u zoni od 22 px uz desni rub, u visini
// vrijednosti (ispod natpisa iznad nje), a znak popisa (~5,5 px) 10 px od ruba. Tekst ostaje u sredini; samo kad bi
// došao do njih, pomakne se ulijevo koliko treba. Mjere su od unutarnjeg ruba (unutar obruba od 1 px).
const NARROW_X = 22;
// križić u polju: s većim slovima raste samo mjesto za dodir, a on ostaje jednako daleko od ruba – inače bi došao do teksta
const FIELD_CROSS = 18;
const NARROW_MARK = 10;
/** Rezerva zdesna (px) i razmak slijeva za vrijednost i za natpis praznog polja u uskom polju. */
export const NARROW = { value: { side: 6, reserve: 21 }, label: { side: 8, reserve: 19 }, caption: { side: 7, spacing: 0.8 } };
/** Najmanja slova (px) preduge vrijednosti u uskom polju (inače 16). */
export const VALUE_MIN = 11;
// vrijednost u dva retka: najveća slova (dva retka zauzmu cijelu visinu polja, bez natpisa iznad vrijednosti)
const TWO_MAX = 12;
const half = (x: number) => Math.floor(x * 2 + 1e-6) / 2;

/** Dva retka s najkraćim duljim retkom (lom iza razmaka ili crtice); null ako se ne može lomiti. */
function twoLines(text: string, fonts: number): { lines: [string, string]; w: number } | null {
  let best: { lines: [string, string]; w: number } | null = null;
  for (let i = 1; i < text.length; i++) {
    const sp = text[i] === ' ';
    if (!sp && text[i - 1] !== '-') continue;
    const a = text.slice(0, i).trim();
    const b = text.slice(sp ? i + 1 : i).trim();
    if (!a || !b) continue;
    const w = Math.max(textWidth(a, 16, 700, fonts), textWidth(b, 16, 700, fonts));
    if (!best || w < best.w) best = { lines: [a, b], w };
  }
  return best;
}

/**
 * Kako vrijednost stane u širinu `room` (px): u jednom retku (16 px, a po potrebi sitnije, do VALUE_MIN), inače u
 * dva retka (do 12 px), a tek kad ni to ne ide, u jednom retku od VALUE_MIN s trotočkom. `w` je širina najduljeg retka.
 */
export function fitValue(text: string, room: number, fonts: number, max = 16): { size: number; lines: string[]; w: number } {
  const tw = (textWidth(text, 16, 700, fonts) * max) / 16;
  if (tw <= room || room <= 0) return { size: max, lines: [text], w: tw };
  const one = Math.min(max, half((max * room) / tw));
  if (one >= VALUE_MIN) return { size: one, lines: [text], w: (tw * one) / 16 };
  const two = twoLines(text, fonts);
  const size2 = two ? Math.min(TWO_MAX, half((16 * room) / two.w)) : 0;
  if (two && size2 >= VALUE_MIN && size2 > one) return { size: size2, lines: two.lines, w: (two.w * size2) / 16 };
  const size = Math.max(VALUE_MIN, one);
  return { size, lines: [text], w: Math.min(room, (tw * size) / 16) };
}

/** Najmanja širina (px) u kojoj vrijednost stane cijela (`fitValue` je ne skrati). */
export function valueRoom(text: string, fonts: number): number {
  const two = twoLines(text, fonts);
  return (Math.min(textWidth(text, 16, 700, fonts), two ? two.w : Infinity) * VALUE_MIN) / 16;
}

/**
 * Pomak teksta širine `tw` ulijevo u polju unutarnje širine `w`, da mu desni rub ostane `reserve` px od ruba
 * (predug tekst – npr. dug naziv sorte – stane točno do te granice i završi trotočkom).
 */
export function narrowShift(tw: number, w: number, { side, reserve }: { side: number; reserve: number }): number {
  if (w <= 0) return 0;
  const need = (tw - w) / 2 + reserve;
  if (need <= 0) return 0;
  return Math.min(need, (reserve - side) / 2 + Math.max(0, (w - tw - side - reserve) / 2));
}

/**
 * Ljuska polja tražilice: izgleda kao odgovor u analizi. Prazno pokazuje svoj natpis; kad ima vrijednost,
 * „zasvijetli” (ista tekuća ispuna kao odabrani odgovor), s malim natpisom iznad vrijednosti i križićem koji
 * briše samo to polje.
 */
function FieldShell({ label, caption, lit, active, onPress, onClear, button, spoken, mark, compact, still, tall, style, children }: ShellProps) {
  const pal = usePal();
  const plain = useContext(PlainCtx);
  const fills = useFills();
  const k = useLit(lit, 500);
  const ink = useColourFade(pal.ink, 500);
  // (natpis iznad vrijednosti i znak popisa: u punoj temi posvijetljeni, da se čitaju na tamnoj nijansi iste boje)
  const capInk = fills.full ? readable(pal.selText, pal.fill) : pal.selText;
  const offText = pal.wine ? pal.text : C.text2;
  const offLine = useLines().chip;
  const kk = useK();
  const [sz, setSz] = useState<{ w: number; h: number } | null>(null);
  const seed = useSeed();
  const fonts = useFontsTick();
  // natpis je u sredini dok je polje prazno; dok je otvoreno ili ima vrijednost, sitan je iznad vrijednosti
  const up = lit || active;
  const liquid = !!sz;
  const fade = still ? null : FIELD_FADE;
  // (usko polje: natpis se odmakne od znaka popisa desno)
  const labelShift = compact && sz ? narrowShift(textWidth(label, 14, 500, fonts), sz.w - 2, NARROW.label) : 0;
  // vrijednost u dva retka zauzme i mjesto natpisa iznad nje (natpis se ne vidi, vrijednost je dovoljno jasna)
  const capOff = lit && !!tall && !!sz && tall(sz.w - 2);
  // (kao neodabrani odgovor: val u obrubu dok je polje prazno i zatvoreno)
  const own = useRef<React.ComponentRef<typeof View> | null>(null);
  useRub(own, offLine, active ? 0 : 1 - k);
  // križić se gasi zajedno s ispunom, a dok se gasi, potezi mu nestanu; u ponovno ispunjenom polju opet je cijel
  const crossRef = useRef<React.ComponentRef<typeof View> | null>(null);
  useEffect(() => {
    if (lit) whole(crossRef.current);
  }, [lit]);
  return (
    <View
      ref={own}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSz((q) => (q && q.w === w && q.h === h ? q : { w, h }));
      }}
      // tamni obrub slova treba samo polju bez podloge (obrub i slova izravno na živoj pozadini) dok nije ispunjeno
      {...({ dataSet: k > 0 || !plain ? SOLID : NOT_SOLID } as object)}
      style={[
        {
          minHeight: 46 * kk,
          borderRadius: 23 * kk,
          borderWidth: 1,
          borderColor: liquid && k >= 1 ? 'transparent' : active || k > 0 ? pal.sel : offLine,
          backgroundColor: !liquid && k > 0 ? pal.sel + alphaHex(k) : fills.chip,
          justifyContent: 'center',
          ...(k > 0 ? { shadowColor: pal.sel, shadowOpacity: 0.35 * k, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } } : null)
        },
        style
      ]}
    >
      {liquid && k > 0 ? <View pointerEvents="none" style={{ position: 'absolute', left: -1, top: -1 }}><LiquidFill w={sz.w} h={sz.h} k={k} fill={pal.sel} seed={seed} drops={NO_DROPS} /><Foam w={sz.w} h={sz.h} colour={pal.sel} /></View> : null}
      {/* dodir bilo gdje na polju (ispod sadržaja; križić je zaseban gumb pored, ne unutar ovoga) */}
      <Pressable
        onPress={onPress}
        {...(button ? { accessibilityRole: 'button' as const, accessibilityLabel: spoken || label, 'aria-expanded': active } : { accessible: false, focusable: false })}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 23 * kk }}
      />
      <View pointerEvents="none" style={[{ position: 'absolute', left: compact ? NARROW.label.side : 10, right: (compact ? NARROW.label.side : 10) + 2 * labelShift, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', opacity: up ? 0 : 1 }, fade]}>
        <Text numberOfLines={1} style={[body(500), { fontSize: 14, color: offText }, NOWRAP]}>{label}</Text>
      </View>
      <View pointerEvents="none" style={[{ position: 'absolute', left: compact ? NARROW.caption.side : 10, right: compact ? NARROW.caption.side : 10, top: 6 * kk, alignItems: 'center', opacity: up && !capOff ? 1 : 0 }, fade]}>
        <Text numberOfLines={1} style={[body(700), { fontSize: 9.5, lineHeight: 12, letterSpacing: compact ? NARROW.caption.spacing : 1, color: k > 0 ? mix(capInk, ink, k) : capInk, opacity: 0.6 + 0.4 * (1 - k) }, NOWRAP]}>{(caption || label).toUpperCase()}</Text>
      </View>
      {children({ color: k >= 1 ? ink : mix(C.text, ink, k), ink, k, width: sz ? sz.w - 2 : 0 })}
      {lit || k > 0 ? (
        <Pressable
          ref={crossRef}
          disabled={!lit}
          aria-hidden={!lit}
          onPress={(e) => {
            wipe(e.currentTarget);
            onClear();
          }}
          accessibilityRole="button"
          accessibilityLabel={'× ' + label}
          hitSlop={compact ? { right: 6, top: 4, bottom: 4 } : undefined}
          style={({ pressed }) => ({ position: 'absolute', zIndex: 3, right: compact ? 0 : 2, top: compact ? 12 * kk : 0, bottom: 0, width: (compact ? NARROW_X : 32) * kk, paddingRight: ((compact ? NARROW_X : 32) - FIELD_CROSS) / 2, alignItems: 'flex-end', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}
        >
          <View style={{ opacity: 0.85 * k }}>
            <PenCross size={FIELD_CROSS} color={ink} />
          </View>
        </Pressable>
      ) : null}
      {!lit && mark ? (
        // (usko polje: dok je natpis gore, znak je u visini vrijednosti – ne dira natpis)
        <View pointerEvents="none" style={{ position: 'absolute', right: compact ? NARROW_MARK : 12, top: compact && up ? 12 * kk : 0, bottom: 0, justifyContent: 'center', opacity: 1 - k }}>
          <Text style={[body(600), { fontSize: 11, color: active ? capInk : fills.full ? C.muted : C.dim }]}>{mark}</Text>
        </View>
      ) : null}
    </View>
  );
}

type FieldChipProps = {
  label: string;
  caption?: string;
  value: string;
  onChangeText: (v: string) => void;
  /** Što se upisuje: tekst, cijeli broj (godina) ili decimalni broj. */
  kind?: 'text' | 'int' | 'dec';
  maxLength?: number;
  /** Ponuđeni nastavak napisanog (npr. napisano „gra”, nastavak „ševina”) – vidi se u polju odmah iza napisanog. */
  ghost?: string;
  /** Prihvati ponuđeno (dodir na nastavak ili tipka Traži). */
  onAccept?: () => void;
  onFocusChange?: (focused: boolean) => void;
  /** Promjena bez prijelaza (vidi FieldShell). */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Polje tražilice u koje se piše. Dok se piše, uz napisano može stajati ponuđeni nastavak (dodir ga prihvaća). */
export const FieldChip = React.memo(function FieldChip({ label, caption, value, onChangeText, kind = 'text', maxLength, ghost, onAccept, onFocusChange, still, style }: FieldChipProps) {
  const [focus, setFocus] = useState(false);
  const kk = useK();
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  // (kad se učita font, širine se mjere iznova)
  useFontsTick();
  // brojevi: samo znamenke (godina) ili znamenke s jednim zarezom ili točkom
  const clean = (t: string) => (kind === 'int' ? t.replace(/\D/g, '') : kind === 'dec' ? t.replace(/[^\d.,]/g, '').replace(/^(\d*[.,]\d*).*$/, '$1') : t);
  return (
    <FieldShell label={label} caption={caption} lit={value.trim() !== ''} active={focus} onPress={() => input.current?.focus()} onClear={() => onChangeText('')} still={still} style={style}>
      {({ color, ink, width }) => {
        // ponuđeni nastavak stoji odmah iza napisanog: polje se s desne strane suzi za širinu nastavka, pa napisano
        // i nastavak zajedno ostaju u sredini
        let rest = ghost && width ? ghost : '';
        const tw = rest ? fieldTextWidth(value) : 0;
        let gw = rest ? fieldTextWidth(rest) : 0;
        if (rest) {
          const room = width - 2 * FIELD_PAD - tw;
          if (room < 22) rest = '';
          else if (gw > room) {
            // predug nastavak se skrati (s trotočkom)
            while (rest.length > 1 && fieldTextWidth(rest + '…') > room) rest = rest.slice(0, -1);
            rest += '…';
          }
          gw = rest ? fieldTextWidth(rest) : 0;
        }
        return (
          <>
            <TextInput
              ref={input}
              value={value}
              onChangeText={(t) => onChangeText(clean(t))}
              onFocus={() => {
                setFocus(true);
                onFocusChange?.(true);
              }}
              onBlur={() => {
                setFocus(false);
                onFocusChange?.(false);
              }}
              onSubmitEditing={() => {
                if (ghost && onAccept) onAccept();
                input.current?.blur();
              }}
              inputMode={kind === 'text' ? 'text' : kind === 'int' ? 'numeric' : 'decimal'}
              enterKeyHint="search"
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              maxLength={maxLength}
              accessibilityLabel={label}
              selectionColor={value.trim() ? ink : undefined}
              // (polje za upis mora biti iznad tekuće ispune, inače bi ona prekrila upisano)
              style={[body(700), { position: 'relative', zIndex: 1, height: 44 * kk, paddingTop: 13 * kk, paddingBottom: 0, paddingLeft: FIELD_PAD, paddingRight: FIELD_PAD + gw, textAlign: 'center', fontSize: 16, color }, FIELD_INPUT]}
            />
            {rest ? (
              <Pressable onPress={onAccept} accessibilityRole="button" accessibilityLabel={`${label}: ${value}${ghost}`} style={{ position: 'absolute', zIndex: 2, left: (width - gw + tw) / 2, top: 13 * kk, height: 31 * kk, justifyContent: 'center' }}>
                <Text numberOfLines={1} style={[body(700), { fontSize: 16, color: ink, opacity: 0.42 }, NOWRAP]}>{rest}</Text>
              </Pressable>
            ) : null}
          </>
        );
      }}
    </FieldShell>
  );
});

type PickChipProps = {
  label: string;
  caption?: string;
  /** Odabrana vrijednost kako se prikazuje (prazno = ništa nije odabrano). */
  value: string;
  /** Otvoren je popis mogućnosti ili kotačić ovog polja. */
  open: boolean;
  onPress: () => void;
  onClear: () => void;
  /** Usko polje za vrijednost poznate duljine (vidi FieldShell). */
  compact?: boolean;
  /** Promjena bez prijelaza (vidi FieldShell). */
  still?: boolean;
  /** Najveća veličina slova vrijednosti (zadano 16; npr. Vrsta malo manja, da „Pjenušavo” udobno stane). */
  valueMax?: number;
  style?: StyleProp<ViewStyle>;
};

/** Polje tražilice koje se ne upisuje, nego bira: dodir otvara popis mogućnosti ili kotačić ispod polja. */
export const PickChip = React.memo(function PickChip({ label, caption, value, open, onPress, onClear, compact, still, valueMax = 16, style }: PickChipProps) {
  const fonts = useFontsTick();
  const kk = useK();
  // usko polje: vrijednost u sredini, a samo kad bi došla do križića, malo ulijevo; preduga (npr. dug naziv sorte)
  // dobije sitnija slova ili ide u dva retka (fitValue), a tek onda trotočku
  const { side, reserve } = NARROW.value;
  const fitIn = (width: number) => fitValue(value, width - side - reserve - 1, fonts, valueMax);
  return (
    <FieldShell label={label} caption={caption} lit={value !== ''} active={open} onPress={onPress} onClear={onClear} button spoken={value ? `${label}: ${value}` : label} mark={open ? '▴' : '▾'} compact={compact} still={still} tall={compact ? (w) => fitIn(w).lines.length > 1 : undefined} style={style}>
      {({ color, width }) => {
        const fit = compact && value ? fitIn(width) : null;
        const shift = fit ? narrowShift(fit.w, width, NARROW.value) : 0;
        const size = fit ? fit.size : valueMax;
        // (dva retka: cijela visina polja, retci se ne preklapaju)
        const two = !!fit && fit.lines.length > 1;
        return (
          <View pointerEvents="none" style={{ height: 44 * kk, paddingTop: two ? 0 : 13 * kk, paddingLeft: compact ? side : FIELD_PAD, paddingRight: compact ? side + 2 * shift : FIELD_PAD, alignItems: 'center', justifyContent: 'center' }}>
            {(fit ? fit.lines : [value]).map((line, i) => (
              <Text key={i} numberOfLines={1} style={[body(700), { fontSize: size, lineHeight: two ? Math.ceil(size * 1.42) : undefined, color, maxWidth: '100%' }, NOWRAP]}>{line}</Text>
            ))}
          </View>
        );
      }}
    </FieldShell>
  );
});

type BtnProps = { label: string; onPress?: (button?: unknown) => void; kind?: 'primary' | 'ghost' | 'danger'; /** Križić („obriši”) ispred natpisa; `onPress` dobije gumb, za `erase`. */ cross?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean; /** Šansa za kapljice pri dodiru (1 = uvijek, nasumičan smjer i broj). */ drip?: number; /** Koliko je izraženija tekućina (1 = kao ostali gumbi). */ liquidBoost?: number };
/** (primjer) Polje za upis u istom materijalu kao odgovori; bez primjera samo okvir oko njega. */
export function UPolju({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const izgled = useIzgled();
  const { own, sz } = useMjera([]);
  const seed = useSeed();
  return (
    <View ref={own} style={style} {...({ dataSet: izgled && izgled.id !== 3 ? SOLID : NOT_SOLID } as object)}>
      {izgled && sz ? <Podloga s={izgled} k={0} w={sz.w} h={sz.h} seed={seed} polje /> : null}
      {children}
    </View>
  );
}
function BtnPodloga({ izgled, label, onPress, kind = 'primary', cross, style, disabled }: BtnProps & { izgled: Izgled }) {
  const { own, sz } = useMjera([label]);
  const seed = useSeed();
  const puni = kind === 'primary';
  return (
    <Pressable
      ref={own}
      onPress={() => onPress?.(own.current)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...({ dataSet: izgled.id === 3 ? NOT_SOLID : SOLID } as object)}
      style={({ pressed }) => [{ minHeight: 48, paddingLeft: 22, paddingRight: 22, paddingVertical: 5, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : pressed ? 0.8 : 1, ...(cross ? { flexDirection: 'row' as const, gap: 10 } : null) }, style, izgled.pomak ? { paddingLeft: 22 - izgled.pomak, paddingRight: 22 + izgled.pomak } : null]}
    >
      {sz ? <Podloga s={izgled} k={puni ? 1 : 0} w={sz.w} h={sz.h} seed={seed} /> : null}
      {cross ? <PenCross color={CROSS} /> : null}
      <Text style={[body(700), BOJA_GLATKO, { fontSize: 15, textAlign: 'center', color: puni ? izgled.ink : izgled.tx }]}>{label}</Text>
    </Pressable>
  );
}
export function Btn(props: BtnProps) {
  const izgled = useIzgled();
  return izgled ? <BtnPodloga {...props} izgled={izgled} /> : <BtnSada {...props} />;
}
function BtnSada({ label, onPress, kind = 'primary', cross, style, disabled, drip = 0.15, liquidBoost = 1 }: BtnProps) {

  const primary = kind === 'primary';
  const pal = usePal();
  const fills = useFills();
  const lines = useLines();
  // ispunjeni gumb je „tekući” kao odabrani odgovori; pri dodiru (uz zadanu šansu) iskoče kapljice
  const [sz, setSz] = useState<{ w: number; h: number } | null>(null);
  const seed = useSeed();
  const [fire, setFire] = useState(0);
  const [bfire, setBfire] = useState(0);
  const policy = useContext(DripCtx);
  const drops = useDrip(fire, sz ? sz.w : 0, sz ? sz.h : 0, drip >= 1 ? 'splash' : 'drip');
  const bubbles = useBubbles(bfire, sz ? sz.w : 0, sz ? sz.h : 0);
  const liquid = primary && !!sz;
  // gumb samo s crtom: val u obrubu kao na neodabranom odgovoru
  const own = useRef<React.ComponentRef<typeof View> | null>(null);
  const line = kind === 'danger' ? C.danger : lines.chip;
  useRub(own, line, primary || disabled ? 0 : 1);
  return (
    <Pressable
      ref={own}
      onPress={() => {
        // kad kapljice iskoče, radnja (npr. prijelaz na drugi ekran ili prozor) krene malo kasnije da se kapljice vide
        const fx: Fx = primary && !disabled ? (policy ? roll(policy) : Math.random() < drip ? 'drip' : null) : null;
        if (fx) {
          if (fx === 'drip') setFire((f) => f + 1);
          else setBfire((f) => f + 1);
          if (onPress) setTimeout(onPress, 260);
          return;
        }
        onPress?.(own.current);
      }}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSz((s) => (s && s.w === w && s.h === h ? s : { w, h }));
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...({ dataSet: primary ? SOLID : NOT_SOLID } as object)}
      style={({ pressed }) => [{
        // (gore i dolje: natpis u dva retka, npr. potvrda brisanja s velikim slovima, ne dira rub)
        minHeight: 48, paddingHorizontal: 20, paddingVertical: 5, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
        ...(cross ? { flexDirection: 'row' as const, gap: 10 } : null),
        backgroundColor: primary && !liquid ? pal.sel : primary ? 'transparent' : fills.button('rgba(16,8,14,0.6)'), borderWidth: primary ? 0 : 1, borderColor: line,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        zIndex: drops.length || bubbles.length ? 3 : 0
      }, style]}
    >
      {liquid ? <LiquidFill w={sz.w} h={sz.h} k={1} fill={pal.sel} seed={seed} drops={drops} boost={liquidBoost} /> : null}
      {liquid ? <BubbleLayer w={sz.w} h={sz.h} bubbles={bubbles} colour={pal.sel} /> : null}
      {cross ? <PenCross color={fills.cross} /> : null}
      <Text style={[body(700), { fontSize: 15, textAlign: cross ? 'left' : 'center', ...(cross ? { flexShrink: 1 } : null), color: primary ? pal.ink : kind === 'danger' ? (fills.full ? readable(C.danger, pal.fill) : C.danger) : pal.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style, gap = 8, wrap, center, ...rest }: ViewProps & { gap?: number; wrap?: boolean; center?: boolean }) {
  return <View {...rest} style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap', justifyContent: center ? 'center' : 'flex-start' }, style]}>{children}</View>;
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
  const gold = useGold();
  return <Text style={[body(700), { fontSize: 10, letterSpacing: 1, color: gold }]}>{t('demo').toUpperCase()}</Text>;
}

// Grozd uz ocjenu (izbor vlasnika iz prijedloga „Ikonica ocjene”, 22. 12.): pet bobica = pet bodova.
const BERRIES = [[5.8, 9.6], [12, 9.6], [18.2, 9.6], [8.9, 15], [15.1, 15]] as const;
const BERRY_R = 2.2;
const berry = (x: number, y: number) => `M${x - BERRY_R} ${y}a${BERRY_R} ${BERRY_R} 0 1 0 ${2 * BERRY_R} 0a${BERRY_R} ${BERRY_R} 0 1 0 ${-2 * BERRY_R} 0`;
const BERRY_RINGS = BERRIES.map(([x, y]) => berry(x, y)).join('');
/** Ispuna bobica za ocjenu v (0–5): pune redom, a zadnja odozdo onoliko koliko su decimale. */
const berryFill = (v: number): string =>
  BERRIES.map(([x, y], i) => {
    const f = v - i;
    if (f <= 0.005) return '';
    if (f >= 0.995) return berry(x, y);
    const top = y + BERRY_R - 2 * BERRY_R * f;
    const half = Math.sqrt(BERRY_R * BERRY_R - (top - y) * (top - y));
    return `M${(x - half).toFixed(2)} ${top.toFixed(2)}A${BERRY_R} ${BERRY_R} 0 ${f > 0.5 ? 1 : 0} 0 ${(x + half).toFixed(2)} ${top.toFixed(2)}Z`;
  }).join('');

/** Prosječna ocjena vina pored naziva (0–5, dvije decimale), uz grozd koji se puni po njoj. */
export const RatingTag = React.memo(function RatingTag({ value, size = 12, empty }: { value?: number; size?: number; /** bez ocjene se vidi prazan grozd (inače ništa) */ empty?: boolean }) {
  const gold = useGold();
  const kk = useK();
  const rated = typeof value === 'number';
  if (!rated && !empty) return null;
  const w = size * kk * 1.1;
  return (
    // (broj je prvi u stablu, a grozd se crta lijevo od njega: redak naslova se tako ravna po slovima, ne po ikonici)
    <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: size * kk * 0.36 }}>
      {rated ? <Text style={[body(700), { fontSize: size, color: gold }]}>{value.toFixed(2).replace('.', ',')}</Text> : null}
      <Svg width={w} height={(w * 16.5) / 18} viewBox="3 1.3 18 16.5" pointerEvents="none" aria-hidden>
        <Path d="M12 6V2.2M12 4.2c1.8-2.2 4.8-2 5.8-.9-1.6 2-4 2.1-5.8.9Z" stroke={gold} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {rated ? <Path d={berryFill(value)} fill={gold} /> : null}
        <Path d={BERRY_RINGS} stroke={gold} strokeWidth={1.1} fill="none" />
      </Svg>
    </View>
  );
});
