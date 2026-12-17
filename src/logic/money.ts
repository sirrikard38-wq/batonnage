// Valuta prikaza: cijene se spremaju u eurima, a prikazuju preračunate u odabranu valutu (fiksni okvirni tečaj).

export type CurrencyCode = 'EUR' | 'USD' | 'GBP' | 'CHF' | 'JPY' | 'AUD' | 'CAD' | 'SEK';
export type Currency = { code: CurrencyCode; sym: string; name: string; rate: number; /** znak ispred broja (inače iza) */ pre: boolean };

/** Okvirni tečaj prema euru (1 € = rate). */
export const CURRENCIES: Currency[] = [
  { code: 'EUR', sym: '€', name: 'Euro', rate: 1, pre: false },
  { code: 'USD', sym: '$', name: 'Dollar', rate: 1.08, pre: true },
  { code: 'GBP', sym: '£', name: 'Pound', rate: 0.85, pre: true },
  { code: 'CHF', sym: 'CHF', name: 'Franc', rate: 0.95, pre: false },
  { code: 'JPY', sym: '¥', name: 'Yen', rate: 160, pre: true },
  { code: 'AUD', sym: 'A$', name: 'AUD', rate: 1.65, pre: true },
  { code: 'CAD', sym: 'C$', name: 'CAD', rate: 1.48, pre: true },
  { code: 'SEK', sym: 'kr', name: 'Krona', rate: 11.5, pre: false }
];

let current: Currency = CURRENCIES[0];
export const setCurrency = (code: CurrencyCode) => {
  current = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
};
export const currency = () => current;

/** Iznos u eurima → broj u odabranoj valuti, zaokružen „lijepo”. */
export function convert(eur: number, c = current): number {
  const v = eur * c.rate;
  if (c.rate >= 50) return Math.round(v / 100) * 100;
  if (v >= 100) return Math.round(v / 5) * 5;
  return Math.round(v);
}
const num = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/** „15 €”, „$16”, „1.600 ¥”… */
export function money(eur: number, c = current): string {
  const n = num(convert(eur, c));
  return c.pre ? `${c.sym}${n}` : `${n} ${c.sym}`;
}
/** Iznos upisan u odabranoj valuti → euri (za spremanje). */
export const toEur = (v: number, c = current) => v / c.rate;
/** Iznos u eurima → upisivi tekst u odabranoj valuti. */
export const fromEurText = (eur: number, c = current) => String(Math.round(eur * c.rate * 100) / 100).replace('.', ',');

// rasponi cijena (u eurima) – oznake se slažu u odabranoj valuti
const BOUNDS: Record<string, [number | null, number | null]> = { p0: [null, 10], p1: [10, 20], p2: [20, 35], p3: [35, 60], p4: [60, 100], p5: [100, null] };
/** Granice raspona cijene u eurima (null = bez donje ili gornje granice); nepoznat raspon → null. */
export const priceBounds = (id: string): [number | null, number | null] | null => BOUNDS[id] || null;
export function priceRangeLabel(id: string, lang: 'hr' | 'en', c = current): string {
  const b = BOUNDS[id];
  if (!b) return id;
  const [lo, hi] = b;
  const r = (x: number) => num(convert(x, c));
  const wrap = (s: string) => (c.pre ? `${c.sym}${s}` : `${s} ${c.sym}`);
  if (lo === null) return lang === 'hr' ? `do ${wrap(r(hi as number))}` : `under ${wrap(r(hi as number))}`;
  if (hi === null) return wrap(r(lo)) + '+';
  return wrap(`${r(lo)}–${r(hi)}`);
}
