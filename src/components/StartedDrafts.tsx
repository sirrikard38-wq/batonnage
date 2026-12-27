// Započete analize na kartici Analiza: opći naslov „Nastavi analizu”, ispod svaka analiza kao mala lokvica svog vina –
// nepravilna, uvijek iste veličine (koliko god ih je; jedina stoji u sredini) i lagano pluta (vlasnik, 24. 12.).
// Dodir na naziv nastavlja tu analizu; križić je briše. Na istom mjestu tada stoji „Obrisano”, a ispod „Vrati” sa
// sekundama do nestanka (svaki put nasumično 8,5–10 s): „Vrati” je vraća točno tamo gdje je bila; inače se lokvica polako
// ugasi, a ostalo se glatko posloži (bez skoka).
import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextStyle, useWindowDimensions, View, ViewInstance } from 'react-native';
import { mark } from '../data/savjeti';
import { useT } from '../i18n';
import type { Draft } from '../logic/types';
import { lookFromAnswers } from '../logic/wineLook';
import { draftKey, draftStarted, draftWine, useApp } from '../store';
import { useK } from '../textScale';
import { C, head, MAX_W } from '../theme';
import { AndersenInitial, pickAndersen, useAndersenFont } from './Andersen';
import { PenCross, redraw, still } from './PenCross';
import { play } from './play';
import { Floating, paintPuddle, Puddle, puddleInset, puddleOf } from './Puddle';
import { useSlowWater } from './slowWater';
import { boxed, H, lineFitSize, T, TapRow, textWidth, useFontsTick, usePlain } from './ui';

// dvije u retku (razmak 8): na webu točna polovica, drugdje malo manje od pola
const HALF = (Platform.OS === 'web' ? { width: 'calc(50% - 4px)' } : { width: '48%' }) as object;
/** Najmanji razmak teksta (lijevo) i križića (desno) do obrisa lokvice; mjesto za križić. */
const PAD = 5;
const CROSS = 42;

// „Obrisano · Vrati” stoji na mjestu obrisane analize nasumično 8,5–10 s (računajući i gašenje na kraju); tek kad se
// lokvica ugasi, ostale i sadržaj ispod glatko dođu na svoje mjesto
const undoMs = () => 8500 + Math.random() * 1500;
const after = (ms: number) => performance.now() + ms;
const FADE_MS = 840;
const MOVE_MS = 380;
const MOVE_EASE = 'cubic-bezier(.3,.7,.25,1)';
const WEB = Platform.OS === 'web';
const eased = (ms: number, wait = 0, curve = 'ease') => (WEB ? ({ transitionProperty: 'opacity', transitionDuration: `${ms}ms`, transitionDelay: `${wait}ms`, transitionTimingFunction: curve } as object) : null);
// meki prijelazi: sadržaj koji odlazi prvo se ugasi, a tek onda se upali novi (slova se ne preklapaju); cijela lokvica
// se na kraju gasi sporo
const SOFT = eased(380);
const LEAVE = eased(170);
const ENTER = eased(260, 150);
const DIM = eased(FADE_MS, 0, 'cubic-bezier(.4,0,.6,1)');

/**
 * Naziv u lokvici, uvijek cijeli: u jednom retku dok slova ne bi pala ispod 13, inače u dva retka (lom na razmaku). Samo
 * naziv koji ni tako ne stane s najmanjim slovima završi trotočkom.
 */
function fitName(name: string, room: number, fonts: number): { size: number; lines: string[] } {
  const fit = (s: string, max: number) => lineFitSize(s, max, room, fonts, { family: String(head.fontFamily), min: 1 });
  const one = fit(name, 18);
  let best = { size: one, lines: [name] };
  if (one < 13) {
    const words = name.split(' ');
    for (let i = 1; i < words.length; i++) {
      const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const size = Math.min(fit(lines[0], 15), fit(lines[1], 15));
      if (size > best.size + 0.5) best = { size, lines };
    }
  }
  return { ...best, size: Math.max(8.5, best.size) };
}

/** Loza u pozadini ne prolazi iza ovoga (vidi `solids` u LiveBackground.tsx); `own` su vlastite oznake dijela. */
const holds = (own?: object) => ({ dataSet: { ...(own as { dataSet?: object } | undefined)?.dataSet, smeta: '1' } }) as object;

/** Obrisana analiza koja još stoji na svom mjestu u popisu (može se vratiti): nakon `wait` ms (križić) stoji još `ms`. */
type Gone = { d: Draft; key: string; name: string; sub: string; colour: string; at: number; wait: number; ready: number; ms: number; leaving: boolean };

// (i najdeblji Manrope uz brojeve jedva se vidi kao deblji, pa mu je i obris malo podebljan; vlasnik, 27. 12.)
const BOLD = (WEB ? { WebkitTextStroke: '.02em currentColor' } : null) as object as TextStyle;

// Sat uz „Vrati” teče kao na utrkama: sekunde i desetinke, bez prestanka do nule (vlasnik, 27. 12.: brojevi „ne smiju nestati,
// neka ne blinkaju”). Svaka je znamenka vrpca koja klizi odozgo: nova ulazi dok stara izlazi, pa se broj vidi u svakom
// trenutku. Mjesta su uvijek jednako široka („Vrati” se ne pomiče), a vrpce pokreće sam preglednik, pa ne zapinju.
const REEL = 14; // razmak znamenki u vrpci (visoke su ~10, pa među njima gotovo nema praznine)
const SEEN = 16; // visina prozora (rubovi su mu meki): dok znamenka stoji, susjedne se ne vide
const CARRY = 0.15; // s prije i poslije prijelaza u kojima klizne znamenka sekundi
const TICK = 'cubic-bezier(.7,0,.3,1)'; // desetinka kratko stane da se pročita, pa klizne na sljedeću
const DIGITS = Array.from('0123456789');
type ClockProps = { /** kad počinje (performance.now) */ start: number; ms: number };

function Clock({ start, ms }: ClockProps) {
  const k = useK();
  const fonts = useFontsTick();
  const secs = useRef<ViewInstance>(null);
  const tenths = useRef<ViewInstance>(null);
  const left = ms / 1000;
  const whole = Math.floor(left);
  useLayoutEffect(() => {
    const [a, b] = [secs.current, tenths.current] as unknown as HTMLElement[];
    const delay = start - performance.now();
    const at = (el: HTMLElement, rows: number, row: number) => ({ transform: `translateY(${(-row * el.offsetHeight) / rows}px)` });
    // sekunde stoje, a oko svakog prijelaza skliznu na sljedeću
    const sec = (d: number) => at(a, whole + 1, d);
    const when = (s: number) => Math.min(1, Math.max(0, 1 - s / left));
    const steps: Keyframe[] = [sec(whole)];
    for (let d = whole; d > 0; d--) steps.push({ ...sec(d), offset: when(d + CARRY), easing: 'ease-in-out' }, { ...sec(d - 1), offset: when(d - CARRY) });
    steps.push(sec(0));
    // desetinke obiđu vrpcu (9 0 1 … 9) jednom u sekundi; znamenka stoji usred svoje desetinke
    const round = Array.from({ length: 11 }, (_, i) => ({ ...at(b, 11, 10 - i), easing: TICK }));
    const runs = [play(a, steps, { duration: ms, delay, fill: 'both' }), play(b, round, { duration: 1000, iterations: left, iterationStart: (1.95 - (left % 1)) % 1, delay, fill: 'both' })];
    return () => runs.forEach((x) => x.cancel());
  }, [start, ms, left, whole, k]);
  const cell = Math.ceil(Math.max(...DIGITS.map((d) => textWidth(d, 14, 500, fonts))));
  const edge = `linear-gradient(transparent, #000 ${2.5 * k}px, #000 calc(100% - ${2.5 * k}px), transparent)`;
  const reel = (digits: string[], ref: React.RefObject<ViewInstance | null>) => (
    <View style={[{ width: cell, height: SEEN * k, overflow: 'hidden' }, { maskImage: edge } as object]}>
      <View ref={ref} style={{ position: 'absolute', left: 0, right: 0, top: ((SEEN - REEL) / 2) * k }}>
        <T center size={14} w={500} color={C.text2} style={{ lineHeight: REEL }}>{digits.join('\n')}</T>
      </View>
    </View>
  );
  return (
    <>
      {reel(DIGITS.slice(0, whole + 1), secs)}
      <T size={14} w={500} color={C.text2}>,</T>
      {reel(['9', ...DIGITS], tenths)}
    </>
  );
}

/** Uz „manje pokreta” (i izvan preglednika) mijenjaju se samo cijele sekunde. */
function Seconds({ start, ms }: ClockProps) {
  const [n, setN] = useState(Math.ceil(ms / 1000));
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const next = () => {
      const left = start + ms - performance.now();
      const now = Math.max(1, Math.ceil(Math.min(left, ms) / 1000));
      setN(now);
      if (now > 1) id = setTimeout(next, Math.max(30, left - (now - 1) * 1000 + 10));
    };
    next();
    return () => clearTimeout(id);
  }, [start, ms]);
  return <T size={14} w={500} color={C.text2}>{String(n)}</T>;
}

function Countdown(props: ClockProps) {
  const [calm] = useState(still);
  return (
    <View aria-hidden style={{ flexDirection: 'row', alignItems: 'center' }}>
      {calm ? <Seconds {...props} /> : <Clock {...props} />}
      <T size={14} w={500} color={C.text2} style={{ marginLeft: 4 }}>s</T>
    </View>
  );
}

// Naslov „Nastavi analizu”: prvo slovo je Andersenovo gravirano slovo koje se iscrta pri svakom dolasku na karticu
// (`replay`) i kad završi uvod (`hold` se pusti) – uvijek iz praznog: dok kartica nije na ekranu (`blankOn`) i dok
// traje uvod, slovo je prazno, pa se nikad ne vidi gotovo slovo koje onda bljesne i krene ispočetka. Ostatak su
// slova naslova – kao naslovi kategorija u analizi (Vidno, Mirisno…).
const INITIAL = 40;
function DraftsHeading({ text, replay, hold, blankOn }: { text: string; replay: number; hold?: boolean; blankOn?: number }) {
  const [st] = useState(pickAndersen);
  const first = Array.from(text)[0] || '';
  const rest = text.slice(first.length);
  const ready = useAndersenFont(st, INITIAL, first);
  // slovo se pusti tek ~0,35 s nakon kraja uvoda (uvod tada više ne prekriva zaslon), pa se iscrta polako
  const [late, setLate] = useState(!hold);
  useEffect(() => {
    if (hold) return;
    const id = setTimeout(() => setLate(true), 350);
    return () => clearTimeout(id);
  }, [hold]);
  if (Platform.OS !== 'web') return <H size={26} center>{text}</H>;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text} style={{ flexDirection: 'row', alignItems: 'flex-end', alignSelf: 'center' }}>
      <View aria-hidden style={{ marginBottom: 5, marginRight: 1 }}>
        {ready ? <AndersenInitial letter={first} st={st} size={INITIAL} replay={replay} hold={hold || !late} blankOn={blankOn} pace={2.2} still /> : <View style={{ width: INITIAL * 0.7, height: INITIAL * 0.8 }} />}
      </View>
      <H size={26} aria-hidden>
        {rest}
      </H>
    </View>
  );
}

export const StartedDrafts = memo(function StartedDrafts({ onOpen, replay = 0, hold, blankOn, onFirstRow, onShown }: { onOpen: (id: string) => void; replay?: number; /** slovo naslova prazno (npr. dok traje uvod) */ hold?: boolean; /** promjena isprazni slovo naslova (kartica je otišla s ekrana) */ blankOn?: number; /** dno prvog reda kućica (od vrha ovog dijela; 0 kad ih nema) */ onFirstRow?: (bottom: number) => void; /** ima li dio išta na zaslonu (i dok obrisana još stoji) */ onShown?: (on: boolean) => void }) {
  const { t } = useT();
  const draft = useApp((s) => s.draft);
  const drafts = useApp((s) => s.drafts);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const deleteDraft = useApp((s) => s.deleteDraft);
  const restoreDraft = useApp((s) => s.restoreDraft);
  const plain = usePlain();
  const kk = useK();
  // širina lokvice: pola stranice (rubovi 20 + 20, razmak 8)
  const cellW = (Math.min(useWindowDimensions().width, MAX_W) - 48) / 2;
  const fonts = useFontsTick();
  // Obrisane analize ostaju na svom mjestu kao „Obrisano · Vrati”; nakon 8,5–10 s lokvica se glatko ugasi
  // i tek je tada brisanje konačno (makne se i slika etikete).
  const [gone, setGone] = useState<Gone[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const waiting = useRef(new Map<string, Draft>());
  // cijeli blok (natpis + lokvice) i zadnje stanje obrisanih
  const wrap = useRef<HTMLElement | null>(null);
  const goneNow = useRef<Gone[]>([]);
  useEffect(() => {
    goneNow.current = gone;
  });
  const finish = (key: string) => {
    const d = waiting.current.get(key);
    waiting.current.delete(key);
    timers.current.delete(key);
    if (d) useApp.getState().dropDraftPhoto(d);
    const drop = () => setGone((g) => g.filter((x) => x.key !== key));
    // zadnja lokvica (već ugašena, i natpis s njom): ekran u istom trenutku preuzme njezino mjesto, a čaše glatko dođu na
    // novo (vidi `holdGlide`)
    const st = useApp.getState();
    if (![st.draft, ...st.drafts].some(draftStarted) && goneNow.current.every((x) => x.key === key)) onShown?.(false);
    drop();
  };
  useEffect(() => {
    const tm = timers.current;
    const wt = waiting.current;
    return () => {
      tm.forEach((id) => clearTimeout(id));
      wt.forEach((d) => useApp.getState().dropDraftPhoto(d));
    };
  }, []);
  // trenutna (zadnja otvarana) je prva, zatim ostale – zadnje ostavljene prve
  const live = useMemo(() => [draft, ...drafts].filter(draftStarted), [draft, drafts]);
  // popis kakav se vidi: žive analize, a obrisane (dok se mogu vratiti) na mjestu na kojem su bile
  const view = useMemo(() => {
    const out: ({ d: Draft; key: string; gone: Gone | null })[] = live.map((d) => ({ d, key: draftKey(d), gone: null }));
    [...gone].sort((x, y) => x.at - y.at).forEach((g) => {
      if (!out.some((x) => x.key === g.key)) out.splice(Math.min(g.at, out.length), 0, { d: g.d, key: g.key, gone: g });
    });
    return out;
  }, [live, gone]);

  const remove = (d: Draft, at: number, name: string, sub: string, colour: string, button: unknown) => {
    const out = deleteDraft(draftKey(d));
    if (!out) return;
    const wait = redraw(button);
    const key = draftKey(d);
    const ms = undoMs();
    waiting.current.set(key, out);
    setGone((g) => [...g.filter((x) => x.key !== key), { d: out, key, name, sub, colour, at, wait, ready: after(wait), ms, leaving: false }]);
    // kad odbrojavanje istječe: lokvica se ugasi (glatko), pa nestane
    timers.current.set(
      key,
      setTimeout(() => {
        setGone((g) => g.map((x) => (x.key === key ? { ...x, leaving: true } : x)));
        timers.current.set(key, setTimeout(() => finish(key), FADE_MS + 30));
      }, wait + ms - FADE_MS),
    );
  };
  const undo = (g: Gone) => {
    // (dok se „Vrati” ne pojavi, brzi drugi dodir na križić ne smije vratiti obrisano)
    if (after(0) < g.ready + 300) return;
    const id = timers.current.get(g.key);
    if (id) clearTimeout(id);
    timers.current.delete(g.key);
    waiting.current.delete(g.key);
    // na isto mjesto: koliko je živih analiza u popisu ispred nje
    const i = view.findIndex((x) => x.key === g.key);
    restoreDraft(g.d, view.slice(0, Math.max(0, i)).filter((x) => !x.gone).length);
    setGone((list) => list.filter((x) => x.key !== g.key));
  };

  // kad lokvica nestane (ili se popis promijeni), ostale glatko dođu na svoje novo mjesto; ako je pritom nestao
  // cijeli redak, blok se istim pokretom glatko stanji, pa se i sadržaj ispod njega glatko podigne (bez skoka)
  const cells = useRef(new Map<string, HTMLElement>());
  const spots = useRef(new Map<string, { x: number; y: number }>());
  const tall = useRef(0);
  useLayoutEffect(() => {
    if (!WEB) return;
    const next = new Map<string, { x: number; y: number }>();
    cells.current.forEach((el, key) => {
      if (!el.isConnected || !el.offsetWidth) return;
      // položaj unutar popisa (ne na zaslonu – skrolanje stranice nije pomak lokvice)
      const x = el.offsetLeft;
      const y = el.offsetTop;
      next.set(key, { x, y });
      const was = spots.current.get(key);
      if (was && (Math.abs(was.x - x) > 1 || Math.abs(was.y - y) > 1) && typeof el.animate === 'function') play(el, [{ transform: `translate(${was.x - x}px, ${was.y - y}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: MOVE_EASE });
    });
    spots.current = next;
    const box = wrap.current;
    const h = box && box.isConnected ? box.offsetHeight : 0;
    if (box && h && tall.current - h > 1 && typeof box.animate === 'function') play(box, [{ height: `${tall.current}px` }, { height: `${h}px` }], { duration: MOVE_MS, easing: MOVE_EASE });
    tall.current = h;
  });

  // spora voda u obrisima svih lokvica (samo na zaslonu i samo dok se popis gleda)
  const grid = useRef<ViewInstance>(null);
  useSlowWater(grid, view.map((x) => x.key).join(), paintPuddle);

  const some = view.length > 0;
  useEffect(() => {
    onShown?.(some);
  }, [some, onShown]);
  if (!some) return null;
  // „Nastavi analizu” postoji samo dok ima barem jedna analiza za nastaviti: kad se obriše i zadnja, natpis se
  // odmah ugasi (ostaje samo „Obrisano · Vrati”), a „Vrati” ga opet upali
  const noneLive = live.length === 0;
  const crossed = Math.max(0, ...gone.map((g) => g.wait));
  // sve su jednako visoke: naziv, redak ispod njega i malo zraka
  const cellH = Math.round(22 + 39 * kk);
  return (
    <View
      ref={(el) => {
        wrap.current = el as unknown as HTMLElement | null;
      }}
      style={{ gap: 8 }}
    >
      <View {...holds()} aria-hidden={noneLive} style={[{ opacity: noneLive ? 0 : 1, alignSelf: 'center' }, noneLive ? eased(380, crossed) : SOFT]}>
        <DraftsHeading text={t('continueReview')} replay={replay} hold={hold} blankOn={blankOn} />
      </View>
      <View ref={grid} onLayout={(e) => { const { y, height } = e.nativeEvent.layout; onFirstRow?.(height > 0 ? Math.round(y + Math.min(height, cellH)) : 0); }} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {view.map(({ d, key, gone: g }, i) => {
          const w = g ? null : draftWine(d, myWines, catalog);
          const name = g ? g.name : w?.name || t('newWine');
          // tekst počinje ondje gdje ga oblik te lokvice propušta (dva retka sežu 15 px od sredine) i ide do križića
          const shape = puddleOf(key);
          const left = Math.ceil(cellW * puddleInset(shape, (15 * kk + 0.5) / cellH)) + PAD;
          const nameW = cellW - left - CROSS - 1;
          // (križić seže 8,5 px od sredine; sredina mu je 13 px od mjesta do kojeg oblik seže u toj visini)
          const right = Math.ceil(cellW * puddleInset(shape, 8.5 / cellH, 'right')) + PAD - 1;
          // (sorta i vinarija; kad oboje ne stane ni sitnije, samo sorta – ništa se ne reže)
          const subSize = (s: string) => lineFitSize(s, 11.5, nameW, fonts, { min: 7.5 });
          const subs = [[w?.sort, w?.producer].filter(Boolean).join(' · '), w?.sort || '', (w?.sort || '').split(',')[0]].filter(Boolean);
          const sub = g ? g.sub : subs.find((x) => textWidth(x, Math.max(9, subSize(x)), 400, fonts) <= nameW) || '';
          const nm = fitName(name, nameW, fonts);
          // (ista boja kao vino u čaši te analize)
          const colour = g ? g.colour : lookFromAnswers(w?.type || d.type, d.values, d.level, d.glass).colour;
          return (
            <View
              key={key}
              ref={(el) => {
                const node = el as unknown as HTMLElement | null;
                if (node) cells.current.set(key, node);
                else cells.current.delete(key);
              }}
              {...holds(boxed(plain))}
              // gašenje je sporo; povratak („Vrati” usred gašenja) je brz
              style={[HALF, { opacity: g?.leaving ? 0 : 1 }, g?.leaving ? DIM : SOFT]}
            >
              <Floating>
                <View style={[StyleSheet.absoluteFill, { opacity: g ? 0.5 : 1 }, g ? eased(380, g.wait) : SOFT]}>
                  <Puddle k={shape} colour={colour} plain={plain} />
                </View>
                {/* analiza: naziv (nastavi) i križić (obriši); kad je obrisana, križić se povuče iznova i sve se glatko ugasi */}
                <View {...(g ? null : mark('zapoceto'))} pointerEvents={g ? 'none' : 'auto'} aria-hidden={!!g} style={[{ height: cellH, flexDirection: 'row', alignItems: 'center', opacity: g ? 0 : 1 }, g ? eased(170, g.wait) : ENTER]}>
                  <TapRow onPress={() => onOpen(key)} accessibilityRole="button" accessibilityLabel={t('continueDraft', { name })} style={({ pressed }) => ({ flex: 1, minWidth: 0, height: cellH, paddingLeft: left, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
                    <H center size={nm.size} numberOfLines={nm.lines.length}>{nm.lines.join('\n')}</H>
                    {/* (naziv u dva retka zauzme i mjesto retka ispod) */}
                    {sub && nm.lines.length === 1 ? <T center size={subSize(sub)} color={C.muted} numberOfLines={1} style={{ marginTop: 1 }}>{sub}</T> : null}
                  </TapRow>
                  <Pressable onPress={(e) => remove(d, i, name, sub, colour, e.currentTarget)} accessibilityRole="button" accessibilityLabel={t('deleteDraft', { name })} style={({ pressed }) => ({ width: CROSS, height: cellH, alignItems: 'flex-end', justifyContent: 'center', paddingRight: right, opacity: pressed ? 0.55 : 1 })}>
                    <PenCross />
                  </Pressable>
                </View>
                {/* na istom mjestu: „Obrisano”, ispod „Vrati” i sekunde do nestanka (radi i dok se lokvica gasi) */}
                <View pointerEvents={g ? 'auto' : 'none'} aria-hidden={!g} style={[StyleSheet.absoluteFill, { opacity: g ? 1 : 0 }, g ? eased(260, g.wait + 150) : LEAVE]}>
                  {g ? (
                    <Pressable onPress={() => undo(g)} accessibilityRole="button" accessibilityLabel={t('undoDraft', { name })} style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                      <T size={11.5} color={C.muted} numberOfLines={1}>{t('draftDeleted')}</T>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <T size={14} w={800} color={C.gold} style={BOLD}>{t('undo')}</T>
                        <Countdown start={g.ready} ms={g.ms} />
                      </View>
                    </Pressable>
                  ) : null}
                </View>
              </Floating>
            </View>
          );
        })}
      </View>
    </View>
  );
});
