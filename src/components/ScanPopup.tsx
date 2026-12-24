import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Image, Modal, Platform, View } from 'react-native';
import { useT } from '../i18n';
import { useScan } from '../store/scan';
import { C } from '../theme';
import { startShow } from './bg/grozd/predstava';
import { T, useFills, useGold } from './ui';

// Prozor dok se skenirana fotografija analizira: grozd izvodi nasumičnu točku od 10 s (bg/grozd), a iza njega je
// fotografija koju je korisnik upravo snimio. Prozor stoji najmanje jednu cijelu točku (MIN_SHOWN u store/scan.ts).

const WEB = Platform.OS === 'web';
const SIDE = 300;

let css = false;
function ensureCss() {
  if (css || typeof document === 'undefined') return;
  css = true;
  const st = document.createElement('style');
  st.textContent =
    '@keyframes bt-scan-in{0%{transform:translateY(26px) scale(.9)}100%{transform:none}}' +
    '[data-scan="card"]{animation:bt-scan-in .42s cubic-bezier(.2,.9,.3,1.12) both}' +
    // fotografija i natpis se pretope, ne iskoče
    '[data-scan="fade"]{transition:opacity .4s ease-out}';
  document.head.appendChild(st);
}
const tag = (scan: string) => ({ dataSet: { scan } }) as object;

function Scene({ photo, gold }: { photo: string | null; gold: string }) {
  const host = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => (host.current ? startShow(host.current) : undefined), []);
  return (
    <View style={{ width: SIDE, maxWidth: '100%', aspectRatio: 1, borderRadius: 18, overflow: 'hidden', backgroundColor: C.panel2 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* (slika se pojavi postupno kad je spremna; preko nje je tama da se grozd jasno vidi) */}
      <View {...tag('fade')} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, opacity: photo ? 0.42 : 0 }}>
        {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      </View>
      {React.createElement('canvas', { ref: host, 'data-grozd': 1, style: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' } })}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 18, borderWidth: 1, borderColor: gold }} />
    </View>
  );
}

export function ScanPopup() {
  if (WEB) ensureCss();
  const { t } = useT();
  const gold = useGold();
  const fills = useFills();
  const { on, photo, step } = useScan();
  return (
    <Modal visible={on} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.8)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <View {...tag('card')} style={{ alignItems: 'center', gap: 14, padding: 14, paddingBottom: 18, borderRadius: 28, borderWidth: 1, borderColor: C.chipLine, backgroundColor: fills.solid(C.bg), maxWidth: '100%' }}>
          {WEB ? <Scene photo={photo} gold={gold} /> : <ActivityIndicator color={gold} size="large" />}
          {/* oba natpisa stoje na istom mjestu i pretope se jedan u drugi */}
          <View accessibilityLiveRegion="polite" accessibilityLabel={t(step === 'read' ? 'labelReading' : 'photoChecking')} style={{ alignItems: 'center', justifyContent: 'center' }}>
            {(['check', 'read'] as const).map((s) => (
              <View key={s} {...tag('fade')} aria-hidden style={{ position: s === 'read' ? 'absolute' : 'relative', opacity: s === step ? 1 : 0 }}>
                <T size={15} w={600} center numberOfLines={1}>{t(s === 'read' ? 'labelReading' : 'photoChecking')}</T>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
