// Započete analize na kartici Analiza: opći naslov „Nastavi analizu”, ispod nazivi vina – po dva u retku.
// Dodir na naziv nastavlja tu analizu; ikona uz naziv je briše (nekoliko sekundi nakon toga može se vratiti).
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useT } from '../i18n';
import type { Draft } from '../logic/types';
import { draftKey, draftStarted, draftWine, useApp } from '../store';
import { C } from '../theme';
import { boxed, H, Label, T, TapRow, usePlain } from './ui';

// noga i stopa čaše kao uz nazive stavki u analizi
const STEM = 'M12 12.4 V19.4 M8.6 20.4 H15.4';

/** Znak brisanja započete analize: razbijena čaša – pukotina od ruba i odlomljen komadić (odabrani prijedlog 3). */
export function BrokenGlass({ size = 26, ink }: { size?: number; ink: string }) {
  const p = { fill: 'none', stroke: ink, strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* čaša kojoj nedostaje desni dio ruba */}
      <Path d="M13.2 3.5 H7 C7 9.6 9 12.4 12 12.4 C14.4 12.4 16.1 10.6 16.7 7.4" {...p} />
      {/* pukotina */}
      <Path d="M13.2 3.5 L11.4 6.6 L13.6 8.2 L12.2 10.6" {...p} />
      <Path d={STEM} {...p} />
      {/* odlomljeni komadić */}
      <Path d="M16.6 2.4 L20.2 3.4 L18.4 6.4 Z" {...p} />
    </Svg>
  );
}

// dva u retku (razmak 8): na webu točna polovica, drugdje malo manje od pola
const HALF = (Platform.OS === 'web' ? { width: 'calc(50% - 4px)' } : { width: '48%' }) as object;
const FULL = { width: '100%' } as const;

export const StartedDrafts = memo(function StartedDrafts({ onOpen }: { onOpen: (id: string) => void }) {
  const { t } = useT();
  const draft = useApp((s) => s.draft);
  const drafts = useApp((s) => s.drafts);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const deleteDraft = useApp((s) => s.deleteDraft);
  const restoreDraft = useApp((s) => s.restoreDraft);
  const dropDraftPhoto = useApp((s) => s.dropDraftPhoto);
  const plain = usePlain();
  // zadnja obrisana: nekoliko sekundi se može vratiti, tek onda je brisanje konačno (i slika etikete se makne)
  const [gone, setGone] = useState<{ d: Draft; name: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDrop = useRef<Draft | null>(null);
  const settle = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (pendingDrop.current) dropDraftPhoto(pendingDrop.current);
    pendingDrop.current = null;
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (pendingDrop.current) useApp.getState().dropDraftPhoto(pendingDrop.current);
    },
    [],
  );
  // trenutna (zadnja otvarana) je prva, zatim ostale – zadnje ostavljene prve
  const list = useMemo(() => [draft, ...drafts].filter(draftStarted), [draft, drafts]);
  const nameOf = (d: Draft) => draftWine(d, myWines, catalog)?.name || t('newWine');
  const remove = (d: Draft) => {
    settle();
    const name = nameOf(d);
    const out = deleteDraft(draftKey(d));
    if (!out) return;
    pendingDrop.current = out;
    setGone({ d: out, name });
    timer.current = setTimeout(() => {
      settle();
      setGone(null);
    }, 6000);
  };
  const undo = () => {
    if (!gone) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pendingDrop.current = null;
    restoreDraft(gone.d);
    setGone(null);
  };
  if (!list.length && !gone) return null;
  return (
    <View style={{ gap: 8 }}>
      <Label>{t('continueReview').toUpperCase()}</Label>
      {list.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {list.map((d) => {
            const w = draftWine(d, myWines, catalog);
            const name = w?.name || t('newWine');
            const sub = [w?.sort, w?.producer].filter(Boolean).join(' · ');
            return (
              <View key={draftKey(d)} {...boxed(plain)} style={[{ flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingLeft: 12, borderRadius: 16, borderWidth: 1, borderColor: C.gold, backgroundColor: plain ? 'transparent' : C.panel }, list.length === 1 ? FULL : HALF]}>
                <TapRow onPress={() => onOpen(draftKey(d))} accessibilityRole="button" accessibilityLabel={t('continueDraft', { name })} style={({ pressed }) => ({ flex: 1, minWidth: 0, minHeight: 52, paddingVertical: 7, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
                  <H size={18} numberOfLines={1}>{name}</H>
                  {sub ? <T size={11.5} color={C.muted} numberOfLines={1}>{sub}</T> : null}
                </TapRow>
                <Pressable onPress={() => remove(d)} accessibilityRole="button" accessibilityLabel={t('deleteDraft', { name })} style={({ pressed }) => ({ width: 44, height: 52, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.55 : 1 })}>
                  <BrokenGlass ink={C.muted} />
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}
      {gone ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 36 }}>
          <T size={13} color={C.muted} numberOfLines={1} style={{ flex: 1 }}>{t('draftDeleted', { name: gone.name })}</T>
          <Pressable onPress={undo} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 6, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
            <T size={13} w={700} color={C.gold}>{t('undo')}</T>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
});
