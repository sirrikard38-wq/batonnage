// Započete analize na kartici Analiza: opći naslov „Nastavi analizu”, ispod nazivi vina – po dva u retku.
// Dodir na naziv nastavlja tu analizu; prolivena čaša uz naziv je briše. Na istom mjestu tada nekoliko sekundi
// stoji „Obrisano · Vrati”: „Vrati” je vraća točno tamo gdje je bila, inače se kućica glatko ugasi.
import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useT } from '../i18n';
import type { Draft } from '../logic/types';
import { draftKey, draftStarted, draftWine, useApp } from '../store';
import { C } from '../theme';
import { boxed, H, Label, T, TapRow, usePlain } from './ui';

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

// koliko dugo „Obrisano · Vrati” stoji na mjestu obrisane analize, i koliko traje gašenje
const UNDO_MS = 6000;
const FADE_MS = 420;
const SOFT = Platform.OS === 'web' ? ({ transitionProperty: 'opacity, border-color, width', transitionDuration: `${FADE_MS}ms`, transitionTimingFunction: 'ease' } as object) : null;

/** Obrisana analiza koja još stoji na svom mjestu u popisu (može se vratiti). */
type Gone = { d: Draft; key: string; name: string; sub: string; at: number; leaving: boolean };

export const StartedDrafts = memo(function StartedDrafts({ onOpen }: { onOpen: (id: string) => void }) {
  const { t } = useT();
  const draft = useApp((s) => s.draft);
  const drafts = useApp((s) => s.drafts);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const deleteDraft = useApp((s) => s.deleteDraft);
  const restoreDraft = useApp((s) => s.restoreDraft);
  const plain = usePlain();
  // Obrisane analize ostaju na svom mjestu kao „Obrisano · Vrati”; nakon nekoliko sekundi kućica se glatko ugasi
  // i tek je tada brisanje konačno (makne se i slika etikete).
  const [gone, setGone] = useState<Gone[]>([]);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const waiting = useRef(new Map<string, Draft>());
  const finish = (key: string) => {
    const d = waiting.current.get(key);
    waiting.current.delete(key);
    timers.current.delete(key);
    if (d) useApp.getState().dropDraftPhoto(d);
    setGone((g) => g.filter((x) => x.key !== key));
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

  // kad kućica nestane (ili se popis promijeni), ostale glatko dođu na svoje novo mjesto
  const cells = useRef(new Map<string, HTMLElement>());
  const spots = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const next = new Map<string, { x: number; y: number }>();
    cells.current.forEach((el, key) => {
      if (!el.isConnected || !el.offsetWidth) return;
      // položaj unutar popisa (ne na zaslonu – skrolanje stranice nije pomak kućice)
      const x = el.offsetLeft;
      const y = el.offsetTop;
      next.set(key, { x, y });
      const was = spots.current.get(key);
      if (was && (Math.abs(was.x - x) > 1 || Math.abs(was.y - y) > 1) && el.animate) el.animate([{ transform: `translate(${was.x - x}px, ${was.y - y}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.25,1)' });
    });
    spots.current = next;
  });

  if (!view.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Label>{t('continueReview').toUpperCase()}</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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
                { flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingLeft: 12, borderRadius: 16, borderWidth: 1, borderColor: g ? C.line2 : C.gold, backgroundColor: plain ? 'transparent' : C.panel, opacity: g?.leaving ? 0 : 1 },
                SOFT,
                view.length === 1 ? FULL : HALF,
              ]}
            >
              {/* analiza: naziv (nastavi) i prolivena čaša (obriši); kad je obrisana, glatko se ugasi */}
              <View pointerEvents={g ? 'none' : 'auto'} aria-hidden={!!g} style={[{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', opacity: g ? 0 : 1 }, SOFT]}>
                <TapRow onPress={() => onOpen(key)} accessibilityRole="button" accessibilityLabel={t('continueDraft', { name })} style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 52, paddingVertical: 7, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
                  <H size={18} numberOfLines={1}>{name}</H>
                  {sub ? <T size={11.5} color={C.muted} numberOfLines={1}>{sub}</T> : null}
                </TapRow>
                <Pressable onPress={() => remove(d, i, name, sub)} accessibilityRole="button" accessibilityLabel={t('deleteDraft', { name })} style={({ pressed }) => ({ width: 44, height: 52, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.55 : 1 })}>
                  <SpilledGlass ink={C.muted} />
                </Pressable>
              </View>
              {/* na istom mjestu: „Obrisano” i pored njega „Vrati” */}
              <View pointerEvents={g && !g.leaving ? 'auto' : 'none'} aria-hidden={!g} style={[StyleSheet.absoluteFill, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingLeft: 12, opacity: g ? 1 : 0 }, SOFT]}>
                <T size={13} color={C.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{t('draftDeleted')}</T>
                {g ? (
                  <Pressable onPress={() => undo(g)} accessibilityRole="button" accessibilityLabel={t('undoDraft', { name })} style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 14, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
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
