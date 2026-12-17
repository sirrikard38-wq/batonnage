import React, { useMemo, useState } from 'react';
import { Image, TextInput, View } from 'react-native';
import { WINE_TYPES } from '../data/form';
import { wineColour } from '../data/glasses';
import { useT, reviewsLabel } from '../i18n';
import type { Review, Wine } from '../logic/types';
import { avgRatings } from '../store';
import { body, C } from '../theme';
import { boxed, Chip, DemoTag, H, LiquidView, T, TapRow, RatingTag, usePlain, PLAIN_LINE } from './ui';

export function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
}

/** Pretraga: vino odgovara kad sadrži sve upisane riječi (bilo kojim redom). */
export function matchesQuery(w: { name: string; sort: string; producer: string; region: string }, nq: string): boolean {
  if (!nq) return true;
  const hay = norm(`${w.name} ${w.sort} ${w.producer} ${w.region}`);
  return nq.split(/\s+/).every((t) => hay.includes(t));
}

/** Pretraga vina po nazivu, sorti ili proizvođaču + popis rezultata (ne crta se iznova dok mu se ništa ne promijeni). */
export const WineList = React.memo(function WineList({ wines, reviews, q, onQ, onPick, autoFocus }: { wines: Wine[]; reviews: Review[]; q: string; onQ: (q: string) => void; onPick: (w: Wine) => void; autoFocus?: boolean }) {
  const { t, lang } = useT();
  const plain = usePlain();
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    reviews.forEach((r) => m.set(r.wineId, (m.get(r.wineId) || 0) + 1));
    return m;
  }, [reviews]);
  const ratings = avgRatings(reviews);
  const nq = norm(q.trim());
  const list = useMemo(() => wines.filter((w) => matchesQuery(w, nq)), [wines, nq]);
  // popis se crta u obrocima; nova pretraga kreće od prvih 30
  const [more, setMore] = useState({ q: '', n: 30 });
  const limit = more.q === nq ? more.n : 30;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderColor: C.chipLine, height: 46 }}>
        <T size={16} color={C.muted}>⌕</T>
        <TextInput
          value={q}
          onChangeText={onQ}
          placeholder={t('searchWine')}
          placeholderTextColor={C.dim}
          autoFocus={autoFocus}
          accessibilityLabel={t('searchWine')}
          style={[body(500), { flex: 1, color: C.text, fontSize: 16, padding: 0 }]}
        />
      </View>
      {list.slice(0, limit).map((w) => {
        const n = counts.get(w.id) || 0;
        const type = WINE_TYPES.find((x) => x.id === w.type);
        return (
          <TapRow
            key={w.id}
            onPress={() => onPick(w)}
            accessibilityRole="button"
            {...boxed(plain)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: plain ? PLAIN_LINE : C.line, backgroundColor: plain ? 'transparent' : pressed ? C.panel2 : C.panel })}
          >
            {w.thumb ? (
              <Image source={{ uri: w.thumb }} style={{ width: 34, height: 48, borderRadius: 6 }} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no" />
            ) : (
              <LiquidView fill={wineColour(w.type)} style={{ width: 12, alignSelf: 'stretch', borderRadius: 6 }} />
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <H size={19}>{w.name}</H>
                {w.demo ? <DemoTag /> : null}
                <RatingTag value={ratings.get(w.id)} />
              </View>
              <T size={12} color={C.muted}>{[w.producer, w.sort, w.region, type ? type[lang] : ''].filter(Boolean).join(' · ')}</T>
            </View>
            <T size={12} color={C.muted}>{reviewsLabel(lang, n)}</T>
          </TapRow>
        );
      })}
      {list.length > limit ? <Chip dashed label={t('showMore', { n: list.length - limit })} onPress={() => setMore({ q: nq, n: limit + 30 })} /> : null}
    </View>
  );
});
