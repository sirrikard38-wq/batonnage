import { ITEMS, L, Lang, Option, optionsFor, PRICES, WINE_TYPES } from '../data/form';
import { GLASSES } from '../data/glasses';

/** Kriterij tražilice: bilo koja stavka obrasca ili opći podatak (vrsta, cijena, čaša). */
/** level: razina (Početnik 1, Amater 2, Profesionalac 3) na kojoj je stavka u obrascu; opći podaci su 0 (uvijek ponuđeni). */
export type Criterion = { key: string; label: L; options: Option[]; multi: boolean; group: number; level: number };

export const CRITERIA: Criterion[] = [
  { key: 'vrsta', label: { hr: 'Vrsta vina', en: 'Wine type' }, options: WINE_TYPES, multi: false, group: -1, level: 0 },
  { key: 'cijena', label: { hr: 'Cijena', en: 'Price' }, options: PRICES, multi: false, group: -1, level: 0 },
  { key: 'casa', label: { hr: 'Čaša', en: 'Glass' }, options: GLASSES.map((g) => ({ id: g.id, hr: g.name.hr, en: g.name.en })), multi: false, group: -1, level: 0 },
  ...ITEMS.map((i) => ({ key: i.key, label: i.label, options: optionsFor(i), multi: !!i.multi, group: i.cat, level: i.level }))
];

export const CRIT_BY_KEY: Record<string, Criterion> = Object.fromEntries(CRITERIA.map((c) => [c.key, c]));

export function valueLabel(key: string, id: string, lang: Lang): string {
  if (id.startsWith('x:')) return id.slice(2);
  const hit = CRIT_BY_KEY[key]?.options.find((o) => o.id === id);
  return hit ? hit[lang] : id;
}
