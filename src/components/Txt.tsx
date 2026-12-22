import React, { forwardRef } from 'react';
import { Platform, StyleSheet, Text as RNText, TextInput as RNTextInput, TextProps, TextInputProps, TextStyle } from 'react-native';
import { Text as SvgText, TextProps as SvgTextProps } from 'react-native-svg';
import { scaleStyle, useK } from '../textScale';

const WEB = Platform.OS === 'web';
const NOWRAP = { whiteSpace: 'nowrap' } as unknown as TextStyle;

/**
 * Natpis koji se smije skratiti (`numberOfLines={1}`) na webu ima „overflow: hidden”, a on reže točno po rubu okvira:
 * odreže repove slova (j, g) kad je redak nizak i tamnu sjenu oko slova. Zato se okvir sa svih strana proširi za AIR, a
 * razmak se za isto toliko smanji – raspored i mjesto skraćivanja ostaju isti. Prošireni dio ne hvata dodir.
 */
const AIR = 12;
function airy(style: TextProps['style'], tappable: boolean): TextProps['style'] {
  const s = (StyleSheet.flatten(style) || {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { maxWidth: wider(s.maxWidth ?? '100%') };
  if (s.width !== undefined) out.width = wider(s.width);
  for (const [side, axis] of [['Top', 'Vertical'], ['Bottom', 'Vertical'], ['Left', 'Horizontal'], ['Right', 'Horizontal']]) {
    const m = s['margin' + side] ?? s['margin' + axis] ?? s.margin ?? 0;
    const p = s['padding' + side] ?? s['padding' + axis] ?? s.padding ?? 0;
    if (typeof m !== 'number' || typeof p !== 'number') return style;
    out['margin' + side] = m - AIR;
    out['padding' + side] = p + AIR;
  }
  if (!tappable) out.pointerEvents = 'none';
  return [style, out as TextStyle];
}
const wider = (v: unknown) => (typeof v === 'number' ? v + 2 * AIR : `calc(${String(v)} + ${2 * AIR}px)`);

/**
 * Tekst koji prati postavku „Veličina slova”: fontSize, lineHeight i letterSpacing množe se faktorom (1 + %/100).
 * Svi tekstovi u aplikaciji idu kroz ovo (T, H i izravni Text), pa promjena postavke odmah osvježi sve zaslone.
 *
 * `oneLine`: natpis u jednom retku koji uvijek stane (veličina mu je izračunana prema mjestu). Za njega ne ide
 * `numberOfLines`: na webu bi dobio i „overflow: hidden”, koji tamnu sjenu slova odreže u vidljiv pravokutnik.
 */
export const Text = forwardRef<React.ComponentRef<typeof RNText>, TextProps & { oneLine?: boolean }>(function Text({ style, oneLine, ...rest }, ref) {
  const k = useK();
  const own = k === 1 ? style : scaleStyle(style, k);
  if (!WEB) return <RNText ref={ref} numberOfLines={oneLine ? 1 : undefined} {...rest} style={own} />;
  // (natpis koji se mjeri ostaje kakav jest – mjera mora biti širina samog teksta)
  const cut = rest.numberOfLines === 1 && !rest.onLayout;
  return <RNText ref={ref} {...rest} style={oneLine ? [own, NOWRAP] : cut ? airy(own, !!rest.onPress) : own} />;
});

/** Polje za upis: slova (i zadani lineHeight) rastu s postavkom; visine polja skalira pozivatelj (useK). */
export const TextInput = forwardRef<React.ComponentRef<typeof RNTextInput>, TextInputProps>(function TextInput({ style, ...rest }, ref) {
  const k = useK();
  return <RNTextInput ref={ref} {...rest} style={k === 1 ? style : scaleStyle(style, k)} />;
});

/** SVG natpis koji se čita (fontSize i letterSpacing rastu s postavkom). */
export function SText({ fontSize, letterSpacing, ...rest }: SvgTextProps) {
  const k = useK();
  const mul = (v: unknown) => (typeof v === 'number' ? v * k : typeof v === 'string' && v !== '' && !isNaN(+v) ? +v * k : v);
  return <SvgText {...rest} fontSize={mul(fontSize) as SvgTextProps['fontSize']} letterSpacing={mul(letterSpacing) as SvgTextProps['letterSpacing']} />;
}
export { StyleSheet };
