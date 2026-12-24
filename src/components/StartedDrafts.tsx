// Započete analize na kartici Analiza: opći naslov „Nastavi analizu”, ispod nazivi vina – po dva u retku (na uskom
// zaslonu naziv po potrebi manjim slovima, do 12 px, tek onda „…”).
// Dodir na naziv nastavlja tu analizu; prolivena čaša uz naziv je briše. Na istom mjestu tada oko 5 s stoji
// „Obrisano · Vrati”: „Vrati” je vraća točno tamo gdje je bila; inače se kućica polako ugasi, a ostalo se
// glatko posloži (bez skoka).
import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useT } from '../i18n';
import type { Draft } from '../logic/types';
import { draftKey, draftStarted, draftWine, useApp } from '../store';
import { C, head, MAX_W } from '../theme';
import { AndersenInitial, pickAndersen, useAndersenFont } from './Andersen';
import { boxed, H, lineFitSize, T, TapRow, useFills, useFontsTick, useGold, useLines, usePlain } from './ui';

// isti crtež čaše kao uz nazive stavki u analizi
const BOWL = 'M7 3.5 H17 C17 9.6 15 12.4 12 12.4 C9 12.4 7 9.6 7 3.5Z';
const STEM = 'M12 12.4 V19.4 M8.6 20.4 H15.4';
// proliveno vino (ista boja kao u prijedlogu ikone)
const SPILL = '#C4506E';

/** Znak brisanja započete analize: prevrnuta čaša iz koje se prolilo vino (odabrani prijedlog 1). */
export function SpilledGlass({ size = 26, ink }: { size?: number; ink: string }) {
  const p = { fill: 'none', stroke: ink, strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* čaša leži na boku */}
      <G transform="translate(14.2 11.2) rotate(-76) translate(-12 -12)">
        <Path d={BOWL} {...p} />
        <Path d={STEM} {...p} />
      </G>
      {/* lokvica i dvije kapi */}
      <Path d="M1.6 21.6 C3.4 19.9 8.2 20 9.8 21.6Z" fill={SPILL} />
      <Circle cx={4.6} cy={17.6} r={0.95} fill={SPILL} />
      <Circle cx={2.9} cy={19.3} r={0.7} fill={SPILL} />
    </Svg>
  );
}

// dva u retku (razmak 8): na webu točna polovica, drugdje malo manje od pola
const HALF = (Platform.OS === 'web' ? { width: 'calc(50% - 4px)' } : { width: '48%' }) as object;
const FULL = { width: '100%' } as const;

// „Obrisano · Vrati” stoji na mjestu obrisane analize 3 s, pa se polako ugasi (kao svjetlo koje se gasi);
// tek kad se ugasi, ostale kućice i sadržaj ispod glatko dođu na svoje mjesto
// (vlasnik, 23. 12.: cijelo vrijeme do nestanka 40 % kraće – prije 5 s + 1,4 s)
const UNDO_MS = 3000;
const FADE_MS = 840;
const MOVE_MS = 380;
const MOVE_EASE = 'cubic-bezier(.3,.7,.25,1)';
const WEB = Platform.OS === 'web';
// meki prijelazi (izmjena sadržaja kućice, boja ruba, širina) i sporo gašenje cijele kućice
const SOFT = WEB ? ({ transitionProperty: 'opacity, border-color, width', transitionDuration: '380ms', transitionTimingFunction: 'ease' } as object) : null;
const DIM = WEB ? ({ transitionProperty: 'opacity, border-color, width', transitionDuration: `${FADE_MS}ms`, transitionTimingFunction: 'cubic-bezier(.4,0,.6,1)' } as object) : null;

/** Obrisana analiza koja još stoji na svom mjestu u popisu (može se vratiti). */
type Gone = { d: Draft; key: string; name: string; sub: string; at: number; leaving: boolean };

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

export const StartedDrafts = memo(function StartedDrafts({ onOpen, replay = 0, hold, blankOn, onFirstRow }: { onOpen: (id: string) => void; replay?: number; /** slovo naslova prazno (npr. dok traje uvod) */ hold?: boolean; /** promjena isprazni slovo naslova (kartica je otišla s ekrana) */ blankOn?: number; /** dno prvog reda kućica (od vrha ovog dijela; 0 kad ih nema) */ onFirstRow?: (bottom: number) => void }) {
  const { t } = useT();
  const draft = useApp((s) => s.draft);
  const drafts = useApp((s) => s.drafts);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const deleteDraft = useApp((s) => s.deleteDraft);
  const restoreDraft = useApp((s) => s.restoreDraft);
  const plain = usePlain();
  const fills = useFills();
  const lines = useLines();
  const gold = useGold();
  // mjesto za naziv u kućici: pola stranice (rubovi 20 + 20, razmak 8) bez lijevog ruba 12, ikone 44 i obruba
  const pageW = Math.min(useWindowDimensions().width, MAX_W) - 40;
  const fonts = useFontsTick();
  // Obrisane analize ostaju na svom mjestu kao „Obrisano · Vrati”; nakon nekoliko sekundi kućica se glatko ugasi
  // i tek je tada brisanje konačno (makne se i slika etikete).
  const [gone, setGone] = useState<Gone[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const waiting = useRef(new Map<string, Draft>());
  // cijeli blok (natpis + kućice) i zadnje stanje obrisanih – za trenutak kad se zadnja kućica ugasi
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
    // zadnja kućica: cijeli se blok prvo glatko sklopi (i sadržaj ispod se glatko podigne), pa tek onda nestane
    const st = useApp.getState();
    const lastOne = ![st.draft, ...st.drafts].some(draftStarted) && goneNow.current.every((x) => x.key === key);
    const el = wrap.current;
    if (!WEB || !lastOne || !el || !el.animate || !el.offsetHeight) return drop();
    const gap = parseFloat(getComputedStyle(el.parentElement as Element).rowGap) || 0;
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      drop();
    };
    const a = el.animate([{ height: `${el.offsetHeight}px`, marginBottom: '0px', overflow: 'hidden' }, { height: '0px', marginBottom: `${-gap}px`, overflow: 'hidden' }], { duration: MOVE_MS, easing: MOVE_EASE, fill: 'forwards' });
    a.onfinish = end;
    setTimeout(end, MOVE_MS + 120);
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

  const remove = (d: Draft, at: number, name: string, sub: string) => {
    const out = deleteDraft(draftKey(d));
    if (!out) return;
    const key = draftKey(d);
    waiting.current.set(key, out);
    setGone((g) => [...g.filter((x) => x.key !== key), { d: out, key, name, sub, at, leaving: false }]);
    // nakon nekoliko sekundi: kućica se ugasi (glatko), pa nestane
    timers.current.set(
      key,
      setTimeout(() => {
        setGone((g) => g.map((x) => (x.key === key ? { ...x, leaving: true } : x)));
        timers.current.set(key, setTimeout(() => finish(key), FADE_MS + 30));
      }, UNDO_MS),
    );
  };
  const undo = (g: Gone) => {
    const id = timers.current.get(g.key);
    if (id) clearTimeout(id);
    timers.current.delete(g.key);
    waiting.current.delete(g.key);
    // na isto mjesto: koliko je živih analiza u popisu ispred nje
    const i = view.findIndex((x) => x.key === g.key);
    restoreDraft(g.d, view.slice(0, Math.max(0, i)).filter((x) => !x.gone).length);
    setGone((list) => list.filter((x) => x.key !== g.key));
  };

  // kad kućica nestane (ili se popis promijeni), ostale glatko dođu na svoje novo mjesto; ako je pritom nestao
  // cijeli redak, blok se istim pokretom glatko stanji, pa se i sadržaj ispod njega glatko podigne (bez skoka)
  const cells = useRef(new Map<string, HTMLElement>());
  const spots = useRef(new Map<string, { x: number; y: number }>());
  const tall = useRef(0);
  useLayoutEffect(() => {
    if (!WEB) return;
    const next = new Map<string, { x: number; y: number }>();
    cells.current.forEach((el, key) => {
      if (!el.isConnected || !el.offsetWidth) return;
      // položaj unutar popisa (ne na zaslonu – skrolanje stranice nije pomak kućice)
      const x = el.offsetLeft;
      const y = el.offsetTop;
      next.set(key, { x, y });
      const was = spots.current.get(key);
      if (was && (Math.abs(was.x - x) > 1 || Math.abs(was.y - y) > 1) && el.animate) el.animate([{ transform: `translate(${was.x - x}px, ${was.y - y}px)` }, { transform: 'none' }], { duration: MOVE_MS, easing: MOVE_EASE });
    });
    spots.current = next;
    const box = wrap.current;
    const h = box && box.isConnected ? box.offsetHeight : 0;
    if (box && h && tall.current - h > 1 && box.animate) box.animate([{ height: `${tall.current}px` }, { height: `${h}px` }], { duration: MOVE_MS, easing: MOVE_EASE });
    tall.current = h;
  });

  if (!view.length) return null;
  // „Nastavi analizu” postoji samo dok ima barem jedna analiza za nastaviti: kad se obriše i zadnja, natpis se
  // odmah ugasi (ostaje samo „Obrisano · Vrati”), a „Vrati” ga opet upali
  const noneLive = live.length === 0;
  return (
    <View
      ref={(el) => {
        wrap.current = el as unknown as HTMLElement | null;
      }}
      style={{ gap: 8 }}
    >
      <View aria-hidden={noneLive} style={[{ opacity: noneLive ? 0 : 1 }, SOFT]}>
        <DraftsHeading text={t('continueReview')} replay={replay} hold={hold} blankOn={blankOn} />
      </View>
      <View onLayout={(e) => { const { y, height } = e.nativeEvent.layout; onFirstRow?.(height > 0 ? Math.round(y + Math.min(height, 54)) : 0); }} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {view.map(({ d, key, gone: g }, i) => {
          const w = g ? null : draftWine(d, myWines, catalog);
          const name = g ? g.name : w?.name || t('newWine');
          const sub = g ? g.sub : [w?.sort, w?.producer].filter(Boolean).join(' · ');
          return (
            <View
              key={key}
              ref={(el) => {
                const node = el as unknown as HTMLElement | null;
                if (node) cells.current.set(key, node);
                else cells.current.delete(key);
              }}
              {...boxed(plain)}
              style={[
                { flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingLeft: 12, borderRadius: 16, borderWidth: 1, borderColor: g ? lines.box : gold, backgroundColor: fills.box(), opacity: g?.leaving ? 0 : 1 },
                // gašenje je sporo; povratak („Vrati” usred gašenja) i ostali prijelazi su brzi
                g?.leaving ? DIM : SOFT,
                view.length === 1 ? FULL : HALF,
              ]}
            >
              {/* analiza: naziv (nastavi) i prolivena čaša (obriši); kad je obrisana, glatko se ugasi */}
              <View pointerEvents={g ? 'none' : 'auto'} aria-hidden={!!g} style={[{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', opacity: g ? 0 : 1 }, SOFT]}>
                <TapRow onPress={() => onOpen(key)} accessibilityRole="button" accessibilityLabel={t('continueDraft', { name })} style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 52, paddingVertical: 7, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
                  <H size={lineFitSize(name, 18, (view.length === 1 ? pageW : (pageW - 8) / 2) - 58, fonts, { family: String(head.fontFamily), min: 12 })} numberOfLines={1}>{name}</H>
                  {sub ? <T size={11.5} color={C.muted} numberOfLines={1} style={{ marginTop: 2 }}>{sub}</T> : null}
                </TapRow>
                <Pressable onPress={() => remove(d, i, name, sub)} accessibilityRole="button" accessibilityLabel={t('deleteDraft', { name })} style={({ pressed }) => ({ width: 44, height: 52, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.55 : 1 })}>
                  <SpilledGlass ink={C.muted} />
                </Pressable>
              </View>
              {/* na istom mjestu: „Obrisano” i pored njega „Vrati” (radi i dok se kućica gasi) */}
              <View pointerEvents={g ? 'auto' : 'none'} aria-hidden={!g} style={[StyleSheet.absoluteFill, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingLeft: 12, opacity: g ? 1 : 0 }, SOFT]}>
                <T size={13} color={C.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{t('draftDeleted')}</T>
                {g ? (
                  <Pressable onPress={() => undo(g)} accessibilityRole="button" accessibilityLabel={t('undoDraft', { name })} style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 12, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                    <T size={14} w={700} color={C.gold}>{t('undo')}</T>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
});
