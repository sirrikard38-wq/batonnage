import React, { startTransition, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, ViewInstance } from 'react-native';
import { scrollParentOf } from '../logic/glide';
import { whenIdle } from '../logic/idle';
import { holdLiquids, LiquidGate, LiquidPause } from './liquid';
import type { PosChannel } from './parts';
import { play } from './play';
import { claimTouch, EDGE, freeTouch, isIOS, ownsGesture, SLOP } from './swipe';

// Stranice koje se listaju prstom lijevo-desno (web): kategorije u krugu (Vidno → Mirisno → Okusno → Zaključno → Vidno …,
// u oba smjera, bez početka i kraja) i lekcije Akademije u nizu, od prve do zadnje (`loop={false}`).
//
// Zašto ne listanje samog preglednika:
// · Kategorije: ono uvijek ima kraj. Na krajevima su zato stajale kopije zadnje i prve stranice, a tihi skok s kopije na
//   pravu došao je tek kad se listanje sasvim smiri. Povlačenje koje bi krenulo prije toga nije imalo kamo – zapelo je, pa
//   uspjelo tek iz 2. ili 3. pokušaja (22. 12. 2026.). Ovdje kopija i skokova nema: svaka stranica zna svoje mjesto u krugu,
//   a sljedeća je uvijek odmah do trenutne.
// · Akademija: ostala je na njemu, pa se na iPhoneu više uopće nije dala listati prstom (22. 12. 2026.). Tamo takvo
//   listanje vodi sam iOS, izvan stranice: kvar se odavde ne vidi (Chromium lista uredno, a WebKitGTK takvo listanje prstom
//   uopće nema) ni ne može popraviti.
//   Zato i nju vodi isti prst kao kategorije – ne vraćati na `ScrollView`.
//
// · Dok prst vuče, stranice ga prate točno (1 px za 1 px) – ma gdje u otvorenoj analizi bio (`grab`), ne samo po njima.
// · Kad prst pusti, stranica nastavi njegovom brzinom i mekano stane (kritično prigušena opruga). To klizanje vodi sam
//   preglednik (gotova putanja, Web Animations), pa ostaje glatko i kad je aplikacija zauzeta. Smije se uhvatiti u svakom
//   trenutku; svaki brzi potez je jedna kategorija dalje, i kad prethodni još nije stao.
// · Dodir na naziv: uvijek jedan korak. Suprotna kategorija dođe odmah do trenutne, bez one između.
// · Visina okvira je uvijek razmjerna položaju između dviju stranica (štap za listanje se rastegne, ne trzne).

/** Čvrstoća opruge (1/s): nakon prsta i nakon dodira na naziv. */
const PULL = 14;
const TAP = 12;
/** Brži potez od ovoga (px/ms) ide na sljedeću kategoriju i kad je kratak. */
const FLICK = 0.25;
/** Polagano povlačenje: od kojeg dijela širine ide dalje (inače se vrati) – kao kod kartica. */
const REACH = 0.33;

const mod = (k: number, n: number) => ((k % n) + n) % n;

type Env = { n: number; width: number; box: HTMLElement; cells: (HTMLElement | null)[]; pos?: PosChannel; ensure: (pages: number[]) => void; arrive: (page: number) => void };
/** Klizanje u tijeku: kamo, koliko dugo (s), položaj u trenutku t i stranica koja kreće odmah iza njega (vidi `goTo`). */
type Run = { to: number; T: number; t0: number; f: (t: number) => number; anims: Animation[]; raf: number; tell: boolean; then: number | null };
/** Prst: dodir, gdje je dotaknuo zaslon, vuče li već, položaj stranica kad je počeo i mjesto na kojem su stajale (ili kamo su išle). */
type Grip = { start: Event; x: number; y: number; on: boolean; x0: number; p0: number; home: number; xs: { t: number; x: number }[]; then: number | null };

/**
 * Pokret kruga (ili niza, `loop` = false), izravno na elementima (bez ponovnog slaganja). Položaj `p` je u stranicama;
 * mjesto k drži stranicu `at.get(k)` – inače redom, a kod dodira na daleku stranicu ona stoji na mjestu susjedne.
 */
function makeRing(start: number, loop: boolean) {
  let env: Env | null = null;
  let p = start;
  const at = new Map<number, number>([[start, start]]);
  const hs: number[] = [];
  const shown: string[] = [];
  const asked = new Set<number>([start]);
  let run: Run | null = null;
  let grip: Grip | null = null;

  // ——— mjesta ———
  const assign = (k: number, page: number) => {
    at.forEach((v, s) => {
      if (v === page) at.delete(s);
    });
    at.set(k, page);
  };
  /** Stranica na mjestu k (u nizu ispred prve i iza zadnje: broj izvan niza, takve stranice nema). */
  const pageIn = (k: number): number => {
    const has = at.get(k);
    if (has !== undefined) return has;
    let near = NaN;
    at.forEach((_, s) => {
      if (Number.isNaN(near) || Math.abs(s - k) < Math.abs(near - k)) near = s;
    });
    const next = Number.isNaN(near) ? k : (at.get(near) ?? 0) + k - near;
    const page = loop ? mod(next, env?.n ?? 1) : next;
    assign(k, page);
    return page;
  };
  /** Put od stranice a do stranice b (−1 = jedna natrag); u krugu najkraći, a suprotna je uvijek naprijed. */
  const way = (a: number, b: number) => {
    if (!loop) return b - a;
    const n = env?.n ?? 1;
    const d = mod(b - a, n);
    return d > n / 2 ? d - n : d;
  };
  /** Dokle se smije: u krugu najdalje za cijeli krug manje jednu (svaka stranica postoji samo jednom), u nizu od prve do zadnje. */
  const within = (to: number) => {
    const n = env?.n ?? 1;
    const a = Math.floor(p);
    const b = Math.ceil(p);
    const lo = loop ? b - n + 1 : a - pageIn(a);
    const hi = loop ? a + n - 1 : b + n - 1 - pageIn(b);
    return Math.max(lo, Math.min(hi, to));
  };
  /** Stranica koja ulazi, a još nije složena, složi se odmah – nikad ne klizi prazna. */
  const need = (pages: number[]) => {
    const more = pages.filter((k) => env?.cells[k] && !asked.has(k));
    if (!more.length) return;
    more.forEach((k) => asked.add(k));
    env?.ensure(more);
  };

  // ——— slika ———
  const shift = (page: number, d: number) => {
    const c = env?.cells[page];
    if (!env || !c) return;
    const s = `translate3d(${(d * env.width).toFixed(2)}px,0,0)`;
    if (shown[page] === s) return;
    shown[page] = s;
    c.style.transform = s;
  };
  /** Stranice na položaju q: dvije koje se vide jedna do druge, ostale čekaju izvan okvira, svaka sa svoje strane. */
  const put = (q: number) => {
    if (!env) return;
    const a = Math.floor(q);
    const b = Math.ceil(q);
    const A = pageIn(a);
    const B = pageIn(b);
    const mid = loop ? mod(Math.round(q), env.n) : pageIn(Math.round(q));
    for (let i = 0; i < env.n; i++) {
      if (i === A) shift(i, a - q);
      else if (i === B) shift(i, b - q);
      else {
        const d = way(mid, i);
        shift(i, d < 0 || (d === 0 && a < q) ? Math.min(-1, d) : Math.max(1, d));
      }
    }
  };
  const height = (q: number) => {
    if (!env) return;
    const a = Math.floor(q);
    const ha = hs[pageIn(a)];
    const hb = hs[pageIn(Math.ceil(q))];
    // (stranica koja još nije složena ne mijenja visinu)
    if (ha || hb) env.box.style.height = `${(ha && hb ? ha + (hb - ha) * (q - a) : ha || hb).toFixed(1)}px`;
  };
  // stranice koje se ne gledaju ne primaju ni dodir ni fokus (npr. strelice iPhoneove tipkovnice)
  const alive = (page: number, only: boolean) =>
    env?.cells.forEach((c, i) => {
      if (i === page) c?.removeAttribute('inert');
      else if (only && c && !c.hasAttribute('inert')) c.setAttribute('inert', '');
    });

  // ——— svjetlo i nazivi (kanal položaja) ———
  /** Položaj u stranicama (suprotna kategorija: bez zadržavanja na onoj između; daleka lekcija: razmjerno preko svih). */
  const told = (q: number) => {
    const a = Math.floor(q);
    const t = q - a;
    const A = pageIn(a);
    if (!t) return A;
    const B = pageIn(a + 1);
    const d = way(A, B);
    if (!loop || Math.abs(d) <= 1) return A + d * t;
    return t < 0.5 ? A + Math.sign(d) * t : B - Math.sign(d) * (1 - t);
  };
  let telling = false;
  const say = () => {
    telling = true;
    env?.pos?.emit(told(p));
  };
  /** Kraj praćenja prsta: svjetlo i naziv ostaju na stranici `page` (ne vrate se na tren na staru). */
  const hush = (page: number) => {
    if (telling) env?.pos?.emit(page);
    telling = false;
    env?.pos?.emit(null);
  };

  // ——— klizanje ———
  const clock = (r: Run) => {
    const c = r.anims[0]?.currentTime;
    return Math.max(0, typeof c === 'number' ? c : performance.now() - r.t0) / 1000;
  };
  // Safari vrijeme putanje javlja zaokruženo (0,64 umjesto 0,6400000000000003), pa se kraj ne smije čekati na točan broj:
  // klizanje se tada nikad ne zaključi – aplikacija misli da je još na staroj kategoriji, a rub odabranih odgovora miruje
  // (22. 12. 2026.)
  const ended = (r: Run, t: number) => t > r.T - 0.0015;
  const spot = (r: Run, t: number) => (ended(r, t) ? r.to : r.f(t));
  const speed = (r: Run | null) => {
    if (!r) return 0;
    const t = clock(r);
    const t1 = Math.max(0, t - 0.004);
    return ended(r, t) ? 0 : (r.f(t + 0.004) - r.f(t1)) / (t + 0.004 - t1);
  };
  /** Mirno na stranici `page`: položaj se opet broji od početka kruga (vidi se isto). */
  const rest = (page: number) => {
    p = page;
    at.clear();
    at.set(page, page);
    put(p);
    height(p);
    alive(page, true);
  };
  const tick = () => {
    const r = run;
    if (!r || !env) return;
    const t = clock(r);
    p = spot(r, t);
    if (r.tell) say();
    height(p);
    holdLiquids(220);
    if (!ended(r, t)) {
      r.raf = requestAnimationFrame(tick);
      return;
    }
    run = null;
    const page = pageIn(r.to);
    rest(page);
    if (r.then !== null) return goTo(r.then);
    env.arrive(page);
    hush(page);
  };
  /** Zaustavi klizanje točno tu gdje jest; vraća mjesto na koje je išlo. */
  const halt = (): number => {
    const r = run;
    if (!r) return Math.round(p);
    run = null;
    cancelAnimationFrame(r.raf);
    // (preglednik ga je u međuvremenu odveo još djelić sekunde dalje)
    p = spot(r, clock(r) + 0.012);
    put(p);
    height(p);
    r.anims.forEach((a) => a.cancel());
    return r.to;
  };
  /** Klizanje od sadašnjeg položaja do mjesta `to`, početnom brzinom v (stranica/s). */
  const glide = (to: number, v: number, w: number, tell: boolean) => {
    const e = env;
    if (!e) return;
    const x = p - to;
    // brzina prsta se nastavlja, ali najviše toliko da stranica ne preleti cilj (a s kraja niza nikamo)
    const v0 = v * x < 0 ? Math.sign(v) * Math.min(Math.abs(v), w * Math.abs(x)) : !loop && !x ? 0 : Math.max(-2, Math.min(2, v));
    const free = (t: number) => (x + (v0 + w * x) * t) * Math.exp(-w * t);
    let T = 0.1;
    while (T < 1.2 && Math.abs(free(T)) * e.width > 0.7) T += 0.02;
    // (ostatak ispod 1 px raspodijeli se po cijelom putu, pa stane točno na cilju)
    const left = free(T);
    const f = (t: number) => to + free(t) - (left * t) / T;
    const N = Math.round(T * 60);
    const path = Array.from({ length: N + 1 }, (_, j) => f((T * j) / N));
    const lo = Math.floor(Math.min(...path));
    const hi = Math.ceil(Math.max(...path));
    const pages: number[] = [];
    for (let k = lo; k <= hi; k++) pages.push(pageIn(k));
    need(pages);
    const anims: Animation[] = [];
    pages.forEach((page, j) => {
      const c = e.cells[page];
      if (c?.animate) anims.push(play(c, path.map((q) => ({ transform: `translate3d(${((lo + j - q) * e.width).toFixed(2)}px,0,0)` })), { duration: T * 1000, easing: 'linear', fill: 'backwards' }));
    });
    // (ispod putanje već stoji konačni raspored, pa na kraju nema nikakvog skoka; `backwards`: ni dok putanja čeka početak)
    put(to);
    alive(pageIn(to), false);
    run = { to, T, t0: performance.now(), f, anims, raf: requestAnimationFrame(tick), tell, then: null };
  };

  /** Dodir na naziv (ili odabir izvana): jedan korak najkraćim putem. */
  const goTo = (page: number) => {
    if (!env) return;
    if (grip?.on) {
      grip.then = page;
      return;
    }
    const v = speed(run);
    const here = run ? run.to : Math.round(p);
    if (run) run.then = null;
    if (pageIn(here) === page) return;
    // niz, usred klizanja: manja lekcija dolazi slijeva, veća zdesna, a ona između dviju koje se vide kreće čim se stane
    if (run && !loop && pageIn(Math.floor(p)) < page && page < pageIn(Math.ceil(p))) {
      run.then = page;
      return;
    }
    const going = run ? Math.sign(run.to - p) : 0;
    halt();
    hush(page);
    // već se vidi: na njezino mjesto; inače dođe odmah iza one koja se vidi (ili prema kojoj se upravo ide)
    let to: number | null = null;
    at.forEach((i, k) => {
      if (i === page && Math.abs(k - p) < 1) to = k;
    });
    if (to === null) {
      if (loop) to = here + (going || Math.sign(way(pageIn(here), page)));
      else to = page < pageIn(Math.floor(p)) ? Math.floor(p) - 1 : Math.ceil(p) + 1;
      assign(to, page);
    }
    glide(to, v, TAP, false);
  };
  /** Za jednu stranicu dalje ili natrag (dodirna ploha računala). */
  const step = (dir: number) => {
    if (grip?.on || !env) return;
    const v = speed(run);
    const to = halt() + dir;
    glide(within(to), v, TAP, true);
  };

  // ——— prst ———
  const down = (e: TouchEvent) => {
    if (!env || env.n < 2) return;
    // (drugi prst: povlačenje je gotovo)
    if (grip) return release(null);
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    // (lijevi rub je „natrag”; niz koji se sam lista, polje u koje se piše i sl. zadržavaju svoj dodir)
    if (t.clientX < EDGE || ownsGesture(e.target)) return;
    claimTouch(e);
    grip = { start: e, x: t.clientX, y: t.clientY, on: false, x0: 0, p0: 0, home: 0, xs: [{ t: e.timeStamp, x: t.clientX }], then: null };
  };
  const move = (e: TouchEvent) => {
    const g = grip;
    if (!g || !env) return;
    if (e.touches.length !== 1) return release(null);
    const t = e.touches[0];
    g.xs.push({ t: e.timeStamp, x: t.clientX });
    if (g.xs.length > 12) g.xs.shift();
    if (!g.on) {
      const dx = t.clientX - g.x;
      const dy = Math.abs(t.clientY - g.y);
      if (Math.abs(dx) < SLOP && dy < SLOP) return;
      // okomito: stranica se lista gore-dolje, ovaj dodir više nije naš
      if (Math.abs(dx) <= dy) {
        grip = null;
        return;
      }
      // kraj niza: ispred prve i iza zadnje lekcije nema ništa, pa povlačenje pripada stranici („natrag”, magnet)
      if (!loop && !run && within(p - Math.sign(dx)) === p) {
        freeTouch(g.start);
        grip = null;
        return;
      }
      g.on = true;
      g.x0 = g.x + Math.sign(dx) * SLOP;
      g.home = halt();
      g.p0 = p;
      // (gumb pod prstom više nije pritisnut – kao kod običnog listanja)
      e.currentTarget?.dispatchEvent(new Event('scroll'));
    }
    if (e.cancelable) e.preventDefault();
    p = g.p0 - (t.clientX - g.x0) / env.width;
    if (!loop) p = within(p);
    const a = Math.floor(p);
    const b = Math.ceil(p);
    need([pageIn(a), pageIn(b)]);
    at.forEach((_, k) => {
      if (k < a || k > b) at.delete(k);
    });
    holdLiquids(220);
    say();
    put(p);
    height(p);
  };
  const release = (e: TouchEvent | null) => {
    const g = grip;
    grip = null;
    if (!g || !g.on || !env) return;
    if (g.then !== null && pageIn(Math.round(p)) !== g.then) return goTo(g.then);
    const last = g.xs[g.xs.length - 1];
    const first = g.xs.find((q) => last.t - q.t <= 90) ?? last;
    // brzina prsta (px/ms) iz zadnjih ~90 ms; ako je prije puštanja stao, nema je
    const vx = !e || e.timeStamp - last.t > 70 || last.t - first.t < 1 ? 0 : (last.x - first.x) / (last.t - first.t);
    let to: number;
    if (Math.abs(vx) > FLICK && Math.abs(last.x - g.x) > 2 * SLOP) {
      const dir = vx < 0 ? 1 : -1;
      to = dir > 0 ? Math.floor(p) + 1 : Math.ceil(p) - 1;
      // uhvaćena usred klizanja i gurnuta dalje istim smjerom: još jedna kategorija iza one prema kojoj je išla
      if (Math.sign(g.home - g.p0) === dir && (g.home - to) * dir >= 0) to = g.home + dir;
    } else {
      // (uhvaćena usred klizanja: do bliže stranice)
      const k = p - g.home;
      to = g.home + Math.sign(k) * Math.max(0, Math.ceil(Math.abs(k) - (Math.abs(g.p0 - g.home) < 0.05 ? REACH : 0.5)));
    }
    glide(within(to), (-vx * 1000) / env.width, PULL, true);
  };
  const cancel = () => release(null);
  // dodirna ploha računala: vodoravno klizanje dvama prstima je jedan korak
  const wh = { at: -1e9, sum: 0, used: false };
  const wheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || ownsGesture(e.target)) return;
    e.preventDefault();
    if (e.timeStamp - wh.at > 160) {
      wh.sum = 0;
      wh.used = false;
    }
    wh.at = e.timeStamp;
    wh.sum += e.deltaX;
    if (wh.used || Math.abs(wh.sum) < 30) return;
    wh.used = true;
    step(Math.sign(wh.sum));
  };

  /** Koliko su stranice visoke (između listanja se okvir odmah uskladi). */
  const measure = () => {
    env?.cells.forEach((c, i) => {
      if (c) hs[i] = c.offsetHeight;
    });
    if (!run && !grip?.on) height(p);
  };

  return {
    /** Nakon svakog slaganja. Prvo slaganje ili nova širina: sve odmah na svoje mjesto. */
    env: (e: Env) => {
      const was = env;
      env = e;
      measure();
      if (was?.width === e.width) {
        // nova stranica na kraju niza (kviz: rezultat, čim je sve odgovoreno) čeka sa strane, kao i ostale
        if (was.n !== e.n) {
          const to = run ? run.to : p;
          put(to);
          alive(pageIn(Math.round(to)), !run);
        }
        return;
      }
      const page = pageIn(halt());
      shown.length = 0;
      rest(page);
    },
    measure,
    goTo,
    /** Dio zaslona po kojem prst lista kategorije; vraća odjavu. */
    listen: (el: HTMLElement) => {
      el.addEventListener('touchstart', down, { passive: true });
      el.addEventListener('touchmove', move, { passive: false });
      el.addEventListener('touchend', release, { passive: true });
      el.addEventListener('touchcancel', cancel, { passive: true });
      el.addEventListener('wheel', wheel, { passive: false });
      // (Android: bez ovoga preglednik nakon zamaha gore-dolje preuzme i vodoravni potez. Safari bi to spojio s pravilima
      // samih gumba tako da se preko njih ne bi moglo listati ni gore-dolje – njemu je dovoljno preuzimanje u `move`.)
      if (!isIOS()) el.style.touchAction = 'pan-y';
      return () => {
        el.removeEventListener('touchstart', down);
        el.removeEventListener('touchmove', move);
        el.removeEventListener('touchend', release);
        el.removeEventListener('touchcancel', cancel);
        el.removeEventListener('wheel', wheel);
        el.style.touchAction = '';
      };
    },
    stop: () => {
      grip = null;
      halt();
    },
  };
}

export type RingProps = {
  width: number;
  index: number;
  onIndex: (i: number) => void;
  pages: React.ReactNode[];
  pos?: PosChannel;
  /** u krug (zadano) ili redom, od prve do zadnje */
  loop?: boolean;
  /** ostale stranice složi unaprijed dok aplikacija miruje (inače tek kad im se priđe) */
  eager?: boolean;
  /** lagane stranice (tekst): slažu se brzo jedna za drugom, bez dugog čekanja na mirovanje */
  light?: boolean;
  /** po čemu prst lista osim po samim stranicama: 'page' = po cijelom zaslonu koji se s njima lista gore-dolje, inače po tom dijelu */
  grab?: 'page' | React.RefObject<ViewInstance | null>;
};

export function Ring({ width, index, onIndex, pages, pos, loop = true, eager = true, light = false, grab }: RingProps) {
  const n = pages.length;
  const paused = useContext(LiquidPause);
  const box = useRef<ViewInstance>(null);
  const cells = useRef<(HTMLElement | null)[]>([]);
  const [ring] = useState(() => makeRing(index, loop));
  // Stranice koje su već složene. Odmah samo trenutna (otvaranje je zato brzo), zatim – jedna po jedna, dok aplikacija
  // miruje – njezine susjede, pa ostale. Jednom složena stranica ostaje.
  const [mounted, setMounted] = useState<number[]>([index]);
  const add = (list: number[]) =>
    setMounted((m) => {
      const more = list.filter((k) => !m.includes(k));
      return more.length ? [...m, ...more] : m;
    });
  const born = useRef(0);
  useEffect(() => {
    born.current = performance.now();
  }, []);
  useEffect(() => {
    const near = [index, index + 1, index - 1].map((k) => (loop ? mod(k, n) : k)).filter((k) => k >= 0 && k < n);
    const next = [...near, ...(eager ? Array.from({ length: n }, (_, k) => k) : [])].find((k) => !mounted.includes(k));
    if (next === undefined) return;
    // (kao prijelaz: slaganje stranice se prekida čim prst nešto zatraži)
    const go = () => startTransition(() => add([next]));
    const soon = near.includes(next);
    if (light) {
      // (prvih pola sekunde ništa – tada zaslon još ulazi)
      const enter = Math.max(0, 500 - (performance.now() - born.current));
      return whenIdle(go, enter + (soon ? 30 : 120), enter + (soon ? 250 : 900));
    }
    return soon ? whenIdle(go, 120, 700) : whenIdle(go, 400, 4000);
  }, [index, n, mounted, loop, eager, light]);

  useLayoutEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (!el || !width) return;
    ring.env({
      n,
      width,
      box: el,
      cells: cells.current,
      pos,
      ensure: add,
      arrive: (page) => {
        if (page !== index) onIndex(page);
      },
    });
  });
  // dodir na naziv: kreće odmah (i kad je prst stranice upravo poslao drugamo); odabir izvana čim se složi
  useEffect(() => pos?.onGo(ring.goTo), [ring, pos]);
  useEffect(() => ring.goTo(index), [ring, index]);
  useEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (!el) return;
    // visina prati sadržaj i kad ga ne promijeni slaganje (font, slika)
    let raf = 0;
    const ro =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(ring.measure);
          });
    cells.current.forEach((c) => c && ro?.observe(c));
    const parts = grab === 'page' ? [scrollParentOf(el) ?? el] : [el, grab?.current as unknown as HTMLElement | null | undefined];
    const offs = parts.map((a) => a && ring.listen(a));
    // (preglednik zna sam pomaknuti okvir prema polju koje dobije fokus)
    const hold = () => {
      if (el.scrollLeft || el.scrollTop) el.scrollTo(0, 0);
    };
    el.addEventListener('scroll', hold, { passive: true });
    return () => {
      ro?.disconnect();
      cancelAnimationFrame(raf);
      offs.forEach((off) => off?.());
      el.removeEventListener('scroll', hold);
      ring.stop();
    };
  }, [ring, grab, n]);

  return (
    // (povlačenje mišem ne smije označavati tekst)
    <View ref={box} {...({ dataSet: { ring: '' } } as object)} style={[{ width, overflow: 'hidden' }, { userSelect: 'none' } as object]}>
      {pages.map((page, i) => (
        <View
          key={i}
          ref={(el) => {
            cells.current[i] = el as unknown as HTMLElement | null;
          }}
          style={[{ position: 'absolute', left: 0, top: 0, width }, { willChange: 'transform' } as object]}
        >
          {/* tekuće animacije žive samo na stranici koja se gleda */}
          {i === index || mounted.includes(i) ? <LiquidGate paused={paused || i !== index}>{page}</LiquidGate> : null}
        </View>
      ))}
    </View>
  );
}
