// Odgođeni poslovi (slaganje stranica unaprijed, micanje zatvorene analize) ne smiju upasti u pokret:
// dok je prst na zaslonu ili se sadržaj još pomiče, čekaju. Safari na iPhoneu nema „requestIdleCallback”,
// pa se mirovanje ovdje prepoznaje samo – po dodirima i skrolanju.

let fingers = 0;
let lastAct = -1e9;
let armed = false;

function arm() {
  if (armed || typeof window === 'undefined' || !window.addEventListener) return;
  armed = true;
  const act = () => {
    lastAct = performance.now();
  };
  const touch = (e: Event) => {
    fingers = (e as TouchEvent).touches?.length ?? 0;
    act();
  };
  const opts = { capture: true, passive: true } as const;
  for (const name of ['touchstart', 'touchend', 'touchcancel']) window.addEventListener(name, touch, opts);
  // (hvatanje na prozoru: vidi i skrolanje unutarnjih dijelova stranice)
  for (const name of ['touchmove', 'scroll', 'wheel', 'keydown', 'mousedown']) window.addEventListener(name, act, opts);
}

/** Je li korisnik usred pokreta: prst je na zaslonu ili je zadnji dodir / skrolanje bio prije manje od `quiet` ms. */
export function userBusy(quiet = 250): boolean {
  arm();
  const since = performance.now() - lastAct;
  // (prst koji se 3 s nije ni pomaknuo ne računa se – ako preglednik prešuti kraj dodira, čekanje ne smije ostati zauvijek)
  return (fingers > 0 && since < 3000) || since < quiet;
}

/** Koliko ms nema ni dodira, ni listanja, ni tipkanja (0 dok je prst na zaslonu). */
export function quietFor(): number {
  arm();
  const since = performance.now() - lastAct;
  return fingers > 0 && since < 3000 ? 0 : since;
}

type IdleWindow = { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

/**
 * Pozovi `fn` kad aplikacija miruje: najranije nakon `min` ms, ne dok traje dodir ili skrolanje,
 * a najkasnije nakon `max` ms (da posao ne čeka unedogled). Vraća otkazivanje.
 */
export function whenIdle(fn: () => void, min = 0, max = 2500): () => void {
  if (typeof window === 'undefined') {
    fn();
    return () => {};
  }
  arm();
  const w = window as unknown as IdleWindow;
  const t0 = performance.now();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let idle = 0;
  let done = false;
  const late = () => performance.now() - t0 >= max;
  const run = () => {
    if (done) return;
    done = true;
    fn();
  };
  const check = () => {
    timer = null;
    if (done) return;
    if (userBusy() && !late()) {
      timer = setTimeout(check, 120);
      return;
    }
    if (w.requestIdleCallback && !late()) {
      idle = w.requestIdleCallback(
        () => {
          idle = 0;
          if (userBusy() && !late()) timer = setTimeout(check, 120);
          else run();
        },
        { timeout: 400 },
      );
    } else run();
  };
  timer = setTimeout(check, min);
  return () => {
    done = true;
    if (timer) clearTimeout(timer);
    if (idle) w.cancelIdleCallback?.(idle);
  };
}
