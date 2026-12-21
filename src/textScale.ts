import { StyleProp, StyleSheet, TextStyle } from 'react-native';
import { useApp } from './store';

// Faktor i izvan komponenti (mjerila širine teksta): mjerenje množi širinu faktorom, pa sve funkcije za
// „stane u redak” računaju sa slovima kakva se stvarno vide, a veličine koje vraćaju ostaju u izvornim jedinicama.
let K = 1 + useApp.getState().textScale / 100;
const subs = new Set<() => void>();
export const getK = (): number => K;
/** Poziva se kad se postavka promijeni (nakon što je faktor ažuriran); vraća odjavu. */
export function onScaleChange(f: () => void): () => void {
  subs.add(f);
  return () => void subs.delete(f);
}
useApp.subscribe((s) => {
  const k = 1 + s.textScale / 100;
  if (k === K) return;
  K = k;
  subs.forEach((f) => f());
});

/** Faktor množenja slova (1, 1.05 … 1.35); komponenta se zbog toga sama osvježi kad se postavka promijeni. */
export const useK = (): number => 1 + useApp((s) => s.textScale) / 100;

/** Stil s pomnoženim fontSize, lineHeight i letterSpacing (gdje su zadani). */
export function scaleStyle(style: StyleProp<TextStyle>, k: number): TextStyle {
  const f = { ...(StyleSheet.flatten(style) || {}) } as Record<string, unknown>;
  for (const key of ['fontSize', 'lineHeight', 'letterSpacing']) if (typeof f[key] === 'number') f[key] = (f[key] as number) * k;
  return f as TextStyle;
}
