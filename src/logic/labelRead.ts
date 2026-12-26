// Čitanje etikete na samom uređaju (besplatno, slika se nikamo ne šalje): Tesseract prepozna tekst,
// a iz teksta se izvuku berba, postotak alkohola i sorta. Datoteke su uz aplikaciju (public/ocr).
import { Platform } from 'react-native';

import type { WineType } from '../data/form';

export type LabelInfo = {
  year?: string; alcohol?: string; sort?: string;
  /** Naziv (najveći natpis), vinarija, podrijetlo i vrsta – pogađaju se iz teksta i veličine slova. */
  name?: string; producer?: string; region?: string; type?: WineType;
  /** Cijeli pročitani tekst (za usporedbu s bazom vina). */
  text?: string;
};

// sorte (prikaz) – traže se u tekstu bez kvačica; dulji nazivi prvi
export const GRAPES = [
  'Malvazija istarska', 'Crljenak kaštelanski', 'Plavac mali', 'Muškat žuti', 'Muškat momjanski', 'Traminac mirisavi', 'Pinot crni', 'Pinot sivi', 'Pinot bijeli',
  'Rajnski rizling', 'Silvanac zeleni', 'Frankovka', 'Graševina', 'Malvazija', 'Pošip', 'Babić', 'Teran', 'Plavina', 'Vugava', 'Grk', 'Debit', 'Maraština', 'Kujundžuša',
  'Žlahtina', 'Bogdanuša', 'Traminac', 'Škrlet', 'Kraljevina', 'Lasina', 'Tribidrag', 'Dobričić', 'Zinfandel', 'Primitivo',
  'Cabernet Sauvignon', 'Cabernet Franc', 'Sauvignon Blanc', 'Pinot Noir', 'Pinot Grigio', 'Pinot Gris', 'Pinot Blanc', 'Chenin Blanc', 'Grüner Veltliner',
  'Gewürztraminer', 'Chardonnay', 'Sauvignon', 'Merlot', 'Syrah', 'Shiraz', 'Riesling', 'Tempranillo', 'Grenache', 'Garnacha', 'Malbec', 'Carménère', 'Sangiovese',
  'Nebbiolo', 'Barbera', 'Montepulciano', 'Nero d\'Avola', 'Negroamaro', 'Aglianico', 'Glera', 'Vermentino', 'Trebbiano', 'Moscato', 'Muscat', 'Viognier',
  'Albariño', 'Verdejo', 'Mourvèdre', 'Cinsault', 'Carignan', 'Gamay', 'Pinotage', 'Zweigelt', 'Blaufränkisch', 'Furmint', 'Kadarka', 'Vranac', 'Prokupac', 'Žilavka', 'Blatina',
  'Mencía', 'Godello', 'Touriga Nacional', 'Pinot Meunier', 'Petit Verdot', 'Monastrell', 'Bobal', 'Macabeo', 'Xarel·lo', 'Grillo', 'Fiano', 'Falanghina', 'Lambrusco', 'Dolcetto',
  'Corvina', 'Marselan', 'Sémillon', 'Colombard', 'Ugni Blanc', 'Arneis', 'Cortese', 'Friulano', 'Ribolla Gialla', 'Rebula', 'Refošk', 'Müller-Thurgau', 'Rizvanac', 'Portugizac',
  'Zelen', 'Silvaner', 'Sylvaner', 'Welschriesling', 'Kerner', 'Petite Sirah', 'Tannat', 'Carmenere'
];
// podrijetlo: regije i zemlje kako se pišu na etiketi -> kako se prikazuju (dulji nazivi prvi)
const REGIONS: [string, string][] = [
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
// vinarija: redak s jednom od ovih riječi
const PRODUCER_WORDS = /\b(vinarija|vina|vinogradi|podrum|podrumi|winery|wines|estate|cellars?|weingut|domaine|ch[aâ]teau|bodegas?|cantina|tenuta|azienda|quinta|castello|cave|clos|maison|vignobles?|kmetija|obitelj|family)\b/i;
const TYPE_WORDS: [RegExp, WineType][] = [
  [/\b(brut|sekt|spumante|cava|champagne|cr[ée]mant|prosecco|pjenu[sš]ac|pjenu[sš]avo|sparkling|mousseux|frizzante)\b/i, 'pjenusavo'],
  [/\b(ros[ée]|rosato|rosado|ru[zž]ica|opolo)\b/i, 'rose'],
  [/\b(dessert|desertno|pro[sš]ek|late harvest|ice ?wine|ledeno|predikatno|beerenauslese|sauternes|porto|port|vin doux|passito)\b/i, 'desertno'],
  [/\b(red|rouge|rosso|tinto|crno|rot|rotwein|vin rouge)\b/i, 'crno'],
  [/\b(white|blanc|bianco|blanco|bijelo|weiss|wei[sß]wein|vin blanc)\b/i, 'bijelo']
];
const RED_GRAPES = new Set(['Plavac mali', 'Crljenak kaštelanski', 'Pinot crni', 'Frankovka', 'Babić', 'Teran', 'Plavina', 'Lasina', 'Tribidrag', 'Dobričić', 'Zinfandel', 'Primitivo', 'Cabernet Sauvignon', 'Cabernet Franc', 'Pinot Noir', 'Merlot', 'Syrah', 'Shiraz', 'Tempranillo', 'Grenache', 'Garnacha', 'Malbec', 'Carménère', 'Carmenere', 'Sangiovese', 'Nebbiolo', 'Barbera', 'Montepulciano', 'Nero d\'Avola', 'Negroamaro', 'Aglianico', 'Mourvèdre', 'Cinsault', 'Carignan', 'Gamay', 'Pinotage', 'Zweigelt', 'Blaufränkisch', 'Kadarka', 'Vranac', 'Prokupac', 'Blatina', 'Mencía', 'Touriga Nacional', 'Petit Verdot', 'Monastrell', 'Bobal', 'Lambrusco', 'Dolcetto', 'Corvina', 'Marselan', 'Refošk', 'Portugizac', 'Petite Sirah', 'Tannat']);

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const GRAPES_N = GRAPES.map((g) => [norm(g), g] as const).sort((a, b) => b[0].length - a[0].length);
const REGIONS_N = REGIONS.map(([k, v]) => [norm(k), v] as const).sort((a, b) => b[0].length - a[0].length);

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
  const t = ' ' + norm(text).replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
  const hit = GRAPES_N.find(([n]) => t.includes(' ' + n + ' '));
  if (hit) out.sort = hit[1];
  const reg = REGIONS_N.find(([n]) => t.includes(' ' + n + ' '));
  if (reg) out.region = reg[1];
  const tw = TYPE_WORDS.find(([re]) => re.test(text));
  if (tw) out.type = tw[1];
  else if (out.sort) out.type = RED_GRAPES.has(out.sort) ? 'crno' : 'bijelo';
  return out;
}

/** Govori li pročitani tekst da je ovo etiketa vina: sorta ili postotak alkohola, inače bar dva slabija znaka. */
export function isWineLabel(i: LabelInfo): boolean {
  return !!(i.sort || i.alcohol) || [i.year, i.region, i.type, i.producer].filter(Boolean).length >= 2;
}

type OcrLine = { text: string; confidence: number; bbox: { y0: number; y1: number } };

/** Natpis s etikete kao naziv: samo slova (i razmaci, &, ', -), bez brojeva i znakova koje OCR izmisli. */
function cleanLine(s: string): string {
  const c = s.replace(/[^A-Za-zÀ-žĐđ&'’\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  // riječi od jednog slova na rubovima su obično šum
  return c.replace(/^(\S\s)+/, '').replace(/(\s\S)+$/, '').trim();
}

/** Naziv = najveći (najviši) čitljivi natpis; vinarija = redak s riječju kao vinarija/winery/château. */
export function pickNames(lines: OcrLine[]): { name?: string; producer?: string } {
  const ok = lines
    .map((l) => ({ t: cleanLine(l.text), h: l.bbox.y1 - l.bbox.y0, c: l.confidence }))
    .filter((l) => {
      if (l.c < 60 || l.t.length > 40) return false;
      const ws = l.t.split(' ').filter(Boolean);
      // pravi natpis ima bar jednu dužu riječ i nije većinom od kratkih „riječi” (šum: „et de ves le se”)
      const longW = ws.filter((w) => w.replace(/[^A-Za-zÀ-ž]/g, '').length >= 4).length;
      return longW >= 1 && longW * 2 >= ws.length;
    });
  const prod = ok.find((l) => PRODUCER_WORDS.test(l.t));
  const rest = ok.filter((l) => l !== prod).sort((a, b) => b.h - a.h);
  const tidy = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s\-'])(\p{L})/gu, (m, p, ch) => p + ch.toUpperCase()) : s);
  return { name: rest[0] ? tidy(rest[0].t) : prod ? tidy(prod.t) : undefined, producer: prod ? tidy(prod.t) : undefined };
}

function baseUrl(): string {
  if (typeof document === 'undefined') return './';
  const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
  return script ? script.src.slice(0, script.src.indexOf('/_expo/')) + '/' : './';
}

type OcrBlock = { paragraphs: { lines: OcrLine[] }[] };
type OcrWorker = { terminate: () => Promise<unknown>; recognize: (img: string, opts?: object, out?: object) => Promise<{ data: { text: string; blocks?: OcrBlock[] | null } }> };

/** Dulje od ovoga se ne čeka (npr. spora mreža pri prvom učitavanju): analiza se otvori bez podataka s etikete. */
const LIMIT = 25000;

// (primjer je jedna datoteka: čitača etikete i modela za provjeru slike u njemu nema)
const PRIMJER: boolean = true;

/** Pročitaj etiketu (slika kao data URL ili adresa slike). Prazno ako se ništa nije moglo pročitati. */
export async function readLabel(dataUrl: string): Promise<LabelInfo> {
  if (PRIMJER || Platform.OS !== 'web' || typeof document === 'undefined') return {};
  // čitač živi samo dok čita (zauzima stotinjak MB); datoteke nakon prvog puta dolaze iz spremnika preglednika
  let w: OcrWorker | null = null;
  let over = false;
  const read = async (): Promise<LabelInfo> => {
    const { createWorker } = await import('tesseract.js');
    const base = baseUrl() + 'ocr/';
    const made = (await createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base + 'lang', gzip: true, workerBlobURL: false, errorHandler: () => {} })) as unknown as OcrWorker;
    if (over) {
      void made.terminate();
      return {};
    }
    w = made;
    const { data } = await made.recognize(dataUrl, {}, { text: true, blocks: true });
    if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btOcr = data.text;
    const lines = (data.blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines));
    return { ...parseLabel(data.text || ''), ...pickNames(lines), text: data.text || '' };
  };
  let limit: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([read(), new Promise<LabelInfo>((ok) => (limit = setTimeout(() => ok({}), LIMIT)))]);
  } catch {
    return {};
  } finally {
    over = true;
    clearTimeout(limit);
    void (w as OcrWorker | null)?.terminate();
  }
}
