import React, { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { mark } from '../data/savjeti';
import { useT } from '../i18n';
import { weekPoints } from '../logic/quiz';
import { useApp } from '../store';
import { C, MAX_W, readable } from '../theme';
import { Rub } from './rub';
import { H, Hint, T, useFills, useGold } from './ui';
import { useK } from '../textScale';

/**
 * Bodovi iz dnevnog kviza ovaj tjedan (bod za svaki točan odgovor), mali znak u desnom kutu Podruma.
 * Dodir otvori kratko objašnjenje s brojem bodova; zatvori se ponovnim dodirom ili sam nakon nekoliko sekundi.
 * Oblačić je širok kao stranica (6 px preko ruba sa svake strane): ono ispod njega (vadičep i „Postavke”, prvi
 * redak postavki) pokrije cijelo, a ne viri mu odrezan početak.
 */
export function WeekPoints() {
  const kk = useK();
  const { t } = useT();
  const gold = useGold();
  const fills = useFills();
  const quiz = useApp((s) => s.quiz);
  const pts = weekPoints(quiz);
  const [open, setOpen] = useState(false);
  // stranica Podruma: stupac aplikacije (najviše MAX_W) bez rubova 20 + 20
  const pageW = Math.min(useWindowDimensions().width, MAX_W) - 40;
  useEffect(() => {
    if (!open) return;
    const id = setTimeout(() => setOpen(false), 6000);
    return () => clearTimeout(id);
  }, [open]);
  return (
    <View>
      <Pressable
        {...mark('bodovi')}
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={`${t('weekPoints')}: ${pts}`}
        hitSlop={8}
        style={({ pressed }) => ({ height: 30 * kk, minWidth: 30 * kk, paddingHorizontal: 9, borderRadius: 15 * kk, borderWidth: 1, borderColor: gold, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: pressed || open ? gold + '29' : fills.button('rgba(20,11,20,.55)') })}
      >
        {/* zvjezdica */}
        <Svg width={12 * kk} height={12 * kk} viewBox="0 0 24 24">
          <Path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill={gold} />
        </Svg>
        <T size={13} w={700} color={fills.full ? readable(gold, fills.chip) : C.gold}>{pts}</T>
        <Rub line={gold} on={!open} />
      </Pressable>
      {open ? (
        // (oblačić ima punu podlogu: slova u njemu ne dobivaju tamni obrub žive pozadine – bio bi mutna mrlja)
        // (dodir na oblačić ga zatvori – dok je otvoren, leži preko vadičepa „Postavke” i ne smije progutati dodir)
        <Pressable onPress={() => setOpen(false)} accessibilityRole="alert" {...({ dataSet: { solid: '1' } } as object)} style={{ position: 'absolute', top: 36, right: -6, width: pageW + 12, paddingVertical: 12, paddingHorizontal: 14, gap: 4, borderRadius: 16, borderWidth: 1, borderColor: gold, backgroundColor: fills.solid(), zIndex: 20, shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }}>
          <T size={13} color={C.text}>{t('weekPoints')}</T>
          <H size={30} color={C.gold}>{pts}</H>
          <Hint size={11.5} center={false}>{t('weekPointsHint')}</Hint>
        </Pressable>
      ) : null}
    </View>
  );
}
