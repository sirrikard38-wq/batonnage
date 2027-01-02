// Čaše: crteži u koordinatama 120 × 200 (SVG viewBox).
import { answersOf, type L, type WineType } from './form';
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
  { id: 'iso', kind: 'iso', name: { hr: 'ISO degustacijska', en: 'ISO tasting glass' }, outline: 'M37.4 20 C35.6 29.3 33.4 38.4 32 47.8 30.6 57.1 28.1 66.5 28.9 75.9 29.7 85.2 30.9 95.4 36.7 102.8 42.2 109.7 51.1 115.5 60 115.5 68.9 115.5 77.8 109.7 83.3 102.8 89.1 95.4 90.3 85.2 91.1 75.9 91.9 66.5 89.4 57.1 88 47.8 86.6 38.4 84.4 29.3 82.6 20', inner: 'M39.2 22.1 C37.6 30.9 35.8 39.6 34.5 48.4 33.2 57.3 30.7 66.1 31.4 75 32 83.8 33 93.6 38.3 100.6 43.3 107.3 51.7 113 60 113 68.3 113 76.7 107.3 81.7 100.6 87 93.6 88 83.8 88.6 75 89.3 66.1 86.8 57.3 85.5 48.4 84.2 39.6 82.4 30.9 80.8 22.1 Z', stem: 'M60 115.5 V176 M29.6 181 C41.8 177.5 78.2 177.5 90.4 181', yTop: 45, yBot: 113, hi: 'M37.9 48.7 C37.1 53.8 36 58.8 35.5 63.9 35 69 34.3 74.2 34.8 79.2 35.3 84.4 37.3 89.4 38.6 94.5' },
  { id: 'bordeaux', kind: 'bordeaux', name: { hr: 'Bordeaux', en: 'Bordeaux' }, outline: 'M34 10 C32.2 19.5 29.9 29 28.6 38.5 27.2 48.1 24.3 57.8 25.6 67.4 26.9 76.9 30 86.8 36.2 94.1 42.2 101.1 50.9 107.7 60 107.7 69.1 107.7 77.8 101.1 83.8 94.1 90 86.8 93.1 76.9 94.4 67.4 95.7 57.8 92.8 48.1 91.4 38.5 90.1 29 87.8 19.5 86 10', inner: 'M35.8 12.1 C34.2 21.1 32.3 30.1 31 39.2 29.7 48.3 26.9 57.5 28.1 66.6 29.3 75.6 32.1 84.9 37.9 91.9 43.4 98.6 51.4 105.2 60 105.2 68.6 105.2 76.6 98.6 82.1 91.9 87.9 84.9 90.7 75.6 91.9 66.6 93.1 57.5 90.3 48.3 89 39.2 87.7 30.1 85.8 21.1 84.2 12.1 Z', stem: 'M60 107.7 V182 M29.4 187 C41.6 183.5 78.4 183.5 90.6 187', yTop: 35, yBot: 105.2, hi: 'M34.4 39.3 C33.6 44.5 32.4 49.7 31.9 55 31.5 60.2 30.8 65.5 31.6 70.6 32.6 76.1 35.3 81 37.2 86.2' },
  { id: 'burgundija', kind: 'burgundy', name: { hr: 'Burgundija (balon)', en: 'Burgundy (balloon)' }, outline: 'M32.8 14 C30.1 22.7 26.5 31.1 24.6 40 22.7 48.9 19.4 58.2 21.3 67 23.2 75.8 28.3 84.4 35.2 90.1 42 95.7 51.2 99.2 60 99.2 68.8 99.2 78 95.7 84.8 90.1 91.7 84.4 96.8 75.8 98.7 67 100.6 58.2 97.3 48.9 95.4 40 93.5 31.1 89.9 22.7 87.2 14', inner: 'M34.1 16.4 C31.7 24.6 28.6 32.7 26.9 41.1 25.2 49.4 22 58.1 23.7 66.4 25.5 74.7 30.4 82.7 36.8 88.1 43.2 93.3 51.8 96.7 60 96.7 68.2 96.7 76.8 93.3 83.2 88.1 89.6 82.7 94.5 74.7 96.3 66.4 98 58.1 94.8 49.4 93.1 41.1 91.4 32.7 88.3 24.6 85.9 16.4 Z', stem: 'M60 99.2 V180 M28.5 185 C41.1 181.5 78.9 181.5 91.5 185', yTop: 36, yBot: 96.7, hi: 'M30.7 39.6 C29.6 44.1 28.2 48.6 27.5 53.2 26.9 57.7 26 62.4 26.9 66.8 27.9 71.7 30.9 75.9 33 80.5' },
  { id: 'tulipan', kind: 'tulipan', name: { hr: 'Tulipan za bijelo', en: 'White wine tulip' }, outline: 'M36.7 14 C35.1 22.8 33.1 31.6 31.8 40.5 30.6 49.3 28.5 58.3 29.3 67.2 30.2 76.1 31.2 86 36.9 92.9 42.4 99.6 51.4 104.5 60 104.5 68.6 104.5 77.6 99.6 83.1 92.9 88.8 86 89.8 76.1 90.7 67.2 91.5 58.3 89.4 49.3 88.2 40.5 86.9 31.6 84.9 22.8 83.3 14', inner: 'M38.6 16.6 C37.1 24.9 35.3 33.2 34.2 41.5 33 49.8 31 58.2 31.8 66.6 32.5 75 33.3 84.3 38.5 90.8 43.6 97.2 51.9 102 60 102 68.1 102 76.4 97.2 81.5 90.8 86.7 84.3 87.5 75 88.2 66.6 89 58.2 87 49.8 85.8 41.5 84.7 33.2 82.9 24.9 81.4 16.6 Z', stem: 'M60 104.5 V184 M29.8 189 C41.9 185.5 78.1 185.5 90.2 189', yTop: 38, yBot: 102, hi: 'M37.7 41.2 C36.9 46 35.8 50.8 35.4 55.7 35.1 60.5 34.8 65.4 35.5 70.1 36.1 75.1 38 79.8 39.3 84.6' },
  { id: 'flauta', kind: 'flute', name: { hr: 'Flauta za pjenušce', en: 'Sparkling flute' }, outline: 'M42.5 8 C41.5 17.3 40.2 26.6 39.5 35.9 38.8 45.3 37.6 54.7 38.1 64 38.7 73.3 38.7 83.2 42.7 91.6 46.3 99.4 51.4 110.6 60 110.6 68.6 110.6 73.7 99.4 77.3 91.6 81.3 83.2 81.3 73.3 81.9 64 82.4 54.7 81.2 45.3 80.5 35.9 79.8 26.6 78.5 17.3 77.5 8', inner: 'M44.3 11.3 C43.5 20 42.5 28.7 41.9 37.4 41.3 46.2 40.2 55 40.6 63.7 41.1 72.4 41.2 81.6 44.6 89.6 47.8 96.9 52 108.1 60 108.1 68 108.1 72.2 96.9 75.4 89.6 78.8 81.6 78.9 72.4 79.4 63.7 79.8 55 78.7 46.2 78.1 37.4 77.5 28.7 76.5 20 75.7 11.3 Z', stem: 'M60 110.6 V186 M35.4 191 C45.3 187.5 74.7 187.5 84.6 191', yTop: 22, yBot: 108.1, hi: 'M44.3 38.8 C44 44.3 43.5 49.7 43.3 55.2 43.1 60.7 42.7 66.2 43.2 71.6 43.7 77.2 45.2 82.6 46.2 88.1', bubbles: true },
  { id: 'coupe', kind: 'coupe', name: { hr: 'Coupe', en: 'Coupe' }, outline: 'M15.9 46 C17 51.6 17.3 57.5 19.3 62.8 21.3 68.1 23.7 73.6 27.8 77.5 31.9 81.4 37.5 83.6 43 85.3 48.4 87 54.3 87.6 60 87.6 65.7 87.6 71.6 87 77 85.3 82.5 83.6 88.1 81.4 92.2 77.5 96.3 73.6 98.7 68.1 100.7 62.8 102.7 57.5 103 51.6 104.1 46', inner: 'M18.7 48.3 C20 53.3 20.4 58.6 22.4 63.4 24.4 68.1 26.6 73 30.4 76.5 34.3 79.9 39.5 81.7 44.5 83.1 49.5 84.6 54.8 85.1 60 85.1 65.2 85.1 70.5 84.6 75.5 83.1 80.5 81.7 85.7 79.9 89.6 76.5 93.4 73 95.6 68.1 97.6 63.4 99.6 58.6 100 53.3 101.3 48.3 Z', stem: 'M60 87.6 V178 M25.4 183 C39.2 179.5 80.8 179.5 94.6 183', extra: 'M15.9 46 C33.5 52 86.5 52 104.1 46', yTop: 51, yBot: 85.1, hi: 'M23.7 58.5 C24.5 60.6 25.6 62.6 26.3 64.7 27 66.7 26.8 69 27.8 70.9 29 73.3 31.1 75.1 32.7 77.2' },
  { id: 'bez_stalka', kind: 'bez_stalka', name: { hr: 'Bez stalka', en: 'Stemless' }, outline: 'M28.6 62 C26.1 73.2 22.8 84.3 21 95.7 19.1 107.1 16.1 118.8 17.6 130.2 19.2 141.5 21.9 153.8 29.8 162 37.3 169.8 49.2 174 60 174 70.8 174 82.7 169.8 90.2 162 98.1 153.8 100.8 141.5 102.4 130.2 103.9 118.8 100.9 107.1 99 95.7 97.2 84.3 93.9 73.2 91.4 62', inner: 'M29.8 64.8 C27.6 75.6 24.9 86.4 23.2 97.3 21.6 108.2 18.6 119.4 20.2 130.3 21.6 141.1 24.4 152.9 32 160.7 38.9 167.9 50 171.5 60 171.5 70 171.5 81.1 167.9 88 160.7 95.6 152.9 98.4 141.1 99.8 130.3 101.4 119.4 98.4 108.2 96.8 97.3 95.1 86.4 92.4 75.6 90.2 64.8 Z', stem: '', extra: 'M38.7 179 H81.3', yTop: 89, yBot: 171.5, hi: 'M26.9 95.6 C26.1 101.6 25 107.5 24.4 113.5 23.8 119.5 22.9 125.5 23.4 131.4 23.9 137.5 25.9 143.4 27.2 149.4' },
  { id: 'dekanter', kind: 'dekanter', name: { hr: 'Dekanter', en: 'Decanter' }, outline: 'M43 50 C44 74 46 90 40 104 C32 122 6 128 5.5 150 C5.5 168 24 174 60 174 C96 174 114.5 168 114.5 150 C114 128 88 122 80 104 C74 90 76 74 77 50', inner: 'M45.7 52 C46.6 75 48.5 90.5 42.3 105 C33.8 124.5 8.5 130 8 150 C8 165.5 25.5 171.5 60 171.5 C94.5 171.5 112 165.5 112 150 C111.5 130 86.2 124.5 77.7 105 C71.5 90.5 73.4 75 74.3 52 Z', stem: 'M38 48.5 H82', yTop: 124, yBot: 171.5, hi: 'M25 131 C17 137 14 145 15.5 153' },
  { id: 'kristal', kind: 'kristal', name: { hr: 'Kristalni pehar', en: 'Crystal goblet' }, outline: 'M21 18 L25 64 C27 88 41 108 60 108 C79 108 93 88 95 64 L99 18', inner: 'M23.7 20 L27.5 63.8 C29.4 86.5 42.5 105.5 60 105.5 C77.5 105.5 90.6 86.5 92.5 63.8 L96.3 20 Z', stem: 'M56 108 V171 M64 108 V171 M34 184 L46 172 H74 L86 184 Z', extra: 'M25 64 H95 M35 93 L45 64 L60 108 L75 64 L85 93', yTop: 40, yBot: 105.5, hi: 'M29 28 L32 56' },
  { id: 'desertna', kind: 'desertna', name: { hr: 'Desertna', en: 'Dessert glass' }, outline: 'M41.4 42 C39.9 49.2 38 56.2 37 63.5 36 70.7 34.4 78.1 35.3 85.4 36.3 92.6 38.3 100.1 42.7 105.9 46.9 111.3 53.1 117 60 117 66.9 117 73.1 111.3 77.3 105.9 81.7 100.1 83.7 92.6 84.7 85.4 85.6 78.1 84 70.7 83 63.5 82 56.2 80.1 49.2 78.6 42', inner: 'M43.1 44.6 C41.9 51.3 40.2 57.9 39.3 64.6 38.5 71.3 36.9 78.1 37.8 84.8 38.7 91.5 40.5 98.4 44.5 103.8 48.3 108.8 53.7 114.5 60 114.5 66.3 114.5 71.7 108.8 75.5 103.8 79.5 98.4 81.3 91.5 82.2 84.8 83.1 78.1 81.5 71.3 80.7 64.6 79.8 57.9 78.1 51.3 76.9 44.6 Z', stem: 'M60 117 V174 M34 179 C44.4 175.5 75.6 175.5 86 179', yTop: 61, yBot: 114.5, hi: 'M42.8 64.5 C42.3 68.5 41.6 72.5 41.3 76.5 41.1 80.5 40.8 84.5 41.5 88.5 42.2 92.6 44.2 96.5 45.5 100.5' }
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
  if (boja && WINE_COLOURS[boja] && (!type || answersOf(type, { boja: [boja] }).boja.length)) return WINE_COLOURS[boja];
  return type === 'crno' ? '#7A1F2B' : type === 'rose' ? '#F19A85' : '#E8CF6A';
}
