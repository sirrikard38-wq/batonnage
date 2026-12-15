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
import { AppIconArt, ICON_TYPES } from '../../components/AppIcon';
import { WINE_TYPES } from '../../data/form';
import { Btn, Chip, H, Row, T } from '../../components/ui';
import { useT, reviewsLabel } from '../../i18n';
import { useApp } from '../../store';
import { C, MAX_W } from '../../theme';

export default function CellarTab() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const myReviews = useApp((s) => s.myReviews);
  const setLang = useApp((s) => s.setLang);
  const defaultPublic = useApp((s) => s.defaultPublic);
  const setDefaultPublic = useApp((s) => s.setDefaultPublic);
  const resetAll = useApp((s) => s.resetAll);
  const appIcon = useApp((s) => s.appIcon);
  const setAppIcon = useApp((s) => s.setAppIcon);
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
          items={CURRENCIES.map((c) => ({ value: c.code, big: c.sym, small: c.name }))}
          value={currencyCode}
          onPick={(v) => setCurrencyCode(v as CurrencyCode)}
          width={Math.min(320, width - 72)}
          color={C.text}
          accent={C.gold}
          label={t('currency')}
        />
        {/* ikona aplikacije: boja vina, s pregledom (u aplikaciji animirana, na početnom zaslonu mirna) */}
        <View style={{ gap: 10, paddingTop: 4 }}>
          <Row gap={8} wrap style={{ rowGap: 8 }}>
            {ICON_TYPES.map((tp) => {
              const on = appIcon === tp;
              return (
                <Pressable key={tp} onPress={() => setAppIcon(tp)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t('appIconTitle')}: ${WINE_TYPES.find((w) => w.id === tp)?.[lang]}`} style={{ alignItems: 'center', gap: 4, padding: 5, borderRadius: 14, borderWidth: 1.5, borderColor: on ? C.gold : 'transparent' }}>
                  <AppIconArt type={tp} size={44} />
                  <T size={11} color={on ? C.gold : C.muted} w={on ? 700 : 500}>{WINE_TYPES.find((w) => w.id === tp)?.[lang]}</T>
                </Pressable>
              );
            })}
          </Row>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <AppIconArt type={appIcon} size={96} animate />
              <T size={11} color={C.muted}>{t('appIconInApp')}</T>
            </View>
            <View style={{ flex: 1, minWidth: 180, gap: 6, alignItems: 'center' }}>
              {/* početni zaslon mobitela: sive zamjenske ikone i naša */}
              <View style={{ width: '100%', borderRadius: 18, padding: 12, backgroundColor: '#2C2A3A', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
                {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
                  <View key={k} style={{ width: '23%', alignItems: 'center', gap: 3 }}>
                    {k === 5 ? <AppIconArt type={appIcon} size={40} radius={22} /> : <View style={{ width: 40, height: 40, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.14)' }} />}
                    <T size={8} color="#EDE8F0">{k === 5 ? 'Bâtonnage' : ' '}</T>
                  </View>
                ))}
              </View>
              <T size={11} color={C.muted}>{t('appIconHome')}</T>
            </View>
          </View>
          <T size={11} color={C.dim}>{t('appIconNote')}</T>
        </View>
        <T size={12} color={C.muted}>{t('offCredit')}</T>
        <Btn label={confirm ? t('resetConfirm') : t('resetAll')} kind="danger" onPress={() => { if (confirm) { resetAll(); setConfirm(false); } else setConfirm(true); }} />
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
