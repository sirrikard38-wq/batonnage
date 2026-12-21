import React, { forwardRef } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, TextProps, TextInputProps } from 'react-native';
import { Text as SvgText, TextProps as SvgTextProps } from 'react-native-svg';
import { scaleStyle, useK } from '../textScale';

/**
 * Tekst koji prati postavku „Veličina slova”: fontSize, lineHeight i letterSpacing množe se faktorom (1 + %/100).
 * Svi tekstovi u aplikaciji idu kroz ovo (T, H i izravni Text), pa promjena postavke odmah osvježi sve zaslone.
 */
export const Text = forwardRef<React.ComponentRef<typeof RNText>, TextProps>(function Text({ style, ...rest }, ref) {
  const k = useK();
  return <RNText ref={ref} {...rest} style={k === 1 ? style : scaleStyle(style, k)} />;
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
