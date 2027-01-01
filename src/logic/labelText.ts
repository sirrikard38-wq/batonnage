// Podaci iz teksta s etikete: iz redaka koje je pročitao labelScan izvuku se naziv, vinarija, berba, postotak alkohola,
// sorta, podrijetlo i vrsta.
import type { WineType } from '../data/form';
import type { Line } from './labelScan';

export type LabelInfo = {
  year?: string; alcohol?: string; sort?: string;
  /** Naziv, vinarija, podrijetlo i vrsta – pogađaju se iz teksta, veličine i rasporeda natpisa. */
  name?: string; producer?: string; region?: string; type?: WineType;
  /** Cijeli pročitani tekst i samo krupni natpisi (za usporedbu s bazom vina). */
  text?: string; big?: string;
};

// sorte (prikaz) – traže se u tekstu bez kvačica; dulji nazivi prvi
export const GRAPES = [
  'Malvazija istarska', 'Malvasija dubrovačka', 'Crljenak kaštelanski', 'Plavac mali', 'Muškat žuti', 'Muškat momjanski', 'Muškat bijeli', 'Muškat ruža', 'Muškat Ottonel', 'Traminac mirisavi', 'Pinot crni', 'Pinot sivi', 'Pinot bijeli',
  'Rajnski rizling', 'Silvanac zeleni', 'Frankovka', 'Graševina', 'Malvazija', 'Pošip', 'Babić', 'Teran', 'Plavina', 'Vugava', 'Grk', 'Debit', 'Maraština', 'Kujundžuša',
  'Žlahtina', 'Bogdanuša', 'Traminac', 'Škrlet', 'Kraljevina', 'Lasina', 'Tribidrag', 'Dobričić', 'Zinfandel', 'Primitivo',
  'Pušipel', 'Borgonja', 'Duranija', 'Sansigot', 'Trbljan', 'Zlatarica', 'Kadarun', 'Trnjak', 'Brajdica', 'Zelenac', 'Manzoni bijeli', 'Solaris', 'Rkaciteli',
  'Cabernet Sauvignon', 'Cabernet Franc', 'Sauvignon Blanc', 'Pinot Noir', 'Pinot Grigio', 'Pinot Gris', 'Pinot Blanc', 'Chenin Blanc', 'Grüner Veltliner',
  'Gewürztraminer', 'Chardonnay', 'Sauvignon', 'Merlot', 'Syrah', 'Shiraz', 'Riesling', 'Tempranillo', 'Grenache', 'Garnacha', 'Malbec', 'Carménère', 'Sangiovese',
  'Nebbiolo', 'Barbera', 'Montepulciano', 'Nero d\'Avola', 'Negroamaro', 'Aglianico', 'Glera', 'Vermentino', 'Trebbiano', 'Moscato', 'Muscat', 'Viognier',
  'Albariño', 'Verdejo', 'Mourvèdre', 'Cinsault', 'Carignan', 'Gamay', 'Pinotage', 'Zweigelt', 'Blaufränkisch', 'Furmint', 'Kadarka', 'Vranac', 'Prokupac', 'Žilavka', 'Blatina',
  'Mencía', 'Godello', 'Touriga Nacional', 'Pinot Meunier', 'Petit Verdot', 'Monastrell', 'Bobal', 'Macabeo', 'Xarel·lo', 'Grillo', 'Fiano', 'Falanghina', 'Lambrusco', 'Dolcetto',
  'Corvina', 'Marselan', 'Sémillon', 'Colombard', 'Ugni Blanc', 'Arneis', 'Cortese', 'Friulano', 'Ribolla Gialla', 'Rebula', 'Refošk', 'Müller-Thurgau', 'Rizvanac', 'Portugizac',
  'Zelen', 'Silvaner', 'Sylvaner', 'Welschriesling', 'Kerner', 'Petite Sirah', 'Tannat', 'Carmenere'
];
// podrijetlo: regije i zemlje kako se pišu na etiketi -> kako se prikazuju (dulji nazivi prvi)
export const REGIONS: [string, string][] = [
  ['Hrvatsko primorje', 'Hrvatsko primorje'], ['Slavonija', 'Slavonija'], ['Dalmacija', 'Dalmacija'], ['Istra', 'Istra'], ['Plešivica', 'Plešivica'], ['Pelješac', 'Pelješac'],
  ['Podunavlje', 'Podunavlje'], ['Zagorje', 'Zagorje'], ['Moslavina', 'Moslavina'], ['Dingač', 'Dingač'], ['Kutjevo', 'Kutjevo'], ['Ilok', 'Ilok'], ['Baranja', 'Baranja'],
  ['Prigorje', 'Prigorje'], ['Krk', 'Krk'], ['Hvar', 'Hvar'], ['Korčula', 'Korčula'], ['Vis', 'Vis'], ['Brač', 'Brač'],
  ['Côtes du Rhône', 'Côtes du Rhône'], ['Cotes du Rhone', 'Côtes du Rhône'], ['Ribera del Duero', 'Ribera del Duero'], ['Napa Valley', 'Napa Valley'], ['Hawke\'s Bay', 'Hawke\'s Bay'],
  ['Bordeaux', 'Bordeaux'], ['Bourgogne', 'Burgundija'], ['Burgundy', 'Burgundija'], ['Champagne', 'Champagne'], ['Alsace', 'Alsace'], ['Loire', 'Loire'], ['Languedoc', 'Languedoc'],
  ['Provence', 'Provence'], ['Beaujolais', 'Beaujolais'], ['Chablis', 'Chablis'], ['Médoc', 'Médoc'], ['Saint-Émilion', 'Saint-Émilion'], ['Rioja', 'Rioja'], ['Navarra', 'Navarra'],
  ['Rueda', 'Rueda'], ['Priorat', 'Priorat'], ['Douro', 'Douro'], ['Alentejo', 'Alentejo'], ['Toscana', 'Toskana'], ['Tuscany', 'Toskana'], ['Chianti', 'Chianti'], ['Piemonte', 'Pijemont'],
  ['Veneto', 'Veneto'], ['Valpolicella', 'Valpolicella'], ['Prosecco', 'Prosecco'], ['Sicilia', 'Sicilija'], ['Puglia', 'Apulija'], ['Friuli', 'Friuli'], ['Mosel', 'Mosel'],
  ['Rheinhessen', 'Rheinhessen'], ['Pfalz', 'Pfalz'], ['Rheingau', 'Rheingau'], ['Baden', 'Baden'], ['Wachau', 'Wachau'], ['Burgenland', 'Burgenland'], ['Tokaj', 'Tokaj'],
  ['Marlborough', 'Marlborough'], ['Mendoza', 'Mendoza'], ['Barossa', 'Barossa'], ['Stellenbosch', 'Stellenbosch'], ['Colchagua', 'Colchagua'], ['Maipo', 'Maipo'],
  ['Hrvatska', 'Hrvatska'], ['Croatia', 'Hrvatska'], ['France', 'Francuska'], ['Italia', 'Italija'], ['Italy', 'Italija'], ['España', 'Španjolska'], ['Espana', 'Španjolska'],
  ['Spain', 'Španjolska'], ['Portugal', 'Portugal'], ['Deutschland', 'Njemačka'], ['Germany', 'Njemačka'], ['Österreich', 'Austrija'], ['Austria', 'Austrija'],
  ['Slovenija', 'Slovenija'], ['Slovenia', 'Slovenija'], ['Srbija', 'Srbija'], ['Magyarország', 'Mađarska'], ['Hungary', 'Mađarska'], ['Chile', 'Čile'], ['Argentina', 'Argentina'],
  ['Australia', 'Australija'], ['New Zealand', 'Novi Zeland'], ['South Africa', 'Južna Afrika'], ['California', 'Kalifornija'], ['USA', 'SAD'], ['Greece', 'Grčka']
];
/** Nazivi podrijetla za prijedloge pri upisu. */
export const REGION_NAMES = [...new Set(REGIONS.map(([, v]) => v))];
// vinarija: natpis s jednom od ovih riječi (bez kvačica)
const PRODUCER_WORDS = /\b(vinarija|vina|vinogradi|podrum|podrumi|vinska kuca|winery|estate|cellars?|weingut|weinkellerei|schloss|domaine|chateau|bodegas?|cantin[ae]|tenut[ae]|fattoria|podere|azienda|quinta|herdade|castello|caves?|celliers?|clos|maison|vignobles?|vignerons?|viticoltori|produttori|klet|kmetija|obitelj|opg|family)\b/;
/** „Punjeno u …” nije ime vinarije. */
const BOTTLED = /bouteille|embotellad|imbottigliat|engarrafad|bottled|abfullung|punjeno|produ[ck]t|produit/;
// (traže se u tekstu bez kvačica: „Rosé” inače ne završava slovom pa ga pravilo za kraj riječi ne vidi)
const TYPE_WORDS: [RegExp, WineType][] = [
  [/\b(brut|sekt|spumante|cava|champagne|cremant|prosecco|pjenusac|pjenusavo|sparkling|mousseux|frizzante)\b/, 'pjenusavo'],
  [/\b(rose|rosato|rosado|ruzica|opolo)\b/, 'rose'],
  [/\b(dessert|desertno|prosek|late harvest|ice ?wine|ledeno|predikatno|beerenauslese|sauternes|porto|port|vin doux|passito)\b/, 'desertno'],
  [/\b(red|rouge|rosso|tinto|crno|rot|rotwein)\b/, 'crno'],
  [/\b(white|blanc|bianco|blanco|bijelo|wei(ss|ß)(wein)?)\b/, 'bijelo']
];
const RED_GRAPES = new Set(['Borgonja', 'Sansigot', 'Kadarun', 'Trnjak', 'Brajdica', 'Plavac mali', 'Crljenak kaštelanski', 'Pinot crni', 'Frankovka', 'Babić', 'Teran', 'Plavina', 'Lasina', 'Tribidrag', 'Dobričić', 'Zinfandel', 'Primitivo', 'Cabernet Sauvignon', 'Cabernet Franc', 'Pinot Noir', 'Merlot', 'Syrah', 'Shiraz', 'Tempranillo', 'Grenache', 'Garnacha', 'Malbec', 'Carménère', 'Carmenere', 'Sangiovese', 'Nebbiolo', 'Barbera', 'Montepulciano', 'Nero d\'Avola', 'Negroamaro', 'Aglianico', 'Mourvèdre', 'Cinsault', 'Carignan', 'Gamay', 'Pinotage', 'Zweigelt', 'Blaufränkisch', 'Kadarka', 'Vranac', 'Prokupac', 'Blatina', 'Mencía', 'Touriga Nacional', 'Petit Verdot', 'Monastrell', 'Bobal', 'Lambrusco', 'Dolcetto', 'Corvina', 'Marselan', 'Refošk', 'Portugizac', 'Petite Sirah', 'Tannat']);

/** Mala slova bez kvačica. */
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
// sorta se na etiketi piše i obrnutim redom („Žuti muškat”) ili kraće („Plavac”)
const GRAPES_N = [
  ...GRAPES.flatMap((g): [string, string][] => [[norm(g), g], [norm(g).split(' ').reverse().join(' '), g]]),
  ['plavac', 'Plavac mali'],
  ['silvanac', 'Silvanac zeleni'],
  ['rukatac', 'Maraština'],
  ['moslavac', 'Pušipel'],
  ['sipon', 'Pušipel']
].sort((a, b) => b[0].length - a[0].length);
const REGIONS_N = REGIONS.map(([k, v]) => [norm(k), v] as const).sort((a, b) => b[0].length - a[0].length);

const spaced = (s: string) => ' ' + norm(s).replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
const grapeIn = (s: string) => {
  const t = spaced(s);
  return GRAPES_N.find(([n]) => t.includes(' ' + n + ' '))?.[1];
};

/** Iz pročitanog teksta: berba (najnovija godina koja nije u budućnosti), alkohol (8–20 %), sorta. */
export function parseLabel(text: string, now = new Date().getFullYear()): LabelInfo {
  const out: LabelInfo = {};
  // datumi (punjenje, rok trajanja, lot) i "osnovano 1985" nisu berba
  const clean = text
    .replace(/\d{1,2}\s*[./-]\s*\d{1,2}\s*[./-]\s*(?:19|20)\d\d/g, ' ')
    .replace(/(?:19|20)\d\d\s*[./-]\s*\d{1,2}\s*[./-]\s*\d{1,2}/g, ' ')
    .replace(/\b\d{1,2}\s*[./]\s*(?:19|20)\d\d\b/g, ' ')
    .replace(/\b(?:lot|l\.|exp|bbe?|best before|mhd|ddm|dluo|use by|since|seit|depuis|desde|dal|est\.?|established|founded|fond[ée]e?|gegr[üu]ndet|osnovan[oa]?|od godine)\s*[:.]?\s*[a-z]*\s*\d[\w/.-]*/gi, ' ')
    .replace(/[a-z]+\d*[-/]?(?:19|20)\d\d|(?:19|20)\d\d[a-z]+/gi, ' ');
  const tagged = clean.match(/(?:vintage|berba|mill[ée]sime|jahrgang|annata|cosecha|colheita|anno|year)\D{0,4}(19[5-9]\d|20\d\d)(?!\d)/i);
  const years = [...clean.matchAll(/(?:^|\D)(19[5-9]\d|20\d\d)(?!\d)/g)].map((m) => +m[1]).filter((y) => y <= now);
  if (tagged && +tagged[1] <= now) out.year = tagged[1];
  else if (years.length) out.year = String(Math.max(...years));
  // alkohol: prednost postotku uz „vol/alc” (inače npr. „Merlot 50 %” ili „šećeri 20 %” s tablice)
  const alc = [...text.matchAll(/(alc\w*\.?\s*:?\s*)?(?<![\d.,])(\d{1,2})(?:\s*[.,]\s*(\d))?\s*%\s*(vol|alc|v\/v|by\s*vol|abv)?/gi)]
    .map((m) => ({ v: parseFloat(m[2] + (m[3] ? '.' + m[3] : '')), sure: !!(m[1] || m[4]) }))
    .filter((a) => a.v >= 8 && a.v <= 20);
  const best = alc.find((a) => a.sure) || alc[0];
  if (best) out.alcohol = String(best.v).replace('.', ',');
  const t = spaced(text);
  out.sort = grapeIn(text);
  const reg = REGIONS_N.find(([n]) => t.includes(' ' + n + ' '));
  if (reg) out.region = reg[1];
  const tw = TYPE_WORDS.find(([re]) => re.test(norm(text)));
  if (tw) out.type = tw[1];
  else if (out.sort) out.type = RED_GRAPES.has(out.sort) ? 'crno' : 'bijelo';
  return out;
}

/** Govori li išta u pročitanom tekstu da je ovo etiketa vina? (na drugim fotografijama takav znak ima svaka pedeseta) */
export function isWineLabel(i: LabelInfo): boolean {
  return !!(i.sort || i.alcohol || i.region || i.type || i.producer || i.year);
}

/** U koliko se slova riječi razlikuju (umetnuto, ispušteno ili krivo pročitano)? Više od `most` = 9. */
export function apart(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (row[j] < min) min = row[j];
    }
    if (min > most) return 9;
    prev = row;
  }
  return prev[b.length];
}

/** Natpis s etikete kao naziv: samo slova (i razmaci, &, ', -), bez brojeva i znakova koje čitač izmisli. */
function cleanLine(s: string): string {
  const c = s.replace(/[^A-Za-zÀ-žĐđ&'’\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  // riječi od jednog slova na rubovima su obično šum
  return c.replace(/^(\S\s)+/, '').replace(/(\s\S)+$/, '').replace(/^[-'’& ]+|[-'’& ]+$/g, '');
}
const letters = (s: string) => norm(s).split(/[^a-z]+/).filter(Boolean);
// natpisi koji sami nisu ničije ime: sorta, podrijetlo, vrsta i propisane riječi
const PLAIN = new Set([
  ...GRAPES.flatMap(letters),
  ...REGIONS.flatMap(([k]) => letters(k)),
  ...letters(
    'vino vina wine wines vin vins vini wein weine rotwein weisswein white red rouge rosso rosato rosado rose roze blanc blanco bianco bijelo crno tinto brut extra sec demi dry secco dolce trocken halbtrocken lieblich feinherb sekt cava ' +
      'spumante frizzante mousseux sparkling reserva reserve riserva crianza joven cosecha vintage millesime cuvee barrique selection vieilles vignes premier grand cru classe appellation controlee origine protegee denominazione ' +
      'denominacion origen controllata garantita indicazione geografica tipica protetta indication geographique produit product prodotto producto of de du des di del della delle da la le les en in et and the i u y e of a au aux ' +
      'france italy italia spain espana portugal germany deutschland mis bouteille contains sulfites vol alc ml cl kvalitetno vrhunsko suho polusuho zgp doc docg aoc aop igp igt bio organic biologique vinho verde vinogorje ekolosko sorta'
  )
]);
const plain = (s: string) => letters(s).every((w) => PLAIN.has(w));
// propisani redak („kvalitetno bijelo vino”, često ukrasnim slovima pa pročitan s pogreškama) nije ni naziv ni vinarija
const LEGAL = letters('kvalitetno vrhunsko proizvedeno proizvodi hrvatskoj appellation controlee protegee denominazione denominacion controllata garantita indicazione indication geografica geographique');
const legal = (s: string) => letters(s).some((w) => w.length > 5 && LEGAL.some((l) => apart(l, w, l.length * 0.3) < 9));
// (male riječi u sredini ostaju male: „Chevalier de Landérac”; iza apostrofa je veliko slovo osim u „Lindeman's”)
const SMALL = /^(de|du|des|del|della|delle|di|da|do|dos|la|le|les|el|of|the|and|et|und|von|en|e|y|i|u|na|pod)$/;
const tidy = (s: string) => {
  const all = s === s.toUpperCase();
  return s
    .split(' ')
    .map((v, k) => {
      if (v !== v.toUpperCase() || (!all && v.length < 4)) return v;
      const w = v.toLowerCase();
      return k && SMALL.test(w) ? w : w.replace(/(^|-)\p{L}|['’]\p{L}(?!$)/gu, (m) => m.toUpperCase());
    })
    .join(' ');
};

/** Natpisi: susjedni retci iste veličine i pisma su jedan natpis („L'HÉRITAGE” / „DE CARILLAN”); ime i sorta se ne spajaju. */
function captions(lines: Line[]): (Line & { plain: boolean })[] {
  const out: (Line & { plain: boolean })[] = [];
  const caps = (s: string) => s === s.toUpperCase();
  for (const l of lines) {
    const text = cleanLine(l.text);
    if (l.sure < 0.6 || text.length < 2 || legal(text)) continue;
    const me = { ...l, text, plain: plain(text) };
    const to = out.find((o) => {
      const big = Math.max(o.h, l.h);
      if (o.plain !== me.plain || caps(o.text) !== caps(text) || Math.min(o.h, l.h) < big * 0.75 || o.text.length + text.length > 32) return false;
      const beside = Math.abs(o.y + o.h / 2 - l.y - l.h / 2) < big * 0.4 && l.x - o.x - o.w < big * 1.2 && l.x > o.x + o.w * 0.6;
      const below = l.y - o.y - o.h < big * 0.8 && l.y > o.y + o.h * 0.6 && Math.abs(o.x + o.w / 2 - l.x - l.w / 2) < Math.max(o.w, l.w) * 0.4;
      return beside || below;
    });
    if (!to) out.push(me);
    else if (!norm(to.text).includes(norm(text))) {
      to.text += ' ' + text;
      const right = Math.max(to.x + to.w, l.x + l.w);
      const low = Math.max(to.y + to.h, l.y + l.h);
      to.x = Math.min(to.x, l.x);
      to.w = right - to.x;
      // (visina ostaje visina slova, ne cijelog natpisa)
      to.y = low - to.h;
    }
  }
  return out;
}

/** Naziv i vinarija iz rasporeda i veličine natpisa. */
export function pickNames(lines: Line[], sort?: string): { name?: string; producer?: string } {
  // pravi natpis ima bar jednu dužu riječ i nije većinom od kratkih „riječi” (šum: „et de ves le se”)
  const real = (l: Line) => {
    const ws = l.text.split(' ');
    const long = ws.filter((w) => w.replace(/[^A-Za-zÀ-ž]/g, '').length >= 4).length;
    return l.text.length <= 40 && long >= 1 && long * 2 >= ws.length;
  };
  const all = captions(lines).filter(real).sort((a, b) => b.h - a.h);
  if (!all.length) return {};
  // sitan tekst (propisani podaci, opis) nije ni naziv ni vinarija
  const top = all[0].h;
  const own = all.filter((l) => !l.plain && l.h >= top * 0.3);
  const common = all.filter((l) => l.plain && l.h >= top * 0.2 && !/^(vin[ao]?|wines?|wein|sorta)$/i.test(l.text));
  let producer: string | undefined;
  let rest = own;
  const sign = all.find((l) => PRODUCER_WORDS.test(norm(l.text)) && !BOTTLED.test(norm(l.text)) && l.h >= top * 0.12);
  if (sign) {
    producer = sign.text;
    rest = own.filter((l) => l !== sign);
    // „DOMAINE” samo za sebe: ime je u natpisu do njega
    if (letters(sign.text).every((w) => PRODUCER_WORDS.test(w) || SMALL.test(w) || PLAIN.has(w))) {
      const far = (l: Line) => Math.max(0, Math.abs(l.y + l.h / 2 - sign.y - sign.h / 2) - (l.h + sign.h) / 2);
      const near = rest.filter((l) => far(l) < l.h * 1.2).sort((a, b) => far(a) - far(b))[0];
      if (near) {
        rest = rest.filter((l) => l !== near);
        producer = near.y + near.h / 2 < sign.y ? `${near.text} ${sign.text}` : `${sign.text} ${near.text}`;
      } else producer = undefined;
    }
  }
  const grape = common.find((l) => sort && grapeIn(l.text) === sort);
  const plainName = (grape || common[0])?.text;
  // uz poznatu vinariju ime je najkrupniji preostali natpis, pa i kad je to samo sorta (sitniji je npr. slogan)
  let name: string | undefined = rest[0] && !(producer && common[0]?.h > rest[0].h) ? rest[0].text : plainName;
  // bez riječi „vinarija” i sl.: uz sortu ispisanu krupnim slovima najveći natpis je obično vinarija
  if (!producer && rest[0] && grape && grape.h >= rest[0].h * 0.25) {
    producer = rest[0].text;
    name = rest[1] && rest[1].h >= rest[0].h * 0.6 ? rest[1].text : plainName;
  }
  if (!name) name = producer;
  return { name: name && tidy(name), producer: producer && tidy(producer) };
}

/** Čitač ponekad zamijeni francuski krović crticom („Cháteau”). */
const french = (s: string) => s.replace(/ch[áà]teau|c[óò]te|rh[óò]ne|contr[óò]l/gi, (m) => m.replace(/[áàóò]/gi, (v) => ({ á: 'â', à: 'â', ó: 'ô', ò: 'ô', Á: 'Â', À: 'Â', Ó: 'Ô', Ò: 'Ô' })[v]!));

/** Podaci iz pročitanih redaka. */
export function labelInfo(read: Line[]): LabelInfo {
  const lines = read.filter((l) => l.sure > 0.6).map((l) => ({ ...l, text: french(l.text) }));
  const text = lines.map((l) => l.text).join('\n');
  const top = Math.max(0, ...lines.filter((l) => l.text.length > 2).map((l) => l.h));
  const data = parseLabel(text);
  return { ...data, ...pickNames(lines, data.sort), text, big: lines.filter((l) => l.h >= top * 0.7).map((l) => l.text).join('\n') };
}
