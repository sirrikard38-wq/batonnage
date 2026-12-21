// Čaše: crteži u koordinatama 120 × 200 (SVG viewBox).
import type { L, WineType } from './form';
import PROFILES from './glass-profiles.json';
import type { GlassKind } from '../components/bg/wine';

export type GlassShape = {
  id: string;
  /** Oblik koji se za ovu čašu crta u pozadinama (bg/wine.ts) – obavezan, da nijedna čaša ne ostane bez svog oblika. */
  kind: GlassKind;
  name: L;
  outline: string;
  inner: string;
  stem: string;
  extra?: string;
  hi?: string;
  yTop: number;
  yBot: number;
  bubbles?: boolean;
  /** Polovica unutarnje širine u 41 točki, od dna (yBot) prema vrhu (yTop). */
  prof?: number[];
};

export const GLASSES: GlassShape[] = [
  { id: 'iso', kind: 'iso', name: { hr: 'ISO degustacijska', en: 'ISO tasting glass' }, outline: 'M44 22 C40 42 30 60 31 82 C32 102 46 114 60 114 C74 114 88 102 89 82 C90 60 80 42 76 22', inner: 'M46.5 24 C42.5 43.5 33 60.5 34 82 C35 100 47.5 111.5 60 111.5 C72.5 111.5 85 100 86 82 C87 60.5 77.5 43.5 73.5 24 Z', stem: 'M60 114 V176 M40 181 C48 177.5 72 177.5 80 181', yTop: 40, yBot: 111.5, hi: 'M38 56 C35 70 36 86 42 96' },
  { id: 'bordeaux', kind: 'bordeaux', name: { hr: 'Bordeaux', en: 'Bordeaux' }, outline: 'M36 10 C34 42 26 72 28 94 C30 116 44 126 60 126 C76 126 90 116 92 94 C94 72 86 42 84 10', inner: 'M38.5 12 C36.5 43 29 72 31 94 C33 113.5 45.5 123.5 60 123.5 C74.5 123.5 87 113.5 89 94 C91 72 83.5 43 81.5 12 Z', stem: 'M60 126 V182 M38 187 C46 183.5 74 183.5 82 187', yTop: 40, yBot: 123.5, hi: 'M34 40 C31 62 31 86 36 104' },
  { id: 'burgundija', kind: 'burgundy', name: { hr: 'Burgundija (balon)', en: 'Burgundy (balloon)' }, outline: 'M42 16 C30 36 14 62 16 86 C18 110 38 122 60 122 C82 122 102 110 104 86 C106 62 90 36 78 16', inner: 'M44 18.5 C32.5 37 17 62 19 86 C21 108 40 119.5 60 119.5 C80 119.5 99 108 101 86 C103 62 87.5 37 76 18.5 Z', stem: 'M60 122 V180 M36 185 C44 181.5 76 181.5 84 185', yTop: 56, yBot: 119.5, hi: 'M26 62 C22 76 23 92 30 104' },
  { id: 'tulipan', kind: 'tulipan', name: { hr: 'Tulipan za bijelo', en: 'White wine tulip' }, outline: 'M42 14 C40 44 36 74 38 94 C40 112 50 120 60 120 C70 120 80 112 82 94 C84 74 80 44 78 14', inner: 'M44.5 16 C42.5 45 39 74 41 94 C43 110 51 117.5 60 117.5 C69 117.5 77 110 79 94 C81 74 77.5 45 75.5 16 Z', stem: 'M60 120 V184 M42 189 C49 185.5 71 185.5 78 189', yTop: 44, yBot: 117.5, hi: 'M47 34 C45 56 45 80 48 98' },
  { id: 'flauta', kind: 'flute', name: { hr: 'Flauta za pjenušce', en: 'Sparkling flute' }, outline: 'M48 8 C47 42 46 82 48 106 C50 122 55 128 60 128 C65 128 70 122 72 106 C74 82 73 42 72 8', inner: 'M50 10 C49 43 48.5 82 50.5 106 C52 120 56 125.5 60 125.5 C64 125.5 68 120 69.5 106 C71.5 82 71 43 70 10 Z', stem: 'M60 128 V186 M44 191 C50 188 70 188 76 191', yTop: 24, yBot: 125.5, hi: 'M53 24 C52 50 52 80 54 102', bubbles: true },
  { id: 'coupe', kind: 'coupe', name: { hr: 'Coupe', en: 'Coupe' }, outline: 'M12 58 C14 80 36 94 60 94 C84 94 106 80 108 58', inner: 'M15 60 C17 78 38 91.5 60 91.5 C82 91.5 103 78 105 60 Z', stem: 'M60 94 V178 M38 183 C46 179.5 74 179.5 82 183', extra: 'M55 128 a5 6 0 1 0 10 0 a5 6 0 1 0 -10 0 M12 58 C30 64 90 64 108 58', yTop: 62, yBot: 91.5, hi: 'M24 68 C29 77 36 82 44 85' },
  { id: 'bez_stalka', kind: 'bez_stalka', name: { hr: 'Bez stalka', en: 'Stemless' }, outline: 'M30 54 C24 88 24 128 34 154 C40 170 52 174 60 174 C68 174 80 170 86 154 C96 128 96 88 90 54', inner: 'M32.5 56 C27 89 27 128 37 153 C42.5 167 53 171.5 60 171.5 C67 171.5 77.5 167 83 153 C93 128 93 89 87.5 56 Z', stem: '', extra: 'M42 180 H78', yTop: 82, yBot: 171.5, hi: 'M37 72 C33 96 34 124 41 146' },
  { id: 'dekanter', kind: 'dekanter', name: { hr: 'Dekanter', en: 'Decanter' }, outline: 'M52 10 V42 C52 58 44 72 30 92 C16 112 14 142 26 162 C34 174 86 174 94 162 C106 142 104 112 90 92 C76 72 68 58 68 42 V10', inner: 'M54.5 12 V42 C54.5 59 46.5 74 32.5 94 C19.5 113 17.5 141 28.5 160 C35.5 170.5 84.5 170.5 91.5 160 C102.5 141 100.5 113 87.5 94 C73.5 74 65.5 59 65.5 42 V12 Z', stem: 'M47 8 H73', yTop: 100, yBot: 170.5, hi: 'M27 114 C22 128 23 146 31 158' },
  { id: 'kristal', kind: 'kristal', name: { hr: 'Kristalni pehar', en: 'Crystal goblet' }, outline: 'M34 16 L30 62 L44 106 L60 112 L76 106 L90 62 L86 16', inner: 'M36.5 18 L32.8 62 L45.8 103.5 L60 109 L74.2 103.5 L87.2 62 L83.5 18 Z', stem: 'M56 112 V170 M64 112 V170 M38 184 L48 172 H72 L82 184 Z', extra: 'M30 62 H90 M44 106 L50 62 L60 112 L70 62 L76 106', yTop: 34, yBot: 109, hi: 'M39 26 L36 56' },
  { id: 'desertna', kind: 'desertna', name: { hr: 'Desertna', en: 'Dessert glass' }, outline: 'M46 50 C42 68 38 84 42 98 C46 108 52 112 60 112 C68 112 74 108 78 98 C82 84 78 68 74 50', inner: 'M48 52 C44.5 69 41 84 44.8 97 C48 106 53 109.5 60 109.5 C67 109.5 72 106 75.2 97 C79 84 75.5 69 72 52 Z', stem: 'M60 112 V174 M44 179 C50 176 70 176 76 179', yTop: 62, yBot: 109.5, hi: 'M50 62 C48 74 48 86 51 96' }
];

GLASSES.forEach((g) => {
  g.prof = (PROFILES as Record<string, number[]>)[g.id];
});

export const GLASS_BY_ID: Record<string, GlassShape> = Object.fromEntries(GLASSES.map((g) => [g.id, g]));

/**
 * Visina tekućine (0–1 od dna do najviše razine) za zadani udio volumena (0–1).
 * Čaša je zamišljena kao rotacijsko tijelo: volumen sloja raste s kvadratom polumjera.
 */
export function heightForVolume(g: GlassShape, f: number): number {
  const p = g.prof;
  if (!p || p.length < 2) return f;
  const v = Math.max(0, Math.min(1, f));
  const cum: number[] = [0];
  for (let i = 1; i < p.length; i++) {
    const r = (p[i - 1] + p[i]) / 2;
    cum.push(cum[i - 1] + r * r);
  }
  const total = cum[cum.length - 1] || 1;
  const target = v * total;
  for (let i = 1; i < cum.length; i++) {
    if (cum[i] >= target) {
      const part = (target - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      return (i - 1 + part) / (p.length - 1);
    }
  }
  return 1;
}

/** Polovica unutarnje širine čaše na visini h (0 = dno, 1 = vrh tekućine). */
export function halfWidthAt(g: GlassShape, h: number): number {
  const p = g.prof;
  if (!p) return 10;
  const x = Math.max(0, Math.min(1, h)) * (p.length - 1);
  const i = Math.floor(x);
  return i >= p.length - 1 ? p[p.length - 1] : p[i] + (p[i + 1] - p[i]) * (x - i);
}

/** Čaša koja se pokazuje kad korisnik još nije odabrao svoju. */
export function defaultGlass(type?: WineType): GlassShape {
  const id = type === 'crno' ? 'burgundija' : type === 'pjenusavo' ? 'flauta' : type === 'desertno' ? 'desertna' : type === 'rose' ? 'iso' : 'tulipan';
  return GLASS_BY_ID[id];
}

/** Boje vina za prikaz tekućine u čaši. */
export const WINE_COLOURS: Record<string, string> = {
  zelenkastozuta: '#D6D67A', slamnatozuta: '#E8CF6A', zlatnozuta: '#E2B23C', jantarnozuta: '#C98A2B',
  svijetloruzicasta: '#F4B6C2', losos: '#F19A85', kozica_luka: '#D9875E', tresnja: '#D2405E',
  ljubicasta: '#5B1A4A', rubin: '#9B1B30', granat: '#7A1F2B', cigla: '#8E3B26', narancastocrvena: '#A3492A'
};

export function wineColour(type: WineType | undefined, boja?: string): string {
  if (boja && WINE_COLOURS[boja]) return WINE_COLOURS[boja];
  return type === 'crno' ? '#7A1F2B' : type === 'rose' ? '#F19A85' : '#E8CF6A';
}
