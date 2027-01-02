// SAMO ZA PRIMJER „Simbol akademije”: traka ispod aplikacije preko ovoga bira što se prikazuje.
import { router } from 'expo-router';
import { defaultGlass } from '../data/glasses';
import { aromasForGroups, optionsFor, visibleItems, type WineType } from '../data/form';
import { lessonForItem } from '../data/skola';
import { openPage } from '../logic/nav';
import { SIMBOLI } from './simboli';
import { stanje, stavi } from './stanje';
import { Z } from './znakovi';

/** Cijela analiza popunjena: što u oglednoj nema odgovora, dobije prvi ponuđeni. */
function popuni(type: WineType, level: 1 | 2 | 3, values: Record<string, string[]>) {
  const out: Record<string, string[]> = {};
  for (const it of visibleItems(type, level)) {
    const ima = values[it.key];
    const izbor = it.key === 'arome' ? aromasForGroups(values.grupe || [], []) : optionsFor(it, type);
    out[it.key] = ima?.length ? ima : izbor.length ? [izbor[Math.min(1, izbor.length - 1)].id] : [];
  }
  return { ...values, ...out };
}

if (typeof window !== 'undefined') {
  const w = window as unknown as { __bat?: object };
  w.__bat = { ...w.__bat, openPage, router, simbol: { stavi, stanje, simboli: SIMBOLI.map(({ id, ime, opis }) => ({ id, ime, opis })), z: Z, popuni, odlomak: lessonForItem, casa: (t: WineType) => defaultGlass(t).id } };
}
