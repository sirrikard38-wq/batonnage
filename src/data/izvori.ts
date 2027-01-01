// Odakle je hrvatsko vino u bazi: u zapisu (public/data/wines.json) je jedno slovo po izvoru, najvažniji prvi.
// Kako su podaci skupljeni piše u scripts/hr/README.md.
import type { L } from './form';

const l = (hr: string, en: string): L => ({ hr, en });
const SOURCES: Record<string, L> = {
  V: l('Vinistra', 'Vinistra'),
  H: l('Vina Croatia (HGK)', 'Vina Croatia (HGK)'),
  X: l('X-Wines', 'X-Wines'),
  B: l('Knjižica hrvatskih vinarija', 'Croatian wineries booklet'),
  K: l('Hrvatska vinska priča', 'Croatian Wine Story'),
  P: l('Pelješac – vinsko carstvo', 'Pelješac – vinsko carstvo'),
  D: l('Vinodar Daruvar', 'Vinodar Daruvar'),
  S: l('Vinske priče Srijema', 'Vinske priče Srijema'),
  A: l('Atlas vina Osječko-baranjske županije', 'Wine atlas of Osijek-Baranja County'),
  R: l('Mlada vina Varaždinske županije', 'Young wines of Varaždin County')
};
/** Nazivi izvora za stranicu vina (najviše dva, da redak ostane čitljiv). */
export const sourceNames = (letters: string, lang: 'hr' | 'en') => [...letters].slice(0, 2).map((x) => SOURCES[x]?.[lang]).filter(Boolean).join(', ');
