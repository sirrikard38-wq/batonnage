// Besplatna provjera sadržaja fotografije na samom uređaju (slika se nikamo ne šalje):
// 1) na slici mora biti boca (ili barem dio boce / čaša) – model za prepoznavanje predmeta (COCO-SSD, TensorFlow.js),
// 2) bez golotinje i eksplicitnog sadržaja – model NSFWJS.
// Modeli su spremljeni uz aplikaciju (public/models) i učitavaju se tek kad korisnik prvi put slika.
import { Platform } from 'react-native';

export type ContentProblem = 'nobottle' | 'nsfw';

type Models = {
  detect: (img: HTMLImageElement) => Promise<{ class: string; score: number; bbox: number[] }[]>;
  classify: (img: HTMLImageElement) => Promise<{ className: string; probability: number }[]>;
  what: (img: HTMLImageElement) => Promise<{ className: string; probability: number }[]>;
};

let loading: Promise<Models | null> | null = null;

function baseUrl(): string {
  if (typeof document === 'undefined') return './';
  const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
  return script ? script.src.slice(0, script.src.indexOf('/_expo/')) + '/' : './';
}

/** Počni učitavati modele (npr. čim korisnik dodirne „Skeniraj”), da provjera poslije bude brza. */
export function prepareContentCheck(): Promise<Models | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return Promise.resolve(null);
  if (!loading) {
    loading = (async () => {
      try {
        const { loadModels } = await import('./photoModels');
        return (await loadModels(baseUrl() + 'models/')) as Models;
      } catch {
        loading = null; // drugi put pokušaj ponovno (npr. bez mreže)
        return null;
      }
    })();
  }
  return loading;
}

/** Je li na slici boca vina (ili njen dio) i nije li neprimjereno? null = u redu (ili se provjera nije mogla napraviti). */
export async function checkPhotoContent(dataUrl: string): Promise<ContentProblem | null> {
  const m = await prepareContentCheck();
  if (!m) return null;
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = dataUrl;
    });
    const nsfw = await m.classify(img);
    // 1) prepoznavanje „boca vina / crno vino” (pouzdanije za butelje i etikete)
    const what = await m.what(img);
    const share = (names: string[]) => what.filter((c) => names.some((n) => c.className.startsWith(n))).reduce((a, c) => a + c.probability, 0);
    const wine = share(WINE_CLASSES);
    const other = share(OTHER_BOTTLES);
    if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btWhat = { wine, other, top: what.slice(0, 3) };
    if (wine >= 0.15 && wine >= other) return null;
    // 2) inače boca kao predmet na slici (rezerva)
    let found = await m.detect(img);
    // boca koja ispunja cijelu sliku (krupni plan) se teže prepozna: ista slika još jednom, umanjena na sivoj podlozi
    if (!hasBottle(found, img.width * img.height)) {
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * 1.8);
      c.height = Math.round(img.height * 1.8);
      const g = c.getContext('2d');
      if (g) {
        g.fillStyle = '#808080';
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, (c.width - img.width) / 2, (c.height - img.height) / 2);
        const again = await m.detect(c as unknown as HTMLImageElement);
        if (hasBottle(again, img.width * img.height)) found = again;
      }
    }
    // samo za umjeravanje (zasebna testna verzija)
    if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btPhoto = { nsfw, found, w: img.width, h: img.height };
    const p = (name: string) => nsfw.find((c) => c.className === name)?.probability || 0;
    // visoki pragovi: slika butelje ne smije biti krivo proglašena neprimjerenom
    if (p('Porn') + p('Hentai') > 0.8 || p('Sexy') > 0.9) return 'nsfw';
    const ok = hasBottle(found, img.width * img.height) && wine >= 0.03 && other < 0.5;
    return ok ? null : 'nobottle';
  } catch {
    return null;
  }
}

// kategorije prepoznavanja koje znače butelju / čašu vina, i one koje su druge boce
// (model butelju vina često zove i „lak za kosu”, „losion”, „parfem” ili „vrč za viski” – visoke boce sličnog oblika)
const WINE_CLASSES = ['wine bottle', 'red wine', 'beer bottle', 'goblet', 'whiskey jug', 'hair spray', 'lotion', 'perfume', 'sunscreen'];
const OTHER_BOTTLES = ['water bottle', 'pop bottle', 'water jug', 'pill bottle', 'packet', 'carton', 'comic book', 'book jacket'];

/** Najmanja sigurnost da je na slici boca (umjereno, da prođu i krupni planovi etikete). */
export const BOTTLE_MIN = 0.25;

/** Boca (model ponekad bocu zove „vaza”) ili čaša s vinom, i ne kao sitna točka u kutu. */
function hasBottle(found: { class: string; score: number; bbox: number[] }[], area: number): boolean {
  return found.some(
    (d) =>
      ((d.class === 'bottle' && d.score >= BOTTLE_MIN) || (d.class === 'vase' && d.score >= 0.35) || (d.class === 'wine glass' && d.score >= 0.45)) &&
      (d.bbox[2] * d.bbox[3]) / area >= 0.02
  );
}
