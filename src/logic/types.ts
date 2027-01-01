import type { Level, WineType } from '../data/form';

export type Wine = {
  id: string;
  name: string;
  producer: string;
  sort: string;
  region: string;
  type: WineType;
  demo?: boolean;
  createdAt: number;
  /** Iz baze vina (Open Food Facts): fotografija butelje (velika i mala), zemlja i barkod. */
  img?: string;
  thumb?: string;
  country?: string;
  code?: string;
  /** Odakle je: Open Food Facts ili hrvatski izvori (tada su u `from` slova izvora, v. data/izvori.ts). */
  src?: 'off' | 'hr';
  from?: string;
  /** Berba (iz naziva) i alkohol (% vol) iz baze, ako su poznati. */
  year?: number;
  alc?: number;
};

export type Review = {
  id: string;
  wineId: string;
  mine: boolean;
  year: number;
  alcohol: number;
  price: string;
  /** Točan iznos u € kad je cijena upisana ručno (price je tada njen raspon). */
  priceExact?: number;
  level: Level;
  glass?: string;
  /** ID fotografije etikete (slika je spremljena odvojeno). */
  photo?: string;
  values: Record<string, string[]>;
  notes: string;
  public: boolean;
  /** Ocjena vina 0–5 (dvije decimale; starije analize mogu imati tri – prikazuju se zaokružene). */
  rating?: number;
  createdAt: number;
  updatedAt: number;
};

/** Podaci o vinu koji se upisuju u analizi. */
export type WineInfo = { name?: string; producer?: string; sort?: string; region?: string; type?: WineType };

/** Analiza vina koje još nije u popisu (vino se stvori pri spremanju). */
export const NEW_WINE = 'new';

/** Recenzija u izradi (polja su tekst dok ih korisnik upisuje). */
export type Draft = {
  /** Oznaka započete analize (više ih može čekati odjednom). */
  id?: string;
  /** Kad je zadnji put mijenjana (redoslijed u popisu „Nastavi analizu”). */
  updatedAt?: number;
  wineId: string | null;
  type: WineType;
  year: string;
  alcohol: string;
  price: string;
  priceExact?: string;
  level: Level;
  glass: string | null;
  photo?: string | null;
  /** Sorta pročitana s etikete (ako vino nema upisanu sortu) – stari zapis, sada u `info.sort`. */
  sort?: string;
  /** Podaci o vinu upisani u analizi: za novo vino svi, za postojeće samo oni koji mu nedostaju. */
  info?: WineInfo;
  /** Fotografija iz Skeniraj je već pročitana (ne čita se ponovno). */
  scanned?: boolean;
  /** Ocjena 0–5 (bira se pri spremanju). */
  rating?: number | null;
  values: Record<string, string[]>;
  notes: string;
  public: boolean;
  /** Analiza otvorena u vodiču kroz aplikaciju: sama nestane, osim ako je korisnik nastavi (logic/vodic.ts). */
  trial?: boolean;
};

export type SearchMode = 'any' | 'all';

export type Template = {
  id: string;
  name: string;
  builtin?: boolean;
  active: string[];
  vals: Record<string, string[]>;
  modes: Record<string, SearchMode>;
};

export type SearchState = {
  /** Stari zapis (jedna crta za upis) – sada polja u `f`. */
  q: string;
  /** Polja tražilice (naziv, sorta, vrsta, vinarija, berba, alkohol, ocjena, cijena); traži se po ispunjenima. */
  f?: import('./wineFilter').WineFields;
  active: string[];
  vals: Record<string, string[]>;
  modes: Record<string, SearchMode>;
  /** Stari zapis (jedan predložak) – sada `tpls`. */
  tpl: string | null;
  /** Uključeni predlošci (može ih biti više; prazno = bez predloška). */
  tpls?: string[];
};

/** Potkategorija u „Planirano analizirati” (Podrum) koju je korisnik sam napravio i nazvao. */
export type PlanGroup = { id: string; name: string };
/** Najdulji naziv potkategorije. */
export const GROUP_MAX = 30;
/**
 * Vino spremljeno u „Planirano analizirati”: `group` je potkategorija (null = bez nje). `wine` su prepisani podaci, da se
 * vino vidi i može otvoriti i prije nego se baza učita, i kad ga u njoj više nema.
 */
export type Planned = { wine: Wine; group: string | null; at: number };

export const uid = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
