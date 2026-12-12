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
  src?: 'off';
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
  createdAt: number;
  updatedAt: number;
};

/** Recenzija u izradi (polja su tekst dok ih korisnik upisuje). */
export type Draft = {
  wineId: string | null;
  type: WineType;
  year: string;
  alcohol: string;
  price: string;
  priceExact?: string;
  level: Level;
  glass: string | null;
  photo?: string | null;
  /** Sorta pročitana s etikete (ako vino nema upisanu sortu). */
  sort?: string;
  values: Record<string, string[]>;
  notes: string;
  public: boolean;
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
  q: string;
  active: string[];
  vals: Record<string, string[]>;
  modes: Record<string, SearchMode>;
  tpl: string | null;
};

export const uid = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
