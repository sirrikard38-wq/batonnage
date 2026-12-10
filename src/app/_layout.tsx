import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Splash } from '../components/Splash';
import { C, MAX_W } from '../theme';

// Na webu se fontovi učitavaju preko Google Fonts (radi i u pregledu kao link);
// na mobitelu iz paketa aplikacije.
const NATIVE_FONTS = Platform.OS === 'web' ? {} : { DMSerifDisplay_400Regular, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold };

/** Web: kad je objavljena nova verzija, aplikacija se sama osvježi (i kad je dodana na početni zaslon). */
function useAutoUpdate() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') return;
    const mine = (window as unknown as { __BT_BUILD__?: string }).__BT_BUILD__;
    // adresa aplikacije = mjesto odakle je učitan njen kod (…/_expo/…)
    const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
    if (!mine || !script) return;
    const versionUrl = script.src.slice(0, script.src.indexOf('/_expo/')) + '/version.json';
    const check = async () => {
      try {
        const r = await fetch(versionUrl + '?t=' + Date.now(), { cache: 'no-store' });
        const j = (await r.json()) as { id?: string };
        if (!j.id || j.id === mine) return;
        const key = 'bt-update-' + j.id;
        if (sessionStorage.getItem(key)) return; // samo jedan pokušaj po verziji
        sessionStorage.setItem(key, '1');
        const u = new URL(window.location.href);
        u.searchParams.set('v', j.id); // nova adresa zaobilazi spremljenu staru stranicu
        window.location.replace(u.toString());
      } catch {
        /* bez mreže – ništa */
      }
    };
    check();
    const onVis = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVis);
    const iv = setInterval(check, 5 * 60 * 1000);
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
    l.href = 'https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Manrope:wght@400;500;600;700&display=swap';
    document.head.appendChild(l);
  }, []);
}

export default function RootLayout() {
  const [loaded] = useFonts(NATIVE_FONTS);
  useWebFonts();
  useAutoUpdate();
  // uvod (staklena slova koja se napune vinom) pri svakom otvaranju aplikacije
  const [intro, setIntro] = useState(true);
  return (
    <View style={{ flex: 1, backgroundColor: C.page, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, backgroundColor: C.bg }}>
        <StatusBar style="light" />
        {loaded ? <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} /> : null}
      </View>
      {intro ? <Splash onDone={() => setIntro(false)} /> : null}
    </View>
  );
}
