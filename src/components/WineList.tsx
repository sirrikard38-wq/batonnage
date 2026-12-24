import React, { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { WINE_TYPES } from '../data/form';
import { wineColour } from '../data/glasses';
import { useT, reviewsLabel } from '../i18n';
import type { Review, Wine } from '../logic/types';
import { EMPTY_FIELDS, fieldQuery, matchesFields, WineFields } from '../logic/wineFilter';
import { avgRatings, useApp } from '../store';
import { C } from '../theme';
import { boxed, Chip, DemoTag, H, LiquidView, T, TapRow, RatingTag, useFills, usePlain, useLines } from './ui';
import { WineSearch } from './WineSearch';

/** Redci popisa vina – crtaju se zasebno (i s odgodom), da upis u polja tražilice ostane tečan. */
const WineRows = React.memo(function WineRows({ list, limit, byWine, ratings, onPick, onMore }: { list: Wine[]; limit: number; byWine: Map<string, Review[]>; ratings: Map<string, number>; onPick: (w: Wine) => void; onMore: () => void }) {
  const { t, lang } = useT();
  const plain = usePlain();
  const fills = useFills();
  const lines = useLines();
  return (
    <>
      {list.slice(0, limit).map((w) => {
        const n = (byWine.get(w.id) || []).length;
        const type = WINE_TYPES.find((x) => x.id === w.type);
        return (
          <TapRow
            key={w.id}
            onPress={() => onPick(w)}
            accessibilityRole="button"
            {...boxed(plain)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: lines.box, backgroundColor: pressed ? fills.box(C.panel2) : fills.box() })}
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
      {list.length > limit ? <Chip dashed label={t('showMore', { n: list.length - limit })} onPress={onMore} /> : null}
    </>
  );
});

/** Tražilica vina po poljima (naziv, sorta, vrsta, vinarija, berba, alkohol, ocjena, cijena) + popis rezultata (ne crta se iznova dok mu se ništa ne promijeni). */
export const WineList = React.memo(function WineList({ wines, reviews, fields, onFields, onPick }: { wines: Wine[]; reviews: Review[]; fields: WineFields; onFields: (f: WineFields) => void; onPick: (w: Wine) => void }) {
  // analize po vinu: broj analiza uz vino te berba, alkohol i cijena za tražilicu
  const byWine = useMemo(() => {
    const m = new Map<string, Review[]>();
    for (const r of reviews) {
      const l = m.get(r.wineId);
      if (l) l.push(r);
      else m.set(r.wineId, [r]);
    }
    return m;
  }, [reviews]);
  const ratings = avgRatings(reviews);
  // (cijena se upisuje u odabranoj valuti)
  const money = useApp((s) => s.currency);
  // popis prati upisano s malom odgodom: slovo se u polju vidi odmah, a tisuće vina se pretraže i nacrtaju iza toga
  const late = useDeferredValue(fields);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const query = useMemo(() => fieldQuery(late), [late, money]);
  const list = useMemo(() => wines.filter((w) => matchesFields(w, query, { ratings, byWine })), [wines, query, ratings, byWine]);
  // popis se crta u obrocima; nova pretraga kreće od prvih 30
  const [more, setMore] = useState({ f: late, n: 30 });
  const limit = more.f === late ? more.n : 30;
  const showMore = useCallback(() => setMore({ f: late, n: limit + 30 }), [late, limit]);
  const reset = useCallback(() => onFields(EMPTY_FIELDS), [onFields]);
  return (
    <View style={{ gap: 10 }}>
      <WineSearch fields={fields} onChange={onFields} onReset={reset} wines={wines} byWine={byWine} />
      <WineRows list={list} limit={limit} byWine={byWine} ratings={ratings} onPick={onPick} onMore={showMore} />
    </View>
  );
});
