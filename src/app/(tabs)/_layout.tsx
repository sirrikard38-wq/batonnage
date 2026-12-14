import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabIcon } from '../../components/parts';
import { edgeBounce, stackedScreen, useSwipe } from '../../components/swipe';
import { wineColour } from '../../data/glasses';
import { Key, useT } from '../../i18n';
import { useColourFade } from '../../components/useColourFade';
import { useApp } from '../../store';
import { body, C, paletteFor } from '../../theme';

const LABELS: Record<string, Key> = { index: 'tabReview', skeniraj: 'tabScan', trazi: 'tabSearch', podrum: 'tabCellar' };

type BarProps = {
  state: { index: number; routes: { key: string; name: string; params?: { w?: string } }[] };
  emitter: { emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  navigateToTab: (routeKey: string) => void;
};

function TabBar({ state, emitter, navigateToTab }: BarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const draft = useApp((s) => s.draft);
  // na kartici Recenzija naglasak dobije nijansu boje vina koje se ocjenjuje
  const cur = state.routes[state.index];
  const reviewOpen = useApp((s) => s.reviewOpen);
  const reviewing = cur?.name === 'index' && !!draft.wineId && reviewOpen;
  // aktivna kartica je odabrani element: uz vino koje se ocjenjuje u njegovoj boji
  // povlačenje prstom: prst udesno = kartica lijevo, prst ulijevo = kartica desno; na kraju se sve odbije
  // (dok je otvorena analiza, povlačenje mijenja njene kategorije – to radi sama analiza)
  useSwipe(({ dx, x0, width }) => {
    if (reviewing || stackedScreen() || x0 < 24 || x0 > width - 24) return;
    const next = state.index + (dx < 0 ? 1 : -1);
    if (next < 0 || next >= state.routes.length) return edgeBounce(dx > 0 ? 1 : -1);
    navigateToTab(state.routes[next].key);
  });
  const accent = useColourFade(paletteFor(reviewing ? wineColour(draft.type, (draft.values.boja || [])[0]) : null, 1).selText);
  return (
    <View style={{ flexDirection: 'row', paddingTop: 6, paddingBottom: Math.max(12, insets.bottom), paddingHorizontal: 8, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }}>
      {state.routes.map((r, i) => {
        const on = state.index === i;
        const col = on ? accent : C.dim;
        return (
          <Pressable
            key={r.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
              if (!on && !e.defaultPrevented) navigateToTab(r.key);
            }}
            style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            <TabIcon name={r.name} color={col} />
            <Text style={[body(700), { fontSize: 11, letterSpacing: 0.8, color: col }]}>{t(LABELS[r.name] || 'tabReview').toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }} tabBar={(p) => <TabBar {...(p as unknown as BarProps)} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="skeniraj" />
      <Tabs.Screen name="trazi" />
      <Tabs.Screen name="podrum" />
    </Tabs>
  );
}
