// Čitanje etikete na samom uređaju (besplatno, slika se nikamo ne šalje). Čita i uspoređuje s bazom vina pozadinska nit
// (photoWorker), da aplikacija za to vrijeme ne zastane; ovdje su preuzimanje čitača i pokretanje niti.
import { Platform } from 'react-native';

import type { LabelInfo } from './labelText';
import { startPhotoWorker } from './photoWorkerStart';
import type { Wine } from './types';

function baseUrl(): string {
  if (typeof document === 'undefined') return './';
  const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
  return script ? script.src.slice(0, script.src.indexOf('/_expo/')) + '/' : './';
}

/** Dulje od ovoga se ne čeka (npr. spora mreža pri prvom preuzimanju): analiza se otvori bez podataka s etikete. */
const LIMIT = 25000;
const FILE = 'models/citac-1.bin';
const BOX = 'batonnage-citac';
let coming: Promise<ArrayBuffer> | null = null;

/**
 * Datoteka čitača (3 MB) preuzme se pri prvom skeniranju i ostane spremljena na uređaju, i nakon nove verzije aplikacije.
 * (Zove se odmah na početku skeniranja, da se preuzima dok traje provjera fotografije.)
 */
export function readerFile(): Promise<ArrayBuffer> {
  coming ??= fetchReader().catch((e) => {
    coming = null;
    throw e;
  });
  return coming;
}
async function fetchReader(): Promise<ArrayBuffer> {
  const url = baseUrl() + FILE;
  // (spremište koje ne odgovara ne smije zaustaviti čitanje)
  const box = typeof caches === 'undefined' ? null : await Promise.race([caches.open(BOX).catch(() => null), new Promise<null>((ok) => setTimeout(() => ok(null), 3000))]);
  const had = await box?.match(url).catch(() => undefined);
  if (had) return had.arrayBuffer();
  const r = await fetch(url);
  if (!r.ok) throw new Error('reader ' + r.status);
  const file = await r.arrayBuffer();
  const keep = async () => {
    if (!box) return;
    for (const old of await box.keys()) await box.delete(old);
    await box.put(url, new Response(file.slice(0)));
    // (Firefox bi za ovo otvorio pitanje)
    if (!/firefox/i.test(navigator.userAgent)) await navigator.storage?.persist?.();
  };
  void keep().catch(() => {});
  return file;
}

/** Spremljena fotografija (data URL) kao točke. */
async function pixelsOf(uri: string): Promise<ImageData> {
  const img = new Image();
  await new Promise((ok, bad) => {
    img.onload = ok;
    img.onerror = bad;
    img.src = uri;
  });
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  try {
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) throw new Error('canvas');
    g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, c.width, c.height);
  } finally {
    c.width = c.height = 0;
  }
}

/** Što je pročitano: podaci s etikete i vino iz `wines` – jasno prepoznato, ili najviše tri najvjerojatnija. */
export type Reading = { info: LabelInfo; sure?: Wine; maybe: Wine[] };
const NOTHING: Reading = { info: {}, maybe: [] };
/** Odgovor niti (vina su redni brojevi u poslanom popisu). */
export type ReadReply = { info?: LabelInfo; sure?: number; maybe?: number[]; error?: string };

/** Pročitaj etiketu (točke fotografije ili data URL) i, ako je popis vina zadan, nađi vino na njoj. */
export async function readLabel(photo: string | ImageData, wines: Wine[] = []): Promise<Reading> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return NOTHING;
  // nit živi samo dok čita: kad se ugasi, sva memorija čitača se vrati
  let w: Worker | null = null;
  let over = false;
  const read = async (): Promise<Reading> => {
    const [file, pixels] = await Promise.all([readerFile(), typeof photo === 'string' ? pixelsOf(photo) : photo]);
    coming = null;
    if (!over) w = startPhotoWorker();
    if (!w) return NOTHING;
    const { info, sure, maybe = [], error } = await new Promise<ReadReply>((ok, bad) => {
      w!.onmessage = (e: MessageEvent<ReadReply>) => ok(e.data);
      w!.onerror = (e) => {
        e.preventDefault?.();
        bad(new Error(e.message));
      };
      // (popis kao jedan tekst: 10.000 zasebnih zapisa zastalo bi u slanju)
      w!.postMessage({ base: baseUrl() + 'models/', pixels, file, wines: wines.map((v) => `${v.name}\t${v.producer}\t${v.year}`).join('\n') }, [pixels.data.buffer]);
    });
    if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btOcr = info ? info.text : 'greška: ' + error;
    return info ? { info, sure: sure === undefined ? undefined : wines[sure], maybe: maybe.map((i) => wines[i]) } : NOTHING;
  };
  let limit: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([read(), new Promise<Reading>((ok) => (limit = setTimeout(() => ok(NOTHING), LIMIT)))]);
  } catch (e) {
    if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btOcr = 'greška: ' + e;
    return NOTHING;
  } finally {
    over = true;
    clearTimeout(limit);
    (w as Worker | null)?.terminate();
  }
}
