import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Btn, H, Row, T } from '../../components/ui';
import { WineList } from '../../components/WineList';
import { useT } from '../../i18n';
import { allReviews, allWines, useApp } from '../../store';
import { C } from '../../theme';

export default function FindTab() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const myWines = useApp((s) => s.myWines);
  const myReviews = useApp((s) => s.myReviews);
  const [q, setQ] = useState('');
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <H size={34}>{t('findTitle')}</H>
      <Row gap={14} style={{ padding: 14, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.panel }}>
        <Svg width={34} height={34} viewBox="0 0 24 24">
          <Path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8" stroke={C.gold} strokeWidth={1.6} strokeLinecap="round" fill="none" />
        </Svg>
        <T size={13} color={C.text2} style={{ flex: 1 }}>{t('scanSoon')}</T>
      </Row>
      <WineList wines={allWines(myWines)} reviews={allReviews(myReviews)} q={q} onQ={setQ} onPick={(w) => router.push({ pathname: '/vino/[id]', params: { id: w.id } })} />
      <View style={{ gap: 8, alignItems: 'center', paddingTop: 6 }}>
        <T size={13} color={C.muted}>{t('notFound')}</T>
        <Btn label={t('addWine')} kind="ghost" onPress={() => router.push({ pathname: '/novo-vino', params: { name: q } })} />
      </View>
    </ScrollView>
  );
}
