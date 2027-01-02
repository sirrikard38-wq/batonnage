// Primjer „Na vrh analize” (nije za main): što je na traci ispod aplikacije odabrano. Čita ga crtež u analizi.
import { useSyncExternalStore } from 'react';
import { BOCE } from './let';
import { IDEJE, type IdejaId } from './ideje';
import { STRELICE, type StrelicaId } from './grana';
import { MALE } from './mala';
import { PERA, staviPero } from './pera';

export type Stanje = {
  /** Što stoji na dnu kategorije. */
  dolje: 'strelica' | 'boca' | 'ideja';
  strelica: StrelicaId;
  boca: string;
  ideja: IdejaId;
  /** Mala ikona uz podkategoriju; `sada` = kao u aplikaciji. */
  mala: string;
  /** Kad mala boca puca: na dodir naziva, dok stranica putuje pored nje ili oboje. */
  kada: 'dodir' | 'let' | 'oboje';
  pero: string;
  /** 1 = točno po zadanoj formuli; 2 = dvostruko brže. */
  brzina: number;
  /** 1 = šest puta veće od male ikone. */
  velicina: number;
  /** Mlaz i čep lete ispred slova (inače iza njih). */
  sprijeda: boolean;
  /** Raste kad se ulazak treba odigrati ispočetka. */
  ulazak: number;
};
const s: Stanje = { dolje: 'boca', strelica: 'mladica', boca: 'ikona', ideja: 'kap', mala: 'sada', kada: 'oboje', pero: PERA[0].id, brzina: 1, velicina: 1, sprijeda: false, ulazak: 0 };
let slika = { ...s };
const svi = new Set<() => void>();
export const stanje = () => slika;
export function stavi(p: Partial<Stanje>) {
  if (p.pero && p.pero !== s.pero) staviPero(p.pero);
  Object.assign(s, p);
  slika = { ...s };
  svi.forEach((f) => f());
}
const slusaj = (f: () => void) => {
  svi.add(f);
  return () => void svi.delete(f);
};
export const useStanje = () => useSyncExternalStore(slusaj, stanje, stanje);

export const POPISI = { strelica: STRELICE, boca: BOCE, ideja: IDEJE, mala: MALE, pero: PERA };
