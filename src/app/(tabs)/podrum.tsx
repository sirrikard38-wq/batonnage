import { router } from 'expo-router';
import { FocusPause } from '../../components/FocusPause';
import { openPage } from '../../logic/nav';
import React, { memo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { BatonScroll } from '../../components/BatonScroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { CorkLabel, Corkscrew, LogoMark, PourOut } from '../../components/parts';
import { HWheel } from '../../components/HWheel';
import { CURRENCIES, CurrencyCode } from '../../logic/money';
import { MyReviews } from '../../components/MyReviews';
import { LiveBackground } from '../../components/LiveBackground';
import { boxed, Btn, Chip, H, PlainCtx, Row, T, useLines } from '../../components/ui';
import { useT, reviewsLabel } from '../../i18n';
import { useApp } from '../../store';
import { useTabResets } from '../../logic/tabAway';
import { C, MAX_W } from '../../theme';

// u kotačiću valuta euro je u sredini, ostale su lijevo i desno od njega
const WHEEL_ORDER = ['GBP', 'CHF', 'SEK', 'USD', 'EUR', 'AUD', 'CAD', 'JPY'];
const WHEEL_CURRENCIES = [...CURRENCIES].sort((a, b) => WHEEL_ORDER.indexOf(a.code) - WHEEL_ORDER.indexOf(b.code));

function CellarTab() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const myReviews = useApp((s) => s.myReviews);
  const setLang = useApp((s) => s.setLang);
  const defaultPublic = useApp((s) => s.defaultPublic);
  const setDefaultPublic = useApp((s) => s.setDefaultPublic);
  const resetAll = useApp((s) => s.resetAll);
  const [confirm, setConfirm] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const currencyCode = useApp((s) => s.currency);
  const setCurrencyCode = useApp((s) => s.setCurrencyCode);
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const list = myReviews;

  // bez ispune okvira (čaša i boca u kutu): samo obrubi i tekst preko pozadine
  const plain = useApp((s) => s.traziPlain);
  const setPlain = useApp((s) => s.setTraziPlain);
  const outline = useApp((s) => s.outline);
  const setOutline = useApp((s) => s.setOutline);
  const lines = useLines();
  // nakon više od minute odsutnosti s kartice: sortiranje i filteri mojih analiza kreću ispočetka
  const podrumResets = useTabResets('podrum');
  return (
    <PlainCtx.Provider value={plain}>
    {/* dok je kartica u pozadini (ili prekrivena), tekuće animacije na njoj miruju */}
    <FocusPause tab="podrum">
    <View style={{ flex: 1 }}>
    {/* živa pozadina: kameni podrum s bačvama koje se pomiču s nagibom mobitela */}
    <LiveBackground kind="podrum" />
    <BatonScroll contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <Row gap={12}>
        <LogoMark size={34} />
        <H size={30} style={{ flex: 1 }}>bâtonnage</H>
      </Row>
      <Pressable onPress={() => openPage('/skola')} accessibilityRole="button" {...boxed(plain)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: C.gold, backgroundColor: plain ? 'transparent' : pressed ? C.panel2 : C.panel })}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: plain ? 'transparent' : C.panel2, alignItems: 'center', justifyContent: 'center' }}>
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
        <View {...boxed(plain)} style={{ gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: lines.box, backgroundColor: plain ? 'transparent' : C.panel }}>
          <T size={14} color={C.text2}>{t('cellarEmpty')}</T>
          <Btn label={t('startReview')} onPress={() => router.navigate('/')} />
        </View>
      ) : null}
      {/* moje analize: javno / privatno, sortiranje i filteri */}
      <MyReviews key={podrumResets} />

      {/* postavke: vadičep i riječ „Postavke” ispod njega – dodir na bilo koje rasklopi redove s odgovorima */}
      <Pressable onPress={() => setSettingsOpen(!settingsOpen)} accessibilityRole="button" accessibilityLabel={t('settings')} accessibilityState={{ expanded: settingsOpen }} style={({ pressed }) => ({ alignSelf: 'center', marginTop: 12, minWidth: 64, alignItems: 'center', opacity: pressed ? 0.75 : 1 })}>
        <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
          <Corkscrew size={44} open={settingsOpen} />
        </View>
        <CorkLabel open={settingsOpen} label={t('settings')} />
      </Pressable>
      {/* postavke „iscure” iz vadičepa – samo redovi s odgovorima */}
      {/* kapljica seže do vrha podignutog vadičepa (razmak u popisu + prazan dio ispod njega) */}
      <PourOut open={settingsOpen} colour={C.gold} lift={46}>
        <Row gap={8} wrap center>
          <Chip small label="Hrvatski" on={lang === 'hr'} onPress={() => setLang('hr')} />
          <Chip small label="English" on={lang === 'en'} onPress={() => setLang('en')} />
        </Row>
        {/* javno / privatno odnosi se na analize: naslov „Analiza” stoji iznad izbora */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('tabReview')}</H>
          <Row gap={8} wrap center>
            <Chip small label={t('public')} accessibilityLabel={`${t('tabReview')}: ${t('public')}`} on={defaultPublic} onPress={() => setDefaultPublic(true)} />
            <Chip small label={t('private')} accessibilityLabel={`${t('tabReview')}: ${t('private')}`} on={!defaultPublic} onPress={() => setDefaultPublic(false)} />
          </Row>
        </View>
        {/* tema: pozadina elemenata je prozirna (samo obrub i tekst preko žive pozadine – zadano) ili puna */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('theme')}</H>
          <Row gap={8} wrap center>
            <Chip small label={t('themeClear')} accessibilityLabel={`${t('theme')}: ${t('themeClear')}`} on={plain} onPress={() => setPlain(true)} />
            <Chip small label={t('themeFull')} accessibilityLabel={`${t('theme')}: ${t('themeFull')}`} on={!plain} onPress={() => setPlain(false)} />
          </Row>
        </View>
        {/* obrub: boja obruba elemenata (odgovori, polja, okviri) – bijela ili crna */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('outline')}</H>
          <Row gap={8} wrap center>
            <Chip small label={t('outlineWhite')} accessibilityLabel={`${t('outline')}: ${t('outlineWhite')}`} on={outline === 'white'} onPress={() => setOutline('white')} />
            <Chip small label={t('outlineBlack')} accessibilityLabel={`${t('outline')}: ${t('outlineBlack')}`} on={outline === 'black'} onPress={() => setOutline('black')} />
          </Row>
        </View>
        <HWheel
          items={WHEEL_CURRENCIES.map((c) => ({ value: c.code, big: c.sym, small: c.name }))}
          value={currencyCode}
          onPick={(v) => setCurrencyCode(v as CurrencyCode)}
          width={Math.min(320, width - 72)}
          color={C.text}
          accent={C.gold}
          label={t('currency')}
        />
        <T size={12} color={C.muted} center style={{ maxWidth: 320 }}>{t('offCredit')}</T>
        <Btn label={confirm ? t('resetConfirm') : t('resetAll')} kind="danger" style={{ alignSelf: 'center' }} onPress={() => { if (confirm) { resetAll(); setConfirm(false); } else setConfirm(true); }} />
      </PourOut>
    </BatonScroll>
    </View>
    </FocusPause>
    </PlainCtx.Provider>
  );
}

// navigacija pri svakoj promjeni kartice preda novi opis rute; ekran ga ne koristi (sve čita iz kuka),
// pa se zbog toga ne slaže iznova – listanje kartica ostaje glatko
export default memo(CellarTab, () => true);
