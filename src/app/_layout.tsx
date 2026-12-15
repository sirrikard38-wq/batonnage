import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppIconLinks } from '../components/AppIcon';
import { Splash } from '../components/Splash';
import { useT } from '../i18n';
import { onTiltProblem, TiltProblem } from '../logic/tilt';
import { useApp } from '../store';
import { C, MAX_W } from '../theme';

// Na webu se fontovi učitavaju preko Google Fonts (radi i u pregledu kao link);
// na mobitelu iz paketa aplikacije.
const NATIVE_FONTS = Platform.OS === 'web' ? {} : { DMSerifDisplay_400Regular, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold };

const isWeb = Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined';
const SKIP_INTRO = 'bt-skip-intro';

/** Oznaka nove verzije ako postoji (null = nema nove ili nema mreže). */
async function newerVersion(): Promise<string | null> {
  if (!isWeb) return null;
  const mine = (window as unknown as { __BT_BUILD__?: string }).__BT_BUILD__;
  // adresa aplikacije = mjesto odakle je učitan njen kod (…/_expo/…)
  const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
  if (!mine || !script) return null;
  const versionUrl = script.src.slice(0, script.src.indexOf('/_expo/')) + '/version.json';
  try {
    const r = await fetch(versionUrl + '?t=' + Date.now(), { cache: 'no-store' });
    const j = (await r.json()) as { id?: string };
    if (!j.id || j.id === mine) return null;
    if (sessionStorage.getItem('bt-update-' + j.id)) return null; // samo jedan pokušaj po verziji
    return j.id;
  } catch {
    return null; // bez mreže – ništa
  }
}

/** Prijeđi na novu verziju; `quiet` = bez uvoda (aplikacija je već bila otvorena). */
function reloadTo(id: string, quiet: boolean) {
  sessionStorage.setItem('bt-update-' + id, '1');
  if (quiet) sessionStorage.setItem(SKIP_INTRO, '1');
  const cover = document.createElement('div');
  cover.style.cssText = 'position:fixed;inset:0;background:#0D070D;z-index:2147483647';
  document.body.appendChild(cover);
  const u = new URL(window.location.href);
  u.searchParams.set('v', id); // nova adresa zaobilazi spremljenu staru stranicu
  window.location.replace(u.toString());
}

// Pri pokretanju: uvod ili ne? Nakon tihog prijelaza na novu verziju (aplikacija je već bila otvorena) – bez uvoda.
const skipIntro = (() => {
  if (!isWeb) return false;
  try {
    const v = sessionStorage.getItem(SKIP_INTRO) === '1';
    sessionStorage.removeItem(SKIP_INTRO);
    return v;
  } catch {
    return false;
  }
})();

// Pri svježem otvaranju provjera nove verzije ide prije uvoda (uvod čeka odgovor, zaslon je taman);
// ako postoji nova verzija, prelazi se na nju odmah, pa se uvod prikaže samo jednom – u novoj verziji.
const launchCheck: Promise<boolean> = (async () => {
  if (skipIntro) return false;
  const id = await newerVersion();
  if (!id) return false;
  reloadTo(id, false);
  return true;
})();

/**
 * Dok je aplikacija otvorena: nova verzija se samo zapamti, a prijelaz na nju dogodi se kad korisnik
 * napusti aplikaciju (skrivena je) – tiho, bez uvoda. Kad se vrati, odmah je u novoj verziji, bez naslova.
 */
function useAutoUpdate() {
  useEffect(() => {
    if (!isWeb) return;
    let pending: string | null = null;
    const look = async () => {
      if (!pending) pending = await newerVersion();
      if (pending && document.visibilityState === 'hidden') reloadTo(pending, true);
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        if (pending) reloadTo(pending, true);
      } else void look();
    };
    document.addEventListener('visibilitychange', onVis);
    const iv = setInterval(() => void look(), 5 * 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      clearInterval(iv);
    };
  }, []);
}

function useWebFonts() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || document.getElementById('bt-fonts')) return;
    const l = document.createElement('link');
    l.id = 'bt-fonts';
    l.rel = 'stylesheet';
    // uz osnovna dva fonta i fontovi Andersenovih stilova u analizi (preuzmu se tek kad se stvarno koriste)
    l.href =
      'https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Manrope:wght@400;500;600;700&family=Abril+Fatface&family=Playfair+Display:wght@900&family=Old+Standard+TT:wght@700&family=Bodoni+Moda:opsz,wght@6..96,900&family=Pinyon+Script&family=Petit+Formal+Script&family=Great+Vibes&family=Italianno&family=Parisienne&display=swap';
    document.head.appendChild(l);
  }, []);
}

/** Kratka poruka (jednom po otvaranju) kad iPhone ne da nagib, s uputom kako to popraviti. */
function TiltNotice() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<TiltProblem>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => onTiltProblem(setP), []);
  if (!p || seen) return null;
  return (
    <View accessibilityRole="alert" style={{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 86, maxWidth: 520, alignSelf: 'center', padding: 14, gap: 10, borderRadius: 16, borderWidth: 1, borderColor: C.gold, backgroundColor: 'rgba(24,12,22,.96)' }}>
      <Text style={{ color: C.text, fontFamily: 'Manrope', fontSize: 14, lineHeight: 20 }}>{t(p === 'denied' ? 'tiltDenied' : 'tiltSilent')}</Text>
      <Pressable onPress={() => setSeen(true)} accessibilityRole="button" style={{ alignSelf: 'flex-end', minHeight: 40, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 999, backgroundColor: C.gold }}>
        <Text style={{ color: '#2a1606', fontFamily: 'Manrope', fontWeight: '700', fontSize: 14 }}>{t('tiltOk')}</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts(NATIVE_FONTS);
  useWebFonts();
  useAutoUpdate();
  // ikona aplikacije (kartica preglednika, početni zaslon) u boji odabranoj u Postavkama
  useAppIconLinks(useApp((st) => st.appIcon));
  // baza vina se učitava u pozadini (dok traje uvod)
  useEffect(() => {
    useApp.getState().loadCatalog();
  }, []);
  // uvod (staklena slova koja se napune vinom) pri svakom otvaranju aplikacije
  const [intro, setIntro] = useState(!skipIntro);
  return (
    <View style={{ flex: 1, backgroundColor: C.page, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, backgroundColor: C.bg }}>
        <StatusBar style="light" />
        {loaded ? <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} /> : null}
      </View>
      {intro ? <Splash gate={launchCheck} onDone={() => setIntro(false)} /> : <TiltNotice />}
    </View>
  );
}
