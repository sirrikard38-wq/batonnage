import React, { createContext, useContext } from 'react';
import { Pressable, StyleProp, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import { body, C, head } from '../theme';

/** Boja naglaska (zlatna s nijansom odabranog vina). */
export const AccentCtx = createContext<string>(C.gold);

type TP = TextProps & { size?: number; color?: string; w?: 400 | 500 | 600 | 700; center?: boolean; style?: StyleProp<TextStyle> };

/** Naslov (DM Serif Display). */
export function H({ size = 24, color = C.text, center, style, ...rest }: TP) {
  return <Text {...rest} style={[head, { fontSize: size, lineHeight: Math.round(size * 1.12), color, textAlign: center ? 'center' : undefined }, style]} />;
}

/** Običan tekst (Manrope). */
export function T({ size = 14, color = C.text, w = 400, center, style, ...rest }: TP) {
  return <Text {...rest} style={[body(w), { fontSize: size, lineHeight: Math.round(size * 1.45), color, textAlign: center ? 'center' : undefined }, style]} />;
}

/** Mala oznaka velikim slovima. */
export function Label({ children, color, style }: { children: React.ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  const accent = useContext(AccentCtx);
  return <Text style={[body(700), { fontSize: 11, letterSpacing: 1.8, color: color ?? accent }, style]}>{children}</Text>;
}

export function Chip({ label, on, onPress, small, dashed, accessibilityLabel }: { label: string; on?: boolean; onPress?: () => void; small?: boolean; dashed?: boolean; accessibilityLabel?: string }) {
  const accent = useContext(AccentCtx);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      accessibilityLabel={accessibilityLabel || label}
      style={({ pressed }) => ({
        minHeight: small ? 34 : 40,
        paddingHorizontal: small ? 12 : 14,
        borderRadius: 999,
        borderWidth: 1,
        borderStyle: dashed ? 'dashed' : 'solid',
        borderColor: on ? accent : dashed ? C.dim : C.chipLine,
        backgroundColor: on ? accent : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
        ...(on ? { shadowColor: accent, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } } : null)
      })}
    >
      <Text style={[body(on ? 700 : 500), { fontSize: small ? 12 : 14, color: on ? C.goldInk : C.text2 }]}>{label}</Text>
    </Pressable>
  );
}

export function Btn({ label, onPress, kind = 'primary', style, disabled }: { label: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'danger'; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const primary = kind === 'primary';
  const accent = useContext(AccentCtx);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [{
        minHeight: 48, paddingHorizontal: 20, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
        backgroundColor: primary ? accent : 'transparent', borderWidth: primary ? 0 : 1, borderColor: kind === 'danger' ? C.danger : C.chipLine,
        opacity: disabled ? 0.5 : pressed ? 0.8 : 1
      }, style]}
    >
      <Text style={[body(700), { fontSize: 15, color: primary ? C.goldInk : kind === 'danger' ? C.danger : C.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style, gap = 8, wrap, center }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; wrap?: boolean; center?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap', justifyContent: center ? 'center' : 'flex-start' }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: C.line }} />;
}
