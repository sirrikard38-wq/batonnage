import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { BatonScroll } from '../../components/BatonScroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { LogoMark } from '../../components/parts';
import { MyReviews } from '../../components/MyReviews';
import { Btn, Chip, H, Label, Row, T } from '../../components/ui';
import { useT, reviewsLabel } from '../../i18n';
import { useApp } from '../../store';
import { C } from '../../theme';

export default function CellarTab() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const myReviews = useApp((s) => s.myReviews);
  const setLang = useApp((s) => s.setLang);
  const defaultPublic = useApp((s) => s.defaultPublic);
  const setDefaultPublic = useApp((s) => s.setDefaultPublic);
  const resetAll = useApp((s) => s.resetAll);
  const [confirm, setConfirm] = useState(false);
  const list = myReviews;

  return (
    <BatonScroll contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <Row gap={12}>
        <LogoMark size={34} />
        <H size={30}>bâtonnage</H>
      </Row>
      <Pressable onPress={() => router.push('/skola')} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: C.gold, backgroundColor: pressed ? C.panel2 : C.panel })}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.panel2, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z M12 6.5v13" fill="none" stroke={C.gold} strokeWidth={1.6} strokeLinejoin="round" /></Svg>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <H size={21}>{t('schoolTitle')}</H>
          <T size={12} color={C.muted}>{t('schoolSub')}</T>
        </View>
        <T size={18} color={C.gold}>→</T>
      </Pressable>
      <Row gap={10} style={{ justifyContent: 'space-between' }}>
        <H size={24}>{t('cellarTitle')}</H>
        <T size={13} color={C.muted}>{reviewsLabel(lang, list.length)}</T>
      </Row>
      {!list.length ? (
        <View style={{ gap: 12, padding: 16, borderRadius: 16, backgroundColor: C.panel }}>
          <T size={14} color={C.text2}>{t('cellarEmpty')}</T>
          <Btn label={t('startReview')} onPress={() => router.navigate('/')} />
        </View>
      ) : null}
      {/* moje analize: javno / privatno, sortiranje i filteri */}
      <MyReviews />

      <View style={{ gap: 12, marginTop: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: C.line }}>
        <Label color={C.muted}>{t('settings').toUpperCase()}</Label>
        <Row gap={8} wrap>
          <T size={13} style={{ width: 130 }}>{t('language')}</T>
          <Chip small label="Hrvatski" on={lang === 'hr'} onPress={() => setLang('hr')} />
          <Chip small label="English" on={lang === 'en'} onPress={() => setLang('en')} />
        </Row>
        <Row gap={8} wrap>
          <T size={13} style={{ width: 130 }}>{t('defaultPrivacy')}</T>
          <Chip small label={t('public')} on={defaultPublic} onPress={() => setDefaultPublic(true)} />
          <Chip small label={t('private')} on={!defaultPublic} onPress={() => setDefaultPublic(false)} />
        </Row>
        <T size={12} color={C.muted}>{t('offCredit')}</T>
        <Btn label={confirm ? t('resetConfirm') : t('resetAll')} kind="danger" onPress={() => { if (confirm) { resetAll(); setConfirm(false); } else setConfirm(true); }} />
      </View>
    </BatonScroll>
  );
}
