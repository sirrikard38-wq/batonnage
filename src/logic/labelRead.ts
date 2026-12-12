// Čitanje etikete na samom uređaju (besplatno, slika se nikamo ne šalje): Tesseract prepozna tekst,
// a iz teksta se izvuku berba, postotak alkohola i sorta. Datoteke su uz aplikaciju (public/ocr).
import { Platform } from 'react-native';

export type LabelInfo = { year?: string; alcohol?: string; sort?: string };

// sorte (prikaz) – traže se u tekstu bez kvačica; dulji nazivi prvi
const GRAPES = [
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
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const GRAPES_N = GRAPES.map((g) => [norm(g), g] as const).sort((a, b) => b[0].length - a[0].length);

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
  return out;
}

function baseUrl(): string {
  if (typeof document === 'undefined') return './';
  const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
  return script ? script.src.slice(0, script.src.indexOf('/_expo/')) + '/' : './';
}

type OcrWorker = { recognize: (img: string) => Promise<{ data: { text: string } }> };
let worker: Promise<OcrWorker | null> | null = null;

function getWorker(): Promise<OcrWorker | null> {
  if (!worker) {
    worker = (async () => {
      try {
        const { createWorker } = await import('tesseract.js');
        const base = baseUrl() + 'ocr/';
        return (await createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base + 'lang', gzip: true, workerBlobURL: false })) as unknown as OcrWorker;
      } catch {
        worker = null;
        return null;
      }
    })();
  }
  return worker;
}

/** Pročitaj etiketu (slika kao data URL). Prazno ako se ništa nije moglo pročitati. */
export async function readLabel(dataUrl: string): Promise<LabelInfo> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return {};
  const w = await getWorker();
  if (!w) return {};
  try {
    const { data } = await w.recognize(dataUrl);
    if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btOcr = data.text;
    return parseLabel(data.text || '');
  } catch {
    return {};
  }
}
