// SAMO ZA PRIMJER „Na vrh analize”: traka ispod aplikacije preko ovoga bira što se prikazuje.
import { router } from 'expo-router';
import { defaultGlass } from '../data/glasses';
import { aromasForGroups, optionsFor, visibleItems, type WineType } from '../data/form';
import { openPage } from '../logic/nav';
import { ucitajPera } from './pera';
import { mjeri } from './putovanje';
import { POPISI, stanje, stavi } from './stanje';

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
/** Zadnja podkategorija svake kategorije (njezin odgovor dovodi strelicu). */
const zadnje = (type: WineType, level: 1 | 2 | 3) => [0, 1, 2, 3].map((c) => visibleItems(type, level).filter((i) => i.cat === c).pop()?.key);

if (typeof window !== 'undefined') {
  const w = window as unknown as { __bat?: object };
  w.__bat = { ...w.__bat, openPage, router, navrh: { stavi, stanje, mjeri, ucitajPera, popisi: POPISI, popuni, zadnje, casa: (t: WineType) => defaultGlass(t).id } };
}
