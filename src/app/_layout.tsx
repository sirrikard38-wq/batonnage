import { installEdgeBack } from '../components/edgeBack';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Text } from '../components/Txt';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppIconLinks } from '../components/AppIcon';
import { CrashGuard } from '../components/CrashGuard';
import { Savjeti } from '../components/Savjeti';
import { ScanPopup } from '../components/ScanPopup';
import { Splash } from '../components/Splash';
import { useThemeFade } from '../components/themeFade';
import { Vodic } from '../components/Vodic';
import { useT } from '../i18n';
import { markIntroDone } from '../logic/intro';
import { appBack, openPage } from '../logic/nav';
import { IZGLEDI, staviIzgled, zagrij } from '../components/podloge';
import { defaultGlass } from '../data/glasses';
import type { WineType } from '../data/form';
import { installNavGuard, rewindToFloor } from '../logic/navGuard';
import { askTilt, explainTilt, onTiltProblem, stopTilt, tiltDecision, tiltGranted, TiltProblem } from '../logic/tilt';
import { useApp } from '../store';
import { scanBusy } from '../store/scan';
import { accentColour, C, MAX_W } from '../theme';

// Na webu se fontovi učitavaju preko Google Fonts (radi i u pregledu kao link);
// na mobitelu iz paketa aplikacije.
const NATIVE_FONTS = Platform.OS === 'web' ? {} : { DMSerifDisplay_400Regular, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold };

const isWeb = Platform.OS === 'web' && typeof window !== 'undefined' && typeof document !== 'undefined';
const SKIP_INTRO = 'bt-skip-intro';

// povijest preglednika pod nadzorom (mobitel): natrag nikad ne baca izvan aplikacije ni na stare unose
if (isWeb) {
  installNavGuard(appBack);
  // (nakon nadzora povijesti: gesta s ruba na iPhoneu je naša, ne preglednikova)
  installEdgeBack();
}

/** Oznaka nove verzije ako postoji (null = nema nove ili nema mreže). */
async function newerVersion(): Promise<string | null> {
  if (!isWeb) return null;
  const mine = (window as unknown as { __BT_BUILD__?: string }).__BT_BUILD__;
  // adresa aplikacije = mjesto odakle je učitan njen kod (…/_expo/…)
  const script = document.querySelector('script[src*="/_expo/"]') as HTMLScriptElement | null;
  if (!mine || !script) return null;
  const versionUrl = script.src.slice(0, script.src.indexOf('/_expo/')) + '/version.json';
  // (sporo ili zaglavljeno pitanje mreži ne smije zadržati aplikaciju: nakon 4 s odustaje se do iduće provjere)
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const limit = setTimeout(() => ctl?.abort(), 4000);
  try {
    const r = await fetch(versionUrl + '?t=' + Date.now(), { cache: 'no-store', signal: ctl?.signal });
    const j = (await r.json()) as { id?: string };
    if (!j.id || j.id === mine) return null;
    if (sessionStorage.getItem('bt-update-' + j.id)) return null; // samo jedan pokušaj po verziji
    return j.id;
  } catch {
    return null; // bez mreže – ništa
  } finally {
    clearTimeout(limit);
  }
}

/** Prijeđi na novu verziju; `quiet` = bez uvoda (aplikacija je već bila otvorena). */
function reloadTo(id: string, quiet: boolean) {
  sessionStorage.setItem('bt-update-' + id, '1');
  if (quiet) sessionStorage.setItem(SKIP_INTRO, '1');
  const u = new URL(window.location.href);
  u.searchParams.set('v', id); // nova adresa zaobilazi spremljenu staru stranicu
  // tamni pokrov skriva skok u novu stranicu, ali samo dok se aplikacija gleda (skrivenoj ne treba)
  let cover: HTMLDivElement | null = null;
  const showCover = () => {
    if (cover) return;
    cover = document.createElement('div');
    cover.style.cssText = 'position:fixed;inset:0;background:#0D070D;z-index:2147483647';
    document.body.appendChild(cover);
  };
  const hideCover = () => {
    cover?.remove();
    cover = null;
  };
  let tries = 0;
  let gaveUp = false;
  const go = () => {
    tries += 1;
    window.location.replace(u.toString());
  };
  // Pokrov nikad ne smije ostati kao crn zaslon: ako se nova stranica par sekundi nakon prijelaza (dok se aplikacija
  // gleda) još nije učitala – npr. iPhone je prijelaz zadržao dok je aplikacija bila u pozadini – pokuša se još
  // jednom; ako ni tada ne uspije, pokrov se makne i aplikacija ostaje u dosadašnjoj verziji (nova dolazi kasnije).
  let timer = 0;
  const watch = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (document.visibilityState !== 'visible') return; // pričeka da se aplikacija opet vidi
      if (tries < 2) {
        go();
        watch();
      } else {
        hideCover();
        gaveUp = true;
      }
    }, 4000);
  };
  if (document.visibilityState === 'visible') showCover();
  document.addEventListener('visibilitychange', () => {
    if (gaveUp || document.visibilityState !== 'visible') return;
    showCover();
    watch();
  });
  // (ako se preglednik ipak vrati na ovu staru stranicu iz spremljene kopije, bez pokrova)
  window.addEventListener('pageshow', (e) => {
    if ((e as PageTransitionEvent).persisted) hideCover();
  });
  // nova stranica se učita na dnu povijesti (ispod nje ne ostaju unosi stare verzije – natrag ne može na njih)
  void rewindToFloor().then(() => {
    go();
    watch();
  });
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
    };
    // Prijelaz na novu verziju samo kad je aplikacija stvarno ostavljena: skrivena barem nekoliko sekundi.
    // Kratak prekid (sustavov prozor s pitanjem, obavijest, brzi pogled na drugu aplikaciju) ne smije usred rada
    // ponovno učitati stranicu – to izgleda kao da se aplikacija srušila.
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const onVis = () => {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = null;
      if (document.visibilityState === 'hidden') {
        hideTimer = setTimeout(() => {
          // (otvorena kamera ili obrada fotografije nije odlazak: ponovno učitavanje bi bacilo snimljenu sliku)
          if (pending && document.visibilityState === 'hidden' && !scanBusy()) reloadTo(pending, true);
        }, 4000);
      } else void look();
    };
    document.addEventListener('visibilitychange', onVis);
    const iv = setInterval(() => void look(), 5 * 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      if (hideTimer) clearTimeout(hideTimer);
      clearInterval(iv);
    };
  }, []);
}

/**
 * Okretanje mobitela (iPhone): nakon kratkog vodoravnog položaja i povratka stranica je znala ostati
 * povećana ili pomaknuta u stranu. Zaslon se zato ne smije sam povećavati, slova se u vodoravnom
 * položaju ne napuhuju, stranica nikad ne ide u stranu, a nakon okretanja se sve ponovno izmjeri.
 */
function useViewportGuard() {
  useEffect(() => {
    if (!isWeb) return;
    let meta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'viewport';
      document.head.appendChild(meta);
    }
    meta.content = 'width=device-width, initial-scale=1, maximum-scale=1, shrink-to-fit=no';
    const st = document.createElement('style');
    st.textContent = 'html{-webkit-text-size-adjust:100%;text-size-adjust:100%}html,body,#root{overflow-x:hidden;max-width:100vw;overscroll-behavior-x:none}';
    document.head.appendChild(st);
    // stranica uvijek na lijevom rubu
    const fix = () => {
      if (window.scrollX) window.scrollTo(0, window.scrollY);
      if (document.documentElement.scrollLeft) document.documentElement.scrollLeft = 0;
      if (document.body.scrollLeft) document.body.scrollLeft = 0;
    };
    // nakon okretanja iPhone mjere javlja u koracima: još dva mjerenja kad se zaslon smiri
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onTurn = () => {
      fix();
      for (const ms of [350, 900]) {
        timers.push(
          setTimeout(() => {
            fix();
            window.dispatchEvent(new Event('resize'));
          }, ms),
        );
      }
    };
    const so = (screen as Screen & { orientation?: EventTarget }).orientation;
    window.addEventListener('orientationchange', onTurn);
    so?.addEventListener?.('change', onTurn);
    window.addEventListener('resize', fix);
    window.visualViewport?.addEventListener('resize', fix);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('orientationchange', onTurn);
      so?.removeEventListener?.('change', onTurn);
      window.removeEventListener('resize', fix);
      window.visualViewport?.removeEventListener('resize', fix);
      st.remove();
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
      'https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Manrope:wght@400;500;600;700;800&family=Abril+Fatface&family=Playfair+Display:wght@900&family=Old+Standard+TT:wght@700&family=Bodoni+Moda:opsz,wght@6..96,900&family=Pinyon+Script&family=Petit+Formal+Script&family=Great+Vibes&family=Italianno&family=Parisienne&display=swap';
    document.head.appendChild(l);
  }, []);
}

/**
 * Kratka poruka (jednom po otvaranju) kad iPhone ne da nagib, s uputom kako to popraviti. Stoji u sredini stupca
 * aplikacije (i u položenom mobitelu), na punoj podlozi – tekst ispod se ne nazire kroz nju.
 */
function TiltNotice() {
  const { t } = useT();
  const gold = useApp((s) => accentColour(s.accent, s.accentHue));
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<TiltProblem>(null);
  useEffect(() => onTiltProblem(setP), []);
  if (!p) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 86, alignItems: 'center', paddingHorizontal: 12 }}>
    <View accessibilityRole="alert" style={{ width: '100%', maxWidth: MAX_W - 24, padding: 14, gap: 10, borderRadius: 16, borderWidth: 1, borderColor: gold, backgroundColor: 'rgb(24,12,22)' }}>
      <Text style={{ color: C.text, fontFamily: 'Manrope', fontSize: 14, lineHeight: 20 }}>{t(p === 'denied' ? 'tiltDenied' : 'tiltSilent')}</Text>
      <Pressable onPress={() => explainTilt(false)} accessibilityRole="button" style={{ alignSelf: 'flex-end', minHeight: 40, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 999, backgroundColor: gold }}>
        <Text style={{ color: '#2a1606', fontFamily: 'Manrope', fontWeight: '700', fontSize: 14 }}>{t('tiltOk')}</Text>
      </Pressable>
    </View>
    </View>
  );
}

/** Smije li ovaj dodir pokrenuti iPhoneovo pitanje: prazno mjesto ili kartica dolje, nikad gumb (npr. „Skeniraj”) ni polje. */
function mayAskHere(e: Event): boolean {
  const el = e.target instanceof Element ? e.target : null;
  if (!el || scanBusy()) return false;
  if (el.closest('[role="tab"]')) return true;
  return !el.closest('button, a, input, textarea, select, label, [role="button"], [role="link"], [role="switch"], [role="slider"], [role="radio"], [role="checkbox"], [role="dialog"], [tabindex="0"]');
}

/**
 * Pristup pokretu (postavka u Postavkama, zadano „Da”): dok je uključen, senzori se slušaju. Aplikacija sama ne pita
 * ništa (vlasnik, 24. 12.: jedno pitanje, i to mobitelovo). iPhone svoje pitanje smije pokazati samo na dodir, pa ga
 * nakon naslova pokrene prvi dodir praznog mjesta ili kartice. Dodir se ne zaustavlja i ne ponavlja: kartica se otvori
 * kao i inače. Gumbi ga ne pokreću – kad je prvi dodir bio „Skeniraj”, iPhone nakon pitanja više nije dopustio
 * otvaranje kamere i skeniranje je ostalo visjeti.
 * Ako iPhone odbije, postavka prijeđe na „Ne” (bez poruke). Dok je isključen, ništa se ne pita, senzori se
 * ne slušaju i pozadine ne prate mobitel (vino na vrhu otvorene analize tada se povremeno zavrti samo).
 */
function useMotionAccess(ready: boolean) {
  const on = useApp((s) => s.tiltPref !== false);
  useEffect(() => {
    if (!isWeb || !ready) return;
    if (!on) {
      stopTilt();
      return;
    }
    let alive = true;
    const refused = () => useApp.getState().setTiltPref(false);
    const stop = () => window.removeEventListener('click', onTap, true);
    const onTap = (e: Event) => {
      if (tiltGranted()) return stop();
      if (!mayAskHere(e)) return;
      void askTilt().then((r) => {
        // ('nogesture': iPhone iz ovog dodira nije htio pitati – pokuša se na idućem)
        if (r !== 'nogesture') stop();
        if (r === 'denied') refused();
      });
    };
    void tiltDecision().then((d) => {
      if (!alive) return;
      if (d === 'denied') refused();
      else if (d === 'ask') window.addEventListener('click', onTap, true);
    });
    return () => {
      alive = false;
      stop();
    };
  }, [on, ready]);
}

// SAMO ZA PRIMJER „Podloga riječi u novoj analizi”: traka ispod aplikacije mijenja podlogu i vrstu vina
if (typeof window !== 'undefined') {
  const w = window as unknown as { __bat?: object };
  w.__bat = { ...w.__bat, openPage, router, podloga: { stavi: staviIzgled, zagrij, casa: (t: WineType) => defaultGlass(t).id, popis: IZGLEDI.map((x) => ({ id: x.id, ime: x.ime, opis: x.opis })) } };
}

export default function RootLayout() {
  const [loaded] = useFonts(NATIVE_FONTS);
  useWebFonts();
  useAutoUpdate();
  useViewportGuard();
  // ikona aplikacije (kartica preglednika, početni zaslon) u boji odabranoj u Postavkama
  useAppIconLinks(useApp((st) => st.appIcon));
  // baza vina se učitava u pozadini (dok traje uvod)
  useEffect(() => {
    useApp.getState().loadCatalog();
  }, []);
  // znak stražaru u index.html da se aplikacija pokrenula (inače bi nakon nekoliko sekundi pokazao poruku)
  useEffect(() => {
    if (isWeb) (window as unknown as { __BT_UP__?: boolean }).__BT_UP__ = true;
  }, []);
  // uvod (staklena slova koja se napune vinom) pri svakom otvaranju aplikacije
  const [intro, setIntro] = useState(!skipIntro);
  useMotionAccess(!intro);
  useThemeFade();
  // (bez uvoda – tihi prijelaz na novu verziju – ono što čeka njegov kraj, npr. slovo „N” u „Nastavi analizu”, smije odmah)
  useEffect(() => {
    if (skipIntro) markIntroDone();
  }, []);
  return (
    <CrashGuard>
      <View style={{ flex: 1, backgroundColor: C.page, alignItems: 'center' }}>
        <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, backgroundColor: C.bg }}>
          <StatusBar style="light" />
          {loaded ? <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} /> : null}
        </View>
        {intro ? (
          <Splash
            gate={launchCheck}
            onDone={() => {
              setIntro(false);
              markIntroDone();
            }}
          />
        ) : (
          <>
            <Savjeti />
            <Vodic />
            <TiltNotice />
            <ScanPopup />
          </>
        )}
      </View>
    </CrashGuard>
  );
}
