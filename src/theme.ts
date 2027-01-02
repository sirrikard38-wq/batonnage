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

const WEB_BODY = "'Batonnage Znakovi', " + 'Manrope, system-ui, -apple-system, Segoe UI, sans-serif';
const WEB_HEAD = "'DM Serif Display', Georgia, serif";
// (prvi ima samo slovo đ – u Playballu je na tom mjestu islandsko ð; vidi `components/pero.ts`)
const WEB_PEN = "'Batonnage Pero', 'Playball', 'DM Serif Display', Georgia, serif";

type W = 400 | 500 | 600 | 700 | 800;
const NATIVE_BODY: Record<W, string> = {
  400: 'Manrope_400Regular',
  500: 'Manrope_500Medium',
  600: 'Manrope_600SemiBold',
  700: 'Manrope_700Bold',
  800: 'Manrope_800ExtraBold'
};

/** Font za velike naslove (DM Serif Display). */
export const head: TextStyle = Platform.OS === 'web' ? { fontFamily: WEB_HEAD, fontWeight: '400' } : { fontFamily: 'DMSerifDisplay_400Regular' };

/** Font pisan perom (Playball): nazivi i podaci o vinu u analizi, ispišu se pri ulasku (`components/pero.ts`). */
export const pen: TextStyle = Platform.OS === 'web' ? { fontFamily: WEB_PEN, fontWeight: '400' } : head;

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

const WHITE = '#FFFFFF';

function chan(c: number) {
  const x = c / 255;
  return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}
/** Relativna svjetlina boje (WCAG). */
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}
/** Omjer kontrasta dviju boja (WCAG). */
export function contrast(a: string, b: string): number {
  const A = luminance(a);
  const B = luminance(b);
  return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05);
}
/** Posvijetli boju prema bijeloj tek toliko da tekst na pozadini ostane čitljiv. */
export function readable(c: string, bg = C.bg, min = 4.5): string {
  let out = c;
  for (let t = 0.05; contrast(out, bg) < min && t <= 1.001; t += 0.05) out = mix(c, WHITE, t);
  return out;
}

/** Boje sučelja: zlatne izvan vina, a uz otvoreno vino u boji tog vina. */
export type Palette = {
  wine: boolean;
  /** Slova (bijela i u boji): 60–70 % boje vina, jače što su dalje od kotača s čašom. */
  text: string;
  /** Sporedni (sivi) tekst. */
  muted: string;
  /** Sve odabrano – ispuna, lukovi, aktivna kategorija i kartica: jedna boja, malo jača od slova. */
  sel: string;
  /** Ista boja kao sel, kad je napisana kao tekst. */
  selText: string;
  /** Slova na ispuni sel. */
  ink: string;
  /** Ispuna odabranog na kojoj se čitaju bijela slova (analiza): `sel`, a kod svijetlih vina isto vino u dubljem sloju. */
  deep: string;
  /** Koliko bijela slova na `deep` trebaju tamnu sjenu (0–1). */
  shade: number;
  /** Puna tema: podloga neodabranog gumba i polja – tamna, neprozirna nijansa iste boje. */
  fill: string;
  /** Puna tema: podloga okvira (još malo tamnija, da se gumbi u njemu razaznaju). */
  box: string;
};

/**
 * „Točno” u kvizu: uvijek zlatno, neovisno o boji teme – crvenkasta boja teme (crno, rosé) inače bi se
 * stopila s crvenom za „netočno”. (Namjerno nije isti zapis kao C.gold, da je tekst ne prevede u boju teme.)
 */
export const RIGHT = '#F0C27C';

/** Isti ton boje `c`, zadane svjetline (HSL) i najviše `sMax` zasićenosti. */
function shade(c: string, l: number, sMax: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const hi = Math.max(r, g, b);
  const lo = Math.min(r, g, b);
  const d = hi - lo;
  const s0 = d ? d / (1 - Math.abs(hi + lo - 1)) : 0;
  const h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const a = Math.min(s0, sMax) * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h * 2) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return '#' + f(0) + f(8) + f(4);
}
/**
 * Podloge pune teme: tamna nijansa istog tona kao boja teme ili vina (crveno → tamno bordo, zlatno → tamno zlatno). Potamni se
 * koliko treba da se sva slova koja mogu stajati na njoj čitaju (najmanje 4,5 : 1).
 */
function fills(sel: string, ...texts: string[]): { fill: string; box: string } {
  let l = 0.2;
  while (l > 0.1 && texts.some((x) => contrast(x, shade(sel, l, 0.55)) < 4.5)) l -= 0.01;
  return { fill: shade(sel, l, 0.55), box: shade(sel, l * 0.68, 0.5) };
}

/**
 * Ispuna u boji vina `c` za bijela slova (vlasnik, 31. 12.: „samo neka font bude bijeli”). Tamna vina ostaju kakva jesu; na
 * svijetlima se bijela slova ne bi vidjela (1,4 : 1), pa je ispuna isto vino u dubljem sloju – najprije bez dodane bijele, a
 * dalje svaki kanal pada kao svjetlo kroz deblju tekućinu –, i to samo koliko treba.
 */
const WHITE_ON = 2;
function deepWine(c: string): { deep: string; shade: number } {
  const at = (u: number) => (u <= 1 ? mix(WHITE, c, 0.75 + 0.25 * u) : '#' + [1, 3, 5].map((i) => Math.round(255 * (parseInt(c.slice(i, i + 2), 16) / 255) ** u).toString(16).padStart(2, '0')).join(''));
  let lo = 0;
  let hi = 5;
  if (contrast(WHITE, at(0)) >= WHITE_ON) hi = 0;
  else for (let i = 0; i < 9; i++) {
    const m = (lo + hi) / 2;
    if (contrast(WHITE, at(m)) >= WHITE_ON) hi = m;
    else lo = m;
  }
  const deep = at(hi);
  return { deep, shade: Math.max(0, Math.min(1, (4.6 - contrast(WHITE, deep)) / 2.2)) };
}

export const GOLD_PALETTE: Palette = { wine: false, text: C.text, muted: C.muted, sel: C.gold, selText: C.gold, ink: C.goldInk, ...deepWine(C.gold), ...fills(C.gold, C.text2, C.muted) };

/**
 * Boja teme (postavka „Boja teme”): naglasna boja aplikacije izvan otvorenog vina – ispune odabranog, obrubi u
 * boji, ikone, tekućine. Zovu se kao vrste vina i u njihovim su bojama; zadana je dosadašnja zlatna (bijelo).
 * Sve su dovoljno svijetle da se čitaju i kao slova na tamnoj podlozi i kao ispuna s tamnim slovima.
 * Pjenušavo nije boja nego dodatak bilo kojoj od njih (postavka `sparkling`, components/pjena.tsx).
 */
export type AccentId = 'bijelo' | 'rose' | 'crno' | 'desertno';
export const ACCENT_IDS: AccentId[] = ['bijelo', 'rose', 'crno', 'desertno'];
export const ACCENTS: Record<AccentId, string> = { bijelo: C.gold, rose: '#F4A090', crno: '#DB5670', desertno: '#E0903A' };
/**
 * Nijanse unutar vrste (ispod vrsta u postavkama): iste kao „Boja” u novoj analizi. Bijele i ružičaste su upravo boje
 * vina (WINE_COLOURS); tamne crvene su osvijetljene u istom tonu, jer se kao slova na tamnoj podlozi ne bi čitale.
 */
const WHITE_HUES = { zelenkastozuta: '#D6D67A', slamnatozuta: '#E8CF6A', zlatnozuta: '#E2B23C', jantarnozuta: '#C98A2B' };
export const ACCENT_HUES: Record<AccentId, Record<string, string>> = {
  bijelo: WHITE_HUES,
  rose: { svijetloruzicasta: '#F4B6C2', losos: '#F19A85', kozica_luka: '#D9875E', tresnja: '#E8587A' },
  crno: { ljubicasta: '#C06BB0', rubin: '#E0455F', granat: '#C4666F', cigla: '#C9735A', narancastocrvena: '#E2683F' },
  desertno: WHITE_HUES
};
/** Naglasna boja: odabrana nijansa, a dok nije odabrana, osnovna boja vrste. */
export const accentColour = (id: AccentId, hue?: string | null): string => (hue && ACCENT_HUES[id]?.[hue]) || ACCENTS[id] || C.gold;
const accentPals = new Map<string, Palette>();
/** Paleta izvan vina u zadanoj boji teme. */
export function accentPalette(c: string): Palette {
  let p = accentPals.get(c);
  if (!p) accentPals.set(c, (p = c === C.gold ? GOLD_PALETTE : { ...GOLD_PALETTE, sel: c, selText: c, ...deepWine(c), ...fills(c, C.text2, C.muted) }));
  return p;
}

const palCache = new Map<string, Palette>();

/** Paleta za vino (boja iz WINE_COLOURS) na udaljenosti d (0 = uz kotač, 1 = najdalje). */
export function paletteFor(wine: string | null | undefined, d = 0.5): Palette {
  if (!wine) return GOLD_PALETTE;
  const dd = Math.max(0, Math.min(1, d));
  const key = wine + ':' + dd.toFixed(2);
  const hit = palCache.get(key);
  if (hit) return hit;
  const sel = mix(WHITE, wine, 0.75);
  // slova: osnovno miješanje (60–70 % boje vina), pa 15 %, 20 % i još 10 % bjelje
  const text = readable(mix(mix(mix(mix(WHITE, wine, 0.6 + 0.1 * dd), WHITE, 0.15), WHITE, 0.2), WHITE, 0.1));
  const muted = readable(mix(mix(mix(mix(C.muted, wine, 0.3), WHITE, 0.15), WHITE, 0.2), WHITE, 0.1));
  const selText = readable(mix(mix(mix(sel, WHITE, 0.15), WHITE, 0.2), WHITE, 0.1));
  const pal: Palette = {
    wine: true,
    text,
    muted,
    sel,
    selText,
    ink: contrast(C.goldInk, sel) >= contrast(WHITE, sel) ? C.goldInk : WHITE,
    ...deepWine(wine),
    ...fills(wine, text, muted)
  };
  if (palCache.size > 600) palCache.clear(); // među-boje animacije ne smiju puniti memoriju
  palCache.set(key, pal);
  return pal;
}
