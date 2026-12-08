import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Btn, H, T } from '../../components/ui';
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
      <T size={13} color={C.muted}>{t('findHint')}</T>
      <WineList wines={allWines(myWines)} reviews={allReviews(myReviews)} q={q} onQ={setQ} onPick={(w) => router.push({ pathname: '/vino/[id]', params: { id: w.id } })} />
      <View style={{ gap: 8, alignItems: 'center', paddingTop: 6 }}>
        <T size={13} color={C.muted}>{t('notFound')}</T>
        <Btn label={t('addWine')} kind="ghost" onPress={() => router.push({ pathname: '/novo-vino', params: { name: q } })} />
      </View>
    </ScrollView>
  );
}
