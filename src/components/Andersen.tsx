// Andersenovo prvo slovo u analizi: pet stilova (gravirano slovo + ukras + pisani font naziva vina),
// pri svakom otvaranju analize nasumično jedan (ne isti kao prošli put).
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { Text } from './Txt';
import { currentTilt } from '../logic/tilt';
import { Anim, AndersenStyle, engrave, Engraved, OutlineLook } from './andersen/engrave';
import type { PosChannel } from './parts';

// odabrani izgled: „prazna čaša” – slovo i ukrasi kao dvostruka zlatna crta, bez punjenja
const LOOK: OutlineLook = { v: 3 };

export type { AndersenStyle };

export const ANDERSEN: AndersenStyle[] = [
  { id: 'loza', cap: "'Abril Fatface', serif", cw: 400, script: "'Pinyon Script', cursive", ss: 1.15 },
  { id: 'ruza', cap: "'Playfair Display', serif", cw: 900, script: "'Petit Formal Script', cursive", ss: 0.95 },
  { id: 'akantus', cap: "'Old Standard TT', serif", cw: 700, script: "'Great Vibes', cursive", ss: 1.35 },
  { id: 'hrast', cap: "'Bodoni Moda', serif", cw: 900, script: "'Italianno', cursive", ss: 1.55 },
  { id: 'brsljan', cap: "'DM Serif Display', serif", cw: 400, script: "'Parisienne', cursive", ss: 1.15 },
];

let lastPick = -1;
/** Nasumičan stil, ali ne isti kao zadnji put. */
/**
 * Je li font Andersenova stila spreman (web). Naslov (npr. „Nastavi analizu”) se slaže odmah pri pokretanju aplikacije, dok popis fontova
 * (stylesheet s Google Fontsa) možda još nije stigao: tada `document.fonts.load` ne nađe ništa i vrati se odmah,
 * pa bi slovo bilo izmjereno zamjenskim fontom (kućica manja od pravog slova, ukras i osnovna crta krivo).
 * Zato se pita iznova dok font ne stigne (najviše nekoliko sekundi, pa se slovo složi s onim što ima).
 */
export function useAndersenFont(st: AndersenStyle, size: number, letter: string): boolean {
  const [ready, setReady] = useState(() => Platform.OS !== 'web' || typeof document === 'undefined' || !document.fonts);
  useEffect(() => {
    if (ready) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const font = `${st.cw} ${size}px ${st.cap}`;
    const done = () => {
      if (!gone) setReady(true);
    };
    // najdulje se čeka toliko – i kad preuzimanje fonta zapne (obećanje tada dugo ne javi ništa)
    const limit = setTimeout(done, 4000);
    const ask = () => {
      document.fonts.load(font, letter).then((faces) => {
        if (gone) return;
        if (faces.length) done();
        else timer = setTimeout(ask, 120);
      }, done);
    };
    ask();
    return () => {
      gone = true;
      clearTimeout(limit);
      if (timer) clearTimeout(timer);
    };
  }, [ready, st, size, letter]);
  return ready;
}

/** Fontovi velikih slova koji su se već učitali. */
const LOADED = new Set<string>();
const loadCap = (font: string, letter: string) =>
  document.fonts.load(font, letter).then((faces) => {
    if (faces.length) LOADED.add(font);
  });
/** Pripremi fontove naziva vina dok se on još upisuje (veliko slovo te veličine i pisani ostatak). */
export function useWarmAndersen(st: AndersenStyle, size: number) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !document.fonts) return;
    loadCap(`${st.cw} ${size}px ${st.cap}`, 'A').catch(() => undefined);
    document.fonts.load(`${size}px ${st.script}`, 'a').catch(() => undefined);
  }, [st, size]);
}

export function pickAndersen(): AndersenStyle {
  let i = Math.floor(Math.random() * ANDERSEN.length);
  if (i === lastPick) i = (i + 1 + Math.floor(Math.random() * (ANDERSEN.length - 1))) % ANDERSEN.length;
  lastPick = i;
  return ANDERSEN[i];
}

// jedna petlja za sve inicijale: iscrtavanje crtu po crtu i zlatni odsjaj koji prati nagib
const RUN: { a: Anim; t0: number }[] = [];
const TILTERS = new Set<(t: number) => void>();
let loop = 0;
let lastTick = 0;
let lastTilt = 9;
let lastTiltAt = 0;
// Odsjaj prati nagib samo slovima koja se stvarno vide (slovo na skrivenoj kartici ili izvan zaslona miruje),
// najviše 10 puta u sekundi i tek za promjenu veću od ~1° – mobitel u ruci stalno sitno drhti, a svako novo
// crtanje graviranog slova (filtri, prijelazi) skupo je, osobito u Safariju.
const SHOWN = new WeakMap<Element, (t: number) => void>();
let watcher: IntersectionObserver | null = null;
function watch(el: Element, f: (t: number) => void) {
  if (typeof IntersectionObserver === 'undefined') {
    TILTERS.add(f);
    return;
  }
  if (!watcher)
    watcher = new IntersectionObserver((list) => {
      for (const e of list) {
        const fn = SHOWN.get(e.target);
        if (!fn) continue;
        if (e.isIntersecting) {
          TILTERS.add(fn);
          if (lastTilt !== 9) fn(lastTilt);
          wake();
        } else TILTERS.delete(fn);
      }
    });
  SHOWN.set(el, f);
  watcher.observe(el);
}
function unwatch(el: Element | null, f: (t: number) => void) {
  TILTERS.delete(f);
  if (el && watcher) {
    watcher.unobserve(el);
    SHOWN.delete(el);
  }
}
/** Pokreni petlju; ako je zapela (mobitel je prekinuo crtanje dok je aplikacija bila u pozadini), kreni iznova. */
function wake() {
  if (loop && performance.now() - lastTick < 400) return;
  if (loop) cancelAnimationFrame(loop);
  lastTick = performance.now();
  loop = requestAnimationFrame(tick);
}
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (RUN.length || TILTERS.size)) wake();
  });
function tick(now: number) {
  lastTick = performance.now();
  for (let i = RUN.length - 1; i >= 0; i--) {
    const { a, t0 } = RUN[i];
    const k = (now - t0 - a.delay) / a.dur;
    if (k < 0) continue;
    if (k >= 1) {
      a.apply(1, true);
      RUN.splice(i, 1);
      continue;
    }
    a.apply(k);
  }
  if (now - lastTiltAt > 100 && TILTERS.size && !document.hidden) {
    lastTiltAt = now;
    const t = Math.max(-1, Math.min(1, currentTilt() / 30));
    if (Math.abs(t - lastTilt) > 0.035) {
      lastTilt = t;
      TILTERS.forEach((f) => f(t));
    }
  }
  loop = RUN.length || TILTERS.size ? requestAnimationFrame(tick) : 0;
}
// slova koja su trenutno prazna: takvo se slovo iscrta čim je na zaslonu, bez obzira na to što ga je ispraznilo
const EMPTY = new WeakSet<Engraved>();
function play(e: Engraved) {
  EMPTY.delete(e);
  const now = performance.now();
  // (ako se isto slovo još iscrtava – npr. brz povratak na karticu – stari krug se prekine, inače bi slovo na
  // kraju starog kruga kratko skočilo unatrag)
  for (let i = RUN.length - 1; i >= 0; i--) if (e.anims.includes(RUN[i].a)) RUN.splice(i, 1);
  e.anims.forEach((a) => {
    a.prep?.();
    a.apply(0);
    RUN.push({ a, t0: now });
  });
  wake();
  // osigurač: ako crtanje ne stigne do kraja (petlja zapne), slovo se dovrši
  setTimeout(
    () => {
      for (let i = RUN.length - 1; i >= 0; i--)
        if (RUN[i].t0 === now && e.anims.includes(RUN[i].a)) {
          RUN[i].a.apply(1, true);
          RUN.splice(i, 1);
        }
    },
    Math.max(0, ...e.anims.map((a) => a.delay + a.dur)) + 1200,
  );
}

/** Slovo prazno (ništa nacrtano) – npr. dok kartica nije na ekranu, da se pri povratku iscrta iz praznog. */
function blank(e: Engraved) {
  EMPTY.add(e);
  for (let i = RUN.length - 1; i >= 0; i--) if (e.anims.includes(RUN[i].a)) RUN.splice(i, 1);
  e.anims.forEach((a) => {
    a.prep?.();
    a.apply(0);
  });
}

// Slova naslova kategorija pri listanju: slovo se iscrta ČIM se pojavi na zaslonu (dok stranica još ulazi),
// a ne tek kad listanje stane. Ista kategorija može biti na zaslonu dvaput (stranica i njena kopija na kraju
// kruga) – ta se slova iscrtavaju zajedno, pa tihi skok s kopije na pravu stranicu ne prekida crtanje.
type Member = { visible: () => boolean; play: () => void; blank: () => void };
type Group = { seen: boolean; members: Set<Member> };
const GROUPS = new WeakMap<PosChannel, Map<string | number, Group>>();
function groupOf(pos: PosChannel, twin: string | number): Group {
  let m = GROUPS.get(pos);
  if (!m) GROUPS.set(pos, (m = new Map()));
  let g = m.get(twin);
  if (!g) m.set(twin, (g = { seen: false, members: new Set() }));
  return g;
}
/** Je li element (barem dijelom) na zaslonu. */
function onScreen(el: unknown): boolean {
  const node = el as { getBoundingClientRect?: () => { top: number; bottom: number; left: number; right: number } } | null;
  if (!node?.getBoundingClientRect || typeof window === 'undefined') return false;
  const r = node.getBoundingClientRect();
  return r.right > 0 && r.left < window.innerWidth && r.bottom > 0 && r.top < window.innerHeight;
}
function check(g: Group) {
  let any = false;
  g.members.forEach((m) => {
    if (!any && m.visible()) any = true;
  });
  if (!any) {
    // (otišlo sa zaslona: slovo se isprazni, pa se pri sljedećem dolasku iscrtava iz praznog – nikad ne bljesne gotovo)
    if (g.seen) g.members.forEach((m) => m.blank());
    g.seen = false;
  } else if (!g.seen) {
    g.seen = true;
    g.members.forEach((m) => m.play());
  }
}

/**
 * Gravirano slovo. `big` = naziv vina (bogat ukras), inače mali ukras za naslov kategorije.
 * `replay` – svaka promjena ponovo iscrta slovo (npr. kad se kategorija odabere dodirom na kotač).
 * `pos` + `twin` – položaj listanja kategorija i oznaka kategorije: slovo se iscrta čim pri listanju uđe na zaslon.
 */
export function AndersenInitial({ letter, st, size, big, replay, color, onSize, pos, twin, still = false, hold = false, blankOn, pace = 1 }: { letter: string; st: AndersenStyle; size: number; big?: boolean; replay?: number; color?: string; /** veličina slova bez ukrasa (raspored oko njega ovisi o njoj) */ onSize?: (w: number, h: number) => void; pos?: PosChannel; twin?: string | number; /** odsjaj ne prati nagib (mali naslovi – manje crtanja) */ still?: boolean; /** dok je true, slovo je prazno (npr. ispod uvoda); kad se pusti, iscrta se */ hold?: boolean; /** svaka promjena isprazni slovo (npr. kartica je otišla s ekrana) – sljedeće iscrtavanje kreće iz praznog */ blankOn?: number; /** koliko puta sporije se iscrtava (1 = uobičajeno) */ pace?: number }) {
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const eng = useRef<Engraved | null>(null);
  const group = useRef<Group | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const sizeRef = useRef(onSize);
  const holdRef = useRef(hold);
  useEffect(() => {
    sizeRef.current = onSize;
    holdRef.current = hold;
  });
  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let gone = false;
    const font = `${st.cw} ${size}px ${st.cap}`;
    const build = () => {
      const el = host.current as unknown as HTMLElement | null;
      if (gone || !el) return;
      const e = engrave(letter, st, size, !!big, LOOK, pace);
      el.innerHTML = '';
      el.appendChild(e.svg);
      // (za pozadinu je slovo natpis: loza se izmiče i njemu)
      el.setAttribute('data-textbox', '1');
      eng.current = e;
      if (!still) watch(e.svg, e.tilt);
      e.tilt(lastTilt === 9 ? 0 : lastTilt);
      setBox({ w: e.W, h: e.H });
      sizeRef.current?.(e.W, e.H);
      // (zadržano slovo, i slovo kategorije koja nije na zaslonu, ostaje prazno; nikad se ne pokaže gotovo pa onda
      // iscrta ispočetka; iscrta se čim uđe na zaslon – vidi promatrača niže)
      const gr = group.current;
      if (holdRef.current) blank(e);
      else if (gr && !onScreen(el)) {
        blank(e);
      } else play(e);
    };
    // slovo se mjeri tek kad se font učita (inače bi mjere bile od zamjenskog fonta); slovo o čijoj veličini ovisi raspored
    // složi se odmah ako je font već tu, pa se ono oko njega pomakne samo jednom
    if (sizeRef.current && LOADED.has(font) && document.fonts.check(font, letter)) build();
    else
      Promise.race([loadCap(font, letter), new Promise((r) => setTimeout(r, 2500))])
        .catch(() => undefined)
        .then(build);
    return () => {
      gone = true;
      if (eng.current) unwatch(eng.current.svg, eng.current.tilt);
      eng.current = null;
    };
  }, [letter, st, size, big, still, pace]);
  // listanje kategorija: čim se slovo pojavi na zaslonu, iscrtava se (zajedno sa svojom kopijom u krugu)
  useEffect(() => {
    if (Platform.OS !== 'web' || !pos || twin === undefined) return;
    const g = groupOf(pos, twin);
    const me: Member = { visible: () => onScreen(host.current), play: () => void (eng.current && play(eng.current)), blank: () => void (eng.current && blank(eng.current)) };
    g.members.add(me);
    // (slovo koje je već na zaslonu ne crta se iznova na prvi pomak)
    if (me.visible()) g.seen = true;
    group.current = g;
    const off = pos.sub((p) => {
      if (p !== null) check(g);
    });
    return () => {
      off();
      g.members.delete(me);
      group.current = null;
    };
  }, [pos, twin]);
  // Prazno slovo koje uđe na zaslon uvijek se iscrta – i kad nije došlo listanjem: stranica doklizi zdesna, skrola se do
  // naslova koji je bio izvan zaslona, ili je font stigao tek kad je naslov već otišao. Promatra se stalno.
  useEffect(() => {
    const el = host.current as unknown as HTMLElement | null;
    if (Platform.OS !== 'web' || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((list) => {
      const e = eng.current;
      if (!list[list.length - 1].isIntersecting || !e || !EMPTY.has(e) || holdRef.current) return;
      const g = group.current;
      if (g) {
        g.seen = true;
        g.members.forEach((m) => m.play());
      } else play(e);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // pušteno slovo (npr. uvod je završio) se iscrta iz praznog
  useEffect(() => {
    if (hold || !eng.current) return;
    play(eng.current);
  }, [hold]);
  // isprazni (npr. kartica je otišla s ekrana): pri povratku se slovo iscrtava iz praznog, bez bljeska gotovog slova
  useEffect(() => {
    if (blankOn === undefined || !eng.current) return;
    blank(eng.current);
  }, [blankOn]);
  useEffect(() => {
    if (replay === undefined || replay < 0 || !eng.current || holdRef.current) return;
    const g = group.current;
    if (g) {
      // već se iscrtava od trenutka kad je pri listanju ušlo na zaslon – ne kreće ispočetka kad listanje stane
      if (g.seen) return;
      g.seen = true;
      g.members.forEach((m) => m.play());
      return;
    }
    // (slovo koje se već iscrtava otkad je ušlo na zaslon ne kreće ispočetka)
    if (blankOn !== undefined && !EMPTY.has(eng.current)) return;
    play(eng.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay]);
  if (Platform.OS !== 'web') return <Text style={{ fontFamily: st.cap, fontSize: size * 0.8, color }}>{letter}</Text>;
  // dok se font učitava, mjesto je otprilike veličine slova
  return <View ref={host} pointerEvents="none" style={{ width: box ? box.w : size * 0.7, height: box ? box.h : size * 0.7 }} />;
}
