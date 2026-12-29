// Prepoznavanje vina s etikete: pročitani tekst usporedi se s nazivom i vinarijom svih vina u bazi. Riječ se prizna i kad je
// pročitana s pogreškom ili spojena s drugom; što je rjeđa u bazi, to više govori (ime vinarije više od „loire”).
// Vino se odabere samo kad je jasno koje je; inače se ponude najviše tri najvjerojatnija. Pravila su izmjerena na 240 etiketa, a kad ponuditi prijedloge na 560.
import { apart, GRAPES, type LabelInfo, norm, REGIONS } from './labelText';

// ništa ne govore o kojem je vinu riječ: opće riječi i propisane fraze koje stoje na svakoj etiketi
const STOP = new Set(
  (
    'vino vina wine wines vin vini wein weine wijn red white rose crno bijelo the and with del della delle dei des les von und aus dry suho kvalitetno vrhunsko zgp doc docg dop doca aoc aop igp igt cuvee grand cl ml vol alc ' +
    'appellation appelation origine controlee protegee protege indication geographique indicazione geografica tipica protetta denominazione denominacion denominacao origen origem controllata garantita calificada protegida ' +
    'controlada produit product prodotto producto produto produce mis bouteille propriete chateau imbottigliato embotellado contains sulfites sulfiti contient solfiti bio biologique'
  ).split(' ')
);
const words = (s: string) => [...new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w)))];

/** Oznake po kojima se razlikuju vina iste vinarije: sorta, slatkoća, boja, starenje. */
const KIND = new Set([
  ...GRAPES.flatMap(words),
  ...words('brut extra demi sec secco dolce amabile doux moelleux trocken halbtrocken lieblich feinherb medium sweet rosato rosado blanc blanco bianco rouge rosso tinto crianza reserva riserva reserve')
]);
/** Riječi koje same ne kažu čije je vino: oznake, podrijetla i opći opisi. */
const COMMON = new Set([
  ...KIND,
  ...REGIONS.flatMap(([k]) => words(k)),
  ...words(
    'francais francaise france italia italiano italiana espana spanien italien frankreich semi superiore superieur classico millesime tradition selection nouveau premier classe cotes villages village vieilles vignes sur lie barrique cabernet produits sans marque sekt spumante frizzante mousseux'
  )
]);
const ROSE = /ros[eéè]|rosat|rosad|ru[zž]ic|opolo/i;

type Index = { own: string[][]; maker: string[][]; rare: Map<string, number> };
/** Vino iz baze: samo ono što se uspoređuje. */
export type Entry = { name: string; producer: string; year?: string | number };
const cache = new WeakMap<Entry[], Index>();
function indexOf(catalog: Entry[]): Index {
  let ix = cache.get(catalog);
  if (!ix) {
    const own = catalog.map((w) => words(`${w.name} ${w.producer}`));
    const count = new Map<string, number>();
    own.forEach((t) => t.forEach((w) => count.set(w, (count.get(w) || 0) + 1)));
    ix = {
      own,
      maker: catalog.map((w) => words(w.producer).filter((x) => !COMMON.has(x))),
      rare: new Map([...count].map(([w, n]) => [w, Math.log((catalog.length + 1) / n)]))
    };
    cache.set(catalog, ix);
  }
  return ix;
}

/** Koliko se pouzdano riječi iz baze vide na etiketi (0–1). Riječ koju baza zna ne može glumiti neku drugu, sličnu. */
function seenWords(text: string, known: Map<string, number>): Map<string, number> {
  const read = norm(text).split(/[^a-z0-9]+/).filter(Boolean);
  const out = new Map<string, number>();
  const add = (w: string, sure: number) => {
    if (known.has(w) && (out.get(w) || 0) < sure) out.set(w, sure);
  };
  const odd = new Set<string>();
  read.forEach((w, i) => {
    add(w, 1);
    if (w.length >= 4 && !known.has(w) && !STOP.has(w) && !/^\d+$/.test(w)) odd.add(w);
    // rastavljena riječ: dva ili tri susjedna dijela
    const two = w + (read[i + 1] || '');
    if (two.length >= 5) add(two, 0.95);
    if (two.length >= 4 && read[i + 2]) add(two + read[i + 2], 0.95);
  });
  for (const w of odd)
    // spojene riječi: početak i kraj
    for (let i = 3; i <= w.length - 3; i++) {
      const [a, b] = [w.slice(0, i), w.slice(i)];
      const both = (known.has(a) || STOP.has(a)) && (known.has(b) || STOP.has(b));
      if (both || a.length >= 6) add(a, both ? 0.95 : 0.85);
      if (both || b.length >= 6) add(b, both ? 0.95 : 0.85);
    }
  if (odd.size)
    // slovo ili dva krivo
    for (const v of known.keys()) {
      if (v.length < 5) continue;
      const most = v.length >= 8 ? 2 : 1;
      let d = most + 1;
      for (const w of odd) d = Math.min(d, apart(v, w, d - 1));
      if (d <= most) add(v, 1 - d * 0.15);
    }
  return out;
}

/** Redni brojevi vina u bazi: `sure` = jasno je da je to vino, inače `maybe` = najviše tri najvjerojatnija. */
export type LabelGuess = { sure?: number; maybe: number[] };

/** Koje je vino iz baze na etiketi? */
export function matchLabel(info: LabelInfo, catalog: Entry[]): LabelGuess {
  if (!info.text || !catalog.length) return { maybe: [] };
  const { own, maker, rare } = indexOf(catalog);
  const seen = seenWords(info.text, rare);
  const weigh = (t: string[]) => {
    let got = 0;
    let all = 0;
    for (const w of t) {
      const q = rare.get(w)!;
      all += q;
      got += q * (seen.get(w) || 0);
    }
    return { got, score: got ? (got * got) / all : 0, share: all ? got / all : -1 };
  };
  const list: { i: number; score: number; share: number }[] = [];
  own.forEach((t, i) => {
    const { score, share } = weigh(t);
    if (score) list.push({ i, score, share });
  });
  // među jednakima ono s istom berbom
  const fits = (i: number) => (info.year && String(catalog[i].year) === info.year ? 1 : 0);
  list.sort((a, b) => b.score - a.score || fits(b.i) - fits(a.i));
  // isto vino zna biti u bazi više puta
  const had = new Set<string>();
  const best: typeof list = [];
  for (const x of list) {
    const key = own[x.i].slice().sort().join(' ');
    if (had.has(key)) continue;
    had.add(key);
    if (best.push(x) === 30) break;
  }
  if (!best.length) return { maybe: [] };

  const [first] = best;
  const mine = own[first.i];
  const alike = (t: string[]) => {
    const both = t.filter((w) => mine.includes(w)).length;
    return both >= 2 && both >= Math.max(t.length, mine.length) * 0.75;
  };
  const next = best.find((x) => x !== first && !alike(own[x.i]));
  const rest = mine.filter((w) => !maker[first.i].includes(w));
  const big = words(info.big || '');
  if (
    // vide se i vinarija i naziv, i to jasno bolje nego kod idućeg vina…
    weigh(maker[first.i]).share >= 0.8 &&
    weigh(rest).share >= 0.8 &&
    first.score >= 10 &&
    first.score >= (next?.score || 0) * 1.15 &&
    // …a na etiketi krupnim slovima ne piše ništa čega u tom vinu nema (druga sorta, druga linija iste vinarije, rosé)
    big.every((w) => mine.includes(w) || (COMMON.has(w) ? !KIND.has(w) : w.length < 4 || mine.some((v) => v.includes(w) || w.includes(v) || apart(v, w, 2) < 9))) &&
    ROSE.test(catalog[first.i].name) <= ROSE.test(info.text)
  )
    return { sure: first.i, maybe: [] };
  // ponudi se vino od kojeg se na etiketi vidi vinarija ili bar dvije riječi koje nešto govore, pola svega što o njemu piše, ili
  // samo cijelo ime vinarije (kad nije neka česta riječ)
  const fair = ({ i, score, share }: (typeof best)[number]) => {
    const made = weigh(maker[i]);
    const told = own[i].filter((w) => !COMMON.has(w) && (seen.get(w) || 0) >= 0.7).length;
    return (score > 4 && (made.share >= 0.5 || told >= 2)) || (score > 6 && share >= 0.5) || (made.share >= 0.8 && made.got >= 6);
  };
  return { maybe: best.filter(fair).slice(0, 3).map((x) => x.i) };
}
