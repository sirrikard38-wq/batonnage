import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleProp, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import { body, C, head, mix, Palette, paletteFor } from '../theme';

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

export function Chip({ label, on, onPress, small, dashed, accessibilityLabel }: { label: string; on?: boolean; onPress?: () => void; small?: boolean; dashed?: boolean; accessibilityLabel?: string }) {
  const pal = usePal();
  // ispuna, rub, sjaj i boja slova pale se zajedno i glatko
  const k = useLit(!!on);
  const offText = pal.wine ? pal.text : C.text2;
  const offLine = dashed ? C.dim : C.chipLine;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      accessibilityLabel={accessibilityLabel || label}
      style={({ pressed }) => ({
        minHeight: small ? 34 : 40,
        paddingHorizontal: small ? 11 : 12,
        borderRadius: 999,
        borderWidth: 1,
        borderStyle: dashed ? 'dashed' : 'solid',
        borderColor: k >= 1 ? pal.sel : mix(offLine, pal.sel, k),
        backgroundColor: k <= 0 ? 'transparent' : pal.sel + alphaHex(k),
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
        ...(k > 0 ? { shadowColor: pal.sel, shadowOpacity: 0.35 * k, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } } : null)
      })}
    >
      {/* širinu uvijek drži podebljani (nevidljivi) natpis – odabir ne mijenja veličinu gumba ni pomiče redak */}
      <View>
        <Text style={[body(700), { fontSize: small ? 12 : 14, opacity: 0 }]} accessibilityElementsHidden importantForAccessibility="no">{label}</Text>
        <Text style={[body(on ? 700 : 500), { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: small ? 12 : 14, color: k >= 1 ? pal.ink : mix(offText, pal.ink, k) }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

export function Btn({ label, onPress, kind = 'primary', style, disabled }: { label: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'danger'; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const primary = kind === 'primary';
  const pal = usePal();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [{
        minHeight: 48, paddingHorizontal: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
        backgroundColor: primary ? pal.sel : 'transparent', borderWidth: primary ? 0 : 1, borderColor: kind === 'danger' ? C.danger : C.chipLine,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1
      }, style]}
    >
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
