// Besplatna provjera sadržaja fotografije na samom uređaju (slika se nikamo ne šalje):
// 1) na slici mora biti boca (ili barem dio boce / čaša) – modeli za prepoznavanje (MobileNet, COCO-SSD, TensorFlow.js),
// 2) bez golotinje i eksplicitnog sadržaja – model NSFWJS.
// Modeli su spremljeni uz aplikaciju (public/models). Učitavaju se tek kad je fotografija odabrana, u zasebnoj niti
// (photoWorker) koja se nakon provjere ugasi.
import { startPhotoWorker } from './photoWorkerStart';

export type ContentProblem = 'nobottle' | 'nsfw';

/** Dulje od ovoga se ne čeka (npr. spora mreža pri prvom učitavanju modela): fotografija se tada prihvati. */
const LIMIT = 20000;

function baseUrl(): string {
  if (typeof document === 'undefined') return './';
  const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
  return script ? script.src.slice(0, script.src.indexOf('/_expo/')) + '/' : './';
}

/** Je li na slici boca vina (ili njen dio) i nije li neprimjereno? null = u redu (ili se provjera nije mogla napraviti). */
export function checkPhotoContent(pixels: ImageData): Promise<ContentProblem | null> {
  return new Promise((resolve) => {
    let w: Worker | null = null;
    let limit: ReturnType<typeof setTimeout> | undefined;
    const done = (problem: ContentProblem | null, why?: unknown) => {
      clearTimeout(limit);
      w?.terminate();
      if (process.env.EXPO_PUBLIC_STRESS === '1') (window as unknown as Record<string, unknown>).__btPhoto = { problem, why };
      resolve(problem);
    };
    try {
      w = startPhotoWorker();
      if (!w) return resolve(null);
      limit = setTimeout(() => done(null, 'limit'), LIMIT);
      w.onmessage = (e: MessageEvent<{ problem: ContentProblem | null; error?: string }>) => done(e.data.problem, e.data.error);
      w.onerror = (e) => {
        e.preventDefault?.();
        done(null, e.message || 'worker');
      };
      w.postMessage({ base: baseUrl() + 'models/', pixels }, [pixels.data.buffer]);
    } catch (e) {
      done(null, e);
    }
  });
}
