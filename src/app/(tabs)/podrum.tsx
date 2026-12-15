import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { BatonScroll } from '../../components/BatonScroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Corkscrew, LogoMark, PourOut } from '../../components/parts';
import { HWheel } from '../../components/HWheel';
import { CURRENCIES, CurrencyCode } from '../../logic/money';
import { MyReviews } from '../../components/MyReviews';
import { LiveBackground } from '../../components/LiveBackground';
import { askTilt, tiltInfo, tiltNeedsPermission } from '../../logic/tilt';
import { Btn, Chip, H, Row, T } from '../../components/ui';
import { useT, reviewsLabel } from '../../i18n';
import { useApp } from '../../store';
import { C, MAX_W } from '../../theme';

// u kotačiću valuta euro je u sredini, ostale su lijevo i desno od njega
const WHEEL_ORDER = ['GBP', 'CHF', 'SEK', 'USD', 'EUR', 'AUD', 'CAD', 'JPY'];
const WHEEL_CURRENCIES = [...CURRENCIES].sort((a, b) => WHEEL_ORDER.indexOf(a.code) - WHEEL_ORDER.indexOf(b.code));

export default function CellarTab() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const myReviews = useApp((s) => s.myReviews);
  const setLang = useApp((s) => s.setLang);
  const defaultPublic = useApp((s) => s.defaultPublic);
  const setDefaultPublic = useApp((s) => s.setDefaultPublic);
  const resetAll = useApp((s) => s.resetAll);
  const [confirm, setConfirm] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const tiltPref = useApp((s) => s.tiltPref);
  const setTiltPref = useApp((s) => s.setTiltPref);
  const [tiltDenied, setTiltDenied] = useState(false);
  const tiltShown = tiltPref === true || (tiltPref === null && !tiltNeedsPermission());
  const currencyCode = useApp((s) => s.currency);
  const setCurrencyCode = useApp((s) => s.setCurrencyCode);
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const list = myReviews;

  return (
    <View style={{ flex: 1 }}>
    {/* živa pozadina: kameni podrum s bačvama koje se pomiču s nagibom mobitela */}
    <LiveBackground kind="podrum" />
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

      {/* postavke: samo vadičep; dodir rasklopi redove s odgovorima (pitanja su jasna iz odgovora) */}
      <Pressable onPress={() => setSettingsOpen(!settingsOpen)} accessibilityRole="button" accessibilityLabel={t('settings')} accessibilityState={{ expanded: settingsOpen }} style={({ pressed }) => ({ alignSelf: 'center', marginTop: 12, width: 64, height: 64, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
        <Corkscrew size={44} open={settingsOpen} />
      </Pressable>
      {/* postavke „iscure” iz vadičepa – samo redovi s odgovorima */}
      <PourOut open={settingsOpen} colour={C.gold}>
        <Row gap={8} wrap center>
          <Chip small label="Hrvatski" on={lang === 'hr'} onPress={() => setLang('hr')} />
          <Chip small label="English" on={lang === 'en'} onPress={() => setLang('en')} />
        </Row>
        <Row gap={8} wrap center>
          <Chip small label={t('public')} on={defaultPublic} onPress={() => setDefaultPublic(true)} />
          <Chip small label={t('private')} on={!defaultPublic} onPress={() => setDefaultPublic(false)} />
        </Row>
        {/* nagib mobitela za žive pozadine (iPhone pita za dopuštenje na ovaj dodir) */}
        <View style={{ alignItems: 'center', gap: 6 }}>
          <T size={12} color={C.muted}>{t('tiltBg')}</T>
          <Row gap={8} wrap center>
            <Chip
              small
              label={t('tiltOn')}
              on={tiltShown}
              onPress={() => {
                setTiltDenied(false);
                void askTilt().then((ok) => {
                  setTiltPref(ok);
                  setTiltDenied(!ok);
                });
              }}
            />
            <Chip small label={t('tiltOff')} on={!tiltShown} onPress={() => setTiltPref(false)} />
          </Row>
          {tiltDenied ? <T size={11} color={C.dim} center>{t('tiltDenied')}</T> : null}
          {/* živo stanje nagiba: vidi se stižu li podaci sa senzora */}
          {settingsOpen && tiltShown ? <TiltStatus /> : null}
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
  );
}

/** Živi prikaz nagiba u postavkama (osvježava se nekoliko puta u sekundi). */
function TiltStatus() {
  const { t } = useT();
  const [info, setInfo] = useState(tiltInfo);
  useEffect(() => {
    const id = setInterval(() => setInfo(tiltInfo()), 300);
    return () => clearInterval(id);
  }, []);
  const msg = info.live
    ? t('tiltLive', { r: info.roll, l: info.lat })
    : info.embedded
      ? t('tiltEmbedded')
      : info.needs && !info.granted
        ? t('tiltAsk')
        : t('tiltNone');
  return <T size={11} color={info.live ? C.gold : C.dim} center style={{ maxWidth: 300 }}>{msg}</T>;
}
