// Povijest preglednika pod nadzorom aplikacije (mobitel, web).
//
// „Natrag” na mobitelu (gesta s ruba, gumb) ide kroz povijest preglednika. Tri stvari su znale baciti korisnika
// na nasumično mjesto, pa se ovdje sprječavaju:
//  1. Ispod prvog unosa aplikacije mogu ostati unosi iz prijašnjeg učitavanja (nova verzija, iPhone ponovno
//     učita stranicu nakon stanke). Zato se pri pokretanju postavi „pod”: ispod njega se ne ide. Natrag s prvog
//     unosa aplikacije napravi ono što natrag znači u aplikaciji (prethodna kartica, ili ništa – samo se zatrese).
//  2. „Naprijed” (povlačenje s desnog ruba) bi ponovno otvorilo stranicu iz koje se upravo izašlo. U aplikaciji
//     naprijed ne postoji, pa se takav korak odmah poništi.
//  3. Kad preglednik sam ide natrag (gesta), aplikacija to zna, pa ne ide natrag još jednom i ne dodaje svoju animaciju.
//
// U ugrađenom pregledu (okvir unutar druge stranice) i na računalu se ništa od ovoga ne uključuje.

type St = { __n?: number; __floor?: boolean } | null;

let on = false;
/** Dubina unosa na kojem smo: 0 = prvi unos aplikacije, −1 = pod. */
let cur = 0;
/** Koliko sljedećih koraka smo sami izazvali (povratak s poda, poništeni „naprijed”) – usmjerivač ih ne vidi. */
let swallow = 0;
let after: (() => void) | null = null;
/** Najavljeni koraci koje radi sama aplikacija (history.back / go). */
let prog = 0;
let progTimer = 0;
let sysAt = -1e9;
let rawGo: ((d: number) => void) | null = null;

export const navGuardOn = () => on;

/**
 * Prije ponovnog učitavanja koje radi sama aplikacija (nova verzija): vrati se na pod, da se nova stranica
 * učita na dnu povijesti i ispod nje ne ostanu stari unosi. Javi kad je gotovo (ili odmah, ako nadzor nije uključen).
 */
export function rewindToFloor(): Promise<void> {
  return new Promise((resolve) => {
    if (!on || !rawGo) return resolve();
    let done = false;
    const fin = () => {
      if (done) return;
      done = true;
      resolve();
    };
    swallow++;
    after = fin;
    rawGo(-(cur + 1));
    // ako se preglednik ne javi (npr. dok je aplikacija u pozadini), nastavi svejedno
    window.setTimeout(fin, 350);
  });
}

/** Je li preglednik upravo sam išao natrag (gesta s ruba, gumb natrag)? */
export const systemBackJustNow = () => on && performance.now() - sysAt < 700;

/** Uključi nadzor; `appBack` je ono što „natrag” znači kad se u povijesti više nema kamo. */
export function installNavGuard(appBack: () => void) {
  if (on || typeof window === 'undefined' || typeof document === 'undefined') return;
  let embedded = true;
  try {
    embedded = window.self !== window.top;
  } catch {
    embedded = true;
  }
  if (embedded) return;
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  const touch = !!window.matchMedia?.('(pointer: coarse)').matches;
  if (!standalone && !touch) return;
  on = true;
  const H = window.history;
  const push = H.pushState.bind(H);
  const replace = H.replaceState.bind(H);
  const go = H.go.bind(H);
  const back = H.back.bind(H);
  rawGo = go;
  // pod: unos na kojem je stranica učitana postaje dno; iznad njega je prvi unos aplikacije
  replace({ __floor: true, __n: -1 }, '', window.location.href);
  push({ __n: 0 }, '', window.location.href);
  cur = 0;
  // Preglednici (Safari, Chrome) pri „natrag” preskaču unose koje je stranica dodala bez dodira korisnika –
  // takav bi bio i gornji prvi unos, pa bi natrag preskočio pod. Zato se na prvi pravi dodir (klik) pod
  // postavi još jednom, ovaj put unutar dodira: dotadašnji prvi unos postaje pod, a iznad njega novi prvi unos.
  const refloor = () => {
    window.removeEventListener('click', refloor, true);
    if (cur !== 0) return;
    const st = (H.state as object | null) || {};
    replace({ __floor: true, __n: -1 }, '', window.location.href);
    push({ ...st, __floor: undefined, __n: 0 }, '', window.location.href);
  };
  window.addEventListener('click', refloor, true);
  // svaki unos nosi svoju dubinu, pa se zna ide li korak natrag ili naprijed
  H.pushState = (state: unknown, unused: string, url?: string | URL | null) => {
    cur += 1;
    push({ ...((state as object) || {}), __n: cur }, unused, url);
  };
  H.replaceState = (state: unknown, unused: string, url?: string | URL | null) => replace({ ...((state as object) || {}), __n: cur }, unused, url);
  const announce = () => {
    prog++;
    window.clearTimeout(progTimer);
    progTimer = window.setTimeout(() => {
      prog = 0;
    }, 400);
  };
  H.back = () => {
    announce();
    back();
  };
  H.go = (d?: number) => {
    if (d) announce();
    go(d);
  };
  window.addEventListener(
    'popstate',
    (e: PopStateEvent) => {
      const st = e.state as St;
      const n = st && typeof st.__n === 'number' ? st.__n : null;
      if (swallow > 0) {
        // korak koji smo sami izazvali: samo zabilježi gdje smo
        swallow--;
        if (n !== null && n >= 0) cur = n;
        e.stopImmediatePropagation();
        const f = after;
        after = null;
        if (f) window.setTimeout(f, 0);
        return;
      }
      const programmatic = prog > 0;
      if (programmatic) prog--;
      if (n === null || n < 0) {
        // pod (ili unos iz prijašnjeg učitavanja): iz aplikacije se unatrag ne izlazi
        e.stopImmediatePropagation();
        const was = cur;
        swallow++;
        after = was === 0 && !programmatic ? appBack : null;
        if (!programmatic) sysAt = performance.now();
        go(n === null ? 1 : was + 1);
        return;
      }
      if (n > cur) {
        // „naprijed” u aplikaciji ne postoji: vrati se gdje smo bili
        e.stopImmediatePropagation();
        swallow++;
        go(cur - n);
        return;
      }
      if (!programmatic && n < cur) sysAt = performance.now();
      cur = n;
    },
    true,
  );
}
