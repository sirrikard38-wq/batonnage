import { Platform, TextStyle } from 'react-native';

export const C = {
  page: '#0D070D',
  bg: '#140B14',
  panel: '#1C0F19',
  panel2: '#24141F',
  line: '#2A1A28',
  line2: '#3A2433',
  chipLine: '#4A3343',
  text: '#F5EDE6',
  text2: '#E9DDE4',
  muted: '#B8A7B3',
  dim: '#8C7484',
  gold: '#F0C27B',
  goldInk: '#1A0E12',
  glassInk: '#2B1A26',
  danger: '#E07A7A'
};

const WEB_BODY = 'Manrope, system-ui, -apple-system, Segoe UI, sans-serif';
const WEB_HEAD = "'DM Serif Display', Georgia, serif";

type W = 400 | 500 | 600 | 700;
const NATIVE_BODY: Record<W, string> = {
  400: 'Manrope_400Regular',
  500: 'Manrope_500Medium',
  600: 'Manrope_600SemiBold',
  700: 'Manrope_700Bold'
};

/** Font za velike naslove (DM Serif Display). */
export const head: TextStyle = Platform.OS === 'web' ? { fontFamily: WEB_HEAD, fontWeight: '400' } : { fontFamily: 'DMSerifDisplay_400Regular' };

/** Font za tekst (Manrope) zadane debljine. */
export function body(w: W = 400): TextStyle {
  return Platform.OS === 'web' ? { fontFamily: WEB_BODY, fontWeight: String(w) as TextStyle['fontWeight'] } : { fontFamily: NATIVE_BODY[w] };
}

export const MAX_W = 480;

/** Obitelj fonta naslova za SVG tekst. */
export const HEAD_FAMILY = Platform.OS === 'web' ? WEB_HEAD : 'DMSerifDisplay_400Regular';

/** Miješanje dviju boja (t = udio druge boje). */
export function mix(a: string, b: string, t: number): string {
  const h = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const A = h(a);
  const B = h(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Naglasak (sve što svijetli) s 20 % nijanse boje vina. */
export const accentFor = (wineColour: string) => mix(C.gold, wineColour, 0.2);
