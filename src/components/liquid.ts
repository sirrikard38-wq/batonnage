import { createContext, createElement, ReactNode, useContext, useEffect, useLayoutEffect, useState } from 'react';
import { readFullRoll } from '../logic/tilt';
import { onFrames, SLOW } from './frameClock';

// Odabrani element je pun tekućine koja se naginje s mobitelom (vlasnik, 1. 1. 2027.): prelije se na stranu na koju je mobitel
// nagnut, a na drugoj se razina spusti, najviše za 15 % visine elementa – toliko tek kad je mobitel nagnut 90°. Kao tekućina u
// posudi, malo kasni za mobitelom i malo prebaci prije nego se smiri.
const LEAN = 0.15;
const PULL = 30;
const DRAG = 3.4;
let lean = 0;
let leanV = 0;
let leanAt = 0;
const still = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
/** Koliko je tekućina nagnuta (udio visine elementa; + = udesno, − = ulijevo). */
export function liquidLean(): number {
  if (still?.matches) return 0;
  const now = performance.now();
  let left = leanAt ? Math.min(0.25, (now - leanAt) / 1000) : 0;
  leanAt = now;
  const to = LEAN * Math.sin((readFullRoll() * Math.PI) / 180);
  for (; left > 0; left -= 0.016) {
    const dt = Math.min(0.016, left);
    leanV += ((to - lean) * PULL - leanV * DRAG) * dt;
    lean += leanV * dt;
    // (dalje ne ide ni kad se mobitelom drma)
    if (Math.abs(lean) > LEAN) {
      lean = Math.sign(lean) * LEAN;
      leanV = 0;
    }
  }
  return lean;
}

/** Obris kapljice: zaobljeni krajevi, valoviti gornji i donji rub koji se lagano miču. `tip`: za koliko je površina niža na lijevom (+) ili desnom (−) kraju; drugi kraj je pun do vrha. */
export function blob(L: number, R: number, top: number, bot: number, t: number, amp: number, lead: number, capBreath = 0.07, tip = 0): string {
  const h = bot - top;
  const r = Math.min(h / 2, (R - L) / 2);
  const x0 = L + r;
  const x1 = R - r;
  // valovi su jednako gusti bez obzira na širinu (širok gumb ne smije izgledati ravno)
  const len = Math.max(1, x1 - x0);
  const f = Math.max(1, len / 80);
  const N = Math.max(10, Math.round(10 * f));
  const low = (u: number) => Math.abs(tip) * u * u * (3 - 2 * u);
  const yT = (u: number) => top + low(tip > 0 ? 1 - u : u) + amp * Math.sin(Math.PI * u) * Math.sin(u * 7 * f + t * 3.2);
  const yB = (u: number) => bot + amp * Math.sin(Math.PI * u) * Math.sin(u * 6.3 * f - t * 2.7 + 1.3);
  const pts = (fn: (u: number) => number, rev: boolean) => {
    const out: [number, number][] = [];
    for (let k = 0; k <= N; k++) {
      const u = rev ? 1 - k / N : k / N;
      out.push([x0 + (x1 - x0) * u, fn(u)]);
    }
    return out;
  };
  const n2 = (v: number) => v.toFixed(2);
  // glatko kroz točke (kvadratne krivulje kroz polovišta)
  const smooth = (q: [number, number][]) => {
    let s = '';
    for (let k = 1; k < q.length - 1; k++) {
      s += ` Q${n2(q[k][0])} ${n2(q[k][1])} ${n2((q[k][0] + q[k + 1][0]) / 2)} ${n2((q[k][1] + q[k + 1][1]) / 2)}`;
    }
    const e = q[q.length - 1];
    return s + ` L${n2(e[0])} ${n2(e[1])}`;
  };
  // krajevi lagano „dišu”, a prednji se pri kretanju malo ispupči
  const capR = r * 1.33 * (1 + capBreath * Math.sin(t * 2.1) + Math.max(0, lead));
  const capL = r * 1.33 * (1 + capBreath * Math.sin(t * 2.1 + 1.7) + Math.max(0, -lead));
  const tp = pts(yT, false);
  const bp = pts(yB, true);
  return (
    `M${n2(tp[0][0])} ${n2(tp[0][1])}` +
    smooth(tp) +
    ` C${n2(x1 + capR)} ${n2(tp[N][1])} ${n2(x1 + capR)} ${n2(bp[0][1])} ${n2(bp[0][0])} ${n2(bp[0][1])}` +
    smooth(bp) +
    ` C${n2(x0 - capL)} ${n2(bp[N][1])} ${n2(x0 - capL)} ${n2(tp[0][1])} ${n2(tp[0][0])} ${n2(tp[0][1])} Z`
  );
}

// jedan zajednički sat za sve „tekuće” gumbe (~15 osvježavanja u sekundi, u istim sličicama kao
// pozadine), radi samo dok ga netko treba
const subs = new Set<(t: number) => void>();
let stopClock: (() => void) | null = null;
// vlastito vrijeme (s): dok su tekućine zadržane stoji, pa nastave točno odakle su stale, bez skoka oblika
let clock = 0;
let seen = 0;
let heldUntil = 0;
let rate = 1;
function tick(now: number) {
  const dt = seen ? Math.min(0.2, (now - seen) / 1000) : 0;
  seen = now;
  if (now < heldUntil) {
    rate = 0;
    return;
  }
  // nakon listanja se lagano ponovno razgibaju (~0,5 s), ne trgnu se
  rate = Math.min(1, rate + dt * 2);
  clock += dt * rate;
  subs.forEach((f) => f(clock));
}
/** Dok se stranice listaju, sitne tekućine na gumbima i crtežima miruju – mobitel tada radi samo listanje. */
export function holdLiquids(ms: number) {
  if (typeof performance !== 'undefined') heldUntil = Math.max(heldUntil, performance.now() + ms);
}

/** Skriveni dio aplikacije (npr. popis vina ispod otvorene analize): tekućine u njemu miruju. */
export const LiquidPause = createContext(false);
/**
 * Isto, ali kao stalan predmet u kojem se mijenja samo `current`: tko ga čita ne slaže se iznova kad se dio sakrije ili
 * pokaže (obrubi stotina odgovora, `rub.tsx`).
 */
export const LiquidScope = createContext<{ readonly current: boolean }>({ current: false });
const makeScope = (paused: boolean) => {
  let now = paused;
  return {
    get current() {
      return now;
    },
    set: (v: boolean) => {
      now = v;
    },
  };
};

/** Dio aplikacije u kojem tekućine miruju dok je `paused`. */
export function LiquidGate({ paused, children }: { paused: boolean; children?: ReactNode }) {
  const [scope] = useState(() => makeScope(paused));
  useLayoutEffect(() => scope.set(paused), [scope, paused]);
  return createElement(LiquidScope.Provider, { value: scope }, createElement(LiquidPause.Provider, { value: paused }, children));
}

/** Zovi `fn(vrijeme)` u ritmu tekućina (~15 puta u sekundi), bez slaganja Reacta; vraća odjavu. */
export function onLiquid(fn: (t: number) => void): () => void {
  subs.add(fn);
  if (!stopClock) stopClock = onFrames(SLOW, tick);
  return () => {
    subs.delete(fn);
    if (!subs.size && stopClock) {
      stopClock();
      stopClock = null;
    }
  };
}
/** Trenutačno vrijeme tekućina (s) – stoji dok ga nitko ne treba. */
export const liquidNow = () => clock;

/** Vrijeme (s) za lagano njihanje; dok je `on` false (ili je dio skriven) ne troši ništa. */
export function useLiquidClock(on: boolean): number {
  const [t, setT] = useState(() => clock);
  const paused = useContext(LiquidPause);
  const run = on && !paused;
  useEffect(() => {
    if (run) return onLiquid(setT);
  }, [run]);
  return t;
}
