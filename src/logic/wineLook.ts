// Izgled vina u čaši u pozadini, iz analize: boja, obojenost, bistroća, refleksije, suze (s gustoćom), mjehurići
// i pjena. Za analizu u izradi iz njenih odgovora (uživo, vino „raste” s brojem odgovora), za stranicu vina iz svih
// analiza tog vina (prosjek: za boju najčešći odgovor, za stupnjevane stavke srednja vrijednost, za suze udjeli).
import { ITEM_BY_KEY, optionsFor, visibleItems, type Level, type WineType } from '../data/form';
import { WINE_COLOURS, wineColour } from '../data/glasses';
import type { Tears } from '../components/bg/wine';
import type { Review } from './types';

export type WineLook = {
  type: WineType;
  /** Boja vina (hex) i rubna nijansa (refleksije) ako je zadana. */
  colour: string;
  rim: string | null;
  /** Obojenost 0 (slabo) – 1 (vrlo intenzivno). */
  depth: number;
  /** Zamućenje 0 (sjajno) – ~0,45 (maglićasto). */
  haze: number;
  tears: Tears;
  /** Mjehurići (pjenušac): koliko u sekundi i koliki; null = mirno vino. */
  bubbles: { rate: number; size: number } | null;
  /** Pjena na površini 0–1 (pjenušac). */
  foam: number;
  /** Koliko je čaša puna: 0–1 pune mjere (puna mjera je oko tri četvrtine čaše). */
  fill: number;
  /** Čaša iz koje se pije (id iz data/glasses): pozadinska čaša je tog oblika. */
  glass?: string | null;
};

// refleksije (nijanse na rubu vina)
const REFLEX: Record<string, string> = {
  zelene: '#B9C46A', svjetloslamnate: '#EFDC8A', staro_zlato: '#C8902E', topaz: '#C9B24A',
  blagoruzicaste: '#F6C3CC', bakrene: '#D98A5A', zivahnoruzicaste: '#F0758F', ljubicastoruzicaste: '#C46A9A',
  plavoljubicaste: '#5A2A6E', ljubicaste: '#6E2152', granatne: '#A6462E', ciglaste: '#9A4A2A'
};

/** Položaj odabranog odgovora stupnjevane stavke: 0 (prvi) – 1 (zadnji); undefined ako nema odgovora. */
function rank(key: string, type: WineType, id: string | undefined): number | undefined {
  const item = ITEM_BY_KEY[key];
  if (!item || !id) return undefined;
  const opts = optionsFor(item, type);
  const i = opts.findIndex((o) => o.id === id);
  return i < 0 || opts.length < 2 ? undefined : i / (opts.length - 1);
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Suze iz udjela odgovora (0–1 za svaki) i gustoće (0 tanko – 1 rastezljivo). */
function tearsOf(share: (id: string) => number, viscosity: number | undefined): Tears {
  // 0 = brze i tanke, 1 = spore i guste; gustoća vina pomiče prema gustima
  const slow = clamp01(0.5 + 0.5 * (share('spore_guste') - share('brze_tanke')) + (viscosity === undefined ? 0 : 0.35 * (viscosity - 0.5)));
  const n = Math.round(Math.max(3, Math.min(15, 9 + 6 * (share('brojne') - share('rijetke')) - 2 * (slow - 0.5))));
  return { n, speed: lerp(22, 6, slow), width: lerp(0.9, 2.8, slow), hold: 6 + 9 * share('izrazene') + 5 * slow };
}

function build(type: WineType, pick: (key: string) => string | undefined, mean: (key: string) => number | undefined, share: (id: string) => number, fill: number): WineLook {
  const sparkling = type === 'pjenusavo';
  const depth = mean('obojenost');
  const clarity = mean('bistroca');
  const count = mean('mj_broj');
  const size = mean('mj_velicina');
  const foam = mean('pjena');
  const boja = pick('boja');
  const rim = pick('refleksije');
  return {
    type,
    colour: boja && WINE_COLOURS[boja] ? WINE_COLOURS[boja] : wineColour(type),
    rim: rim ? REFLEX[rim] || null : null,
    depth: depth === undefined ? 0.55 : depth,
    haze: clarity === undefined ? 0.08 : lerp(0.45, 0, clarity),
    tears: tearsOf(share, mean('fluidnost')),
    bubbles: sparkling ? { rate: lerp(6, 34, count === undefined ? 0.5 : count), size: lerp(2.4, 0.9, size === undefined ? 0.5 : size) } : null,
    foam: sparkling ? (foam === undefined ? 0.4 : foam) : 0,
    fill
  };
}

/**
 * Izgled iz odgovora jedne analize. `level` je razina analize: čaša je na početku napola puna, a svaki odgovoreni
 * dio te razine dolije jednak dio druge polovice (vino se gradi dok se analiza ispunjava).
 */
export function lookFromAnswers(type: WineType, values: Record<string, string[]>, level?: Level, glass?: string | null): WineLook {
  const first = (key: string) => (values[key] || [])[0];
  let fill = 1;
  if (level) {
    const items = visibleItems(type, level);
    const done = items.filter((i) => (values[i.key] || []).length > 0).length;
    fill = items.length ? 0.5 + (0.5 * done) / items.length : 1;
  }
  const tearsChosen = values.suze || [];
  return { ...build(type, first, (key) => rank(key, type, first(key)), (id) => (tearsChosen.includes(id) ? 1 : 0), fill), glass };
}

/** Izgled iz svih analiza vina: najčešća boja i refleksija, srednja obojenost i bistroća, udjeli opisa suza. */
export function lookFromReviews(type: WineType, reviews: Review[], glass?: string | null): WineLook {
  const counts = (key: string) => {
    const m = new Map<string, number>();
    for (const r of reviews) for (const v of r.values[key] || []) m.set(v, (m.get(v) || 0) + 1);
    return m;
  };
  const pick = (key: string) => {
    let best: string | undefined;
    let n = 0;
    counts(key).forEach((c, v) => {
      if (c > n) {
        n = c;
        best = v;
      }
    });
    return best;
  };
  const mean = (key: string) => {
    let sum = 0;
    let n = 0;
    for (const r of reviews) {
      const k = rank(key, type, (r.values[key] || [])[0]);
      if (k !== undefined) {
        sum += k;
        n++;
      }
    }
    return n ? sum / n : undefined;
  };
  const withTears = reviews.filter((r) => (r.values.suze || []).length > 0);
  const tc = counts('suze');
  const share = (id: string) => (withTears.length ? (tc.get(id) || 0) / withTears.length : 0);
  return { ...build(type, pick, mean, share, 1), glass };
}
