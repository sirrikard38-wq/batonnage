import React from 'react';
import { ActivityIndicator, Image, Modal, Platform, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { useT } from '../i18n';
import { useScan } from '../store/scan';
import { C } from '../theme';
import { T, useGold } from './ui';

// Prozor dok se skenirana fotografija analizira: grozd s povećalom skakuće po slici koju je korisnik upravo snimio i kroz
// leću je stvarno povećava. Sve se kreće samo pomakom i prozirnošću (CSS), pa teče glatko i dok je glavna nit zauzeta.

const WEB = Platform.OS === 'web';
const W = 264;
const H = 302;
/** Fotografija u prizoru. */
const PX = 48;
const PY = 14;
const PW = 168;
const PH = 224;
const LENS = 76;
const ZOOM = 2.1;
/** Jedan krug grozda po slici i njegove postaje (sredina leće u prizoru): skok pa zastanak. */
const LOOP = 7.2;
const STOPS: [number, number][] = [[90, 62], [148, 86], [94, 118], [150, 146], [98, 172]];
const STEP = 100 / STOPS.length;

const move = (name: string, at: (x: number, y: number) => string) => {
  const f = STOPS.map(([x, y], i) => `${(i * STEP).toFixed(2)}%,${((i + 0.5) * STEP).toFixed(2)}%{transform:${at(x, y)}}`).join('');
  return `@keyframes ${name}{${f}100%{transform:${at(...STOPS[0])}}}`;
};
let css = false;
function ensureCss() {
  if (css || typeof document === 'undefined') return;
  css = true;
  const st = document.createElement('style');
  const run = (id: string, s: string) => `[data-scan="${id}"]{${s}}`;
  const beat = LOOP / STOPS.length;
  st.textContent =
    move('bt-scan-move', (x, y) => `translate3d(${x}px,${y}px,0)`) +
    // slika u leći ide suprotno i brže: točka ispod sredine leće uvijek je u sredini leće, samo povećana
    move('bt-scan-zoom', (x, y) => `translate3d(${(LENS / 2 - ZOOM * (x - PX)).toFixed(1)}px,${(LENS / 2 - ZOOM * (y - PY)).toFixed(1)}px,0)`) +
    // zastanak (nagne se i zaviri), pa skok na iduću postaju
    '@keyframes bt-scan-hop{0%{transform:translateY(0) rotate(0) scale(1.05,.95)}10%{transform:none}25%{transform:rotate(-5deg)}42%{transform:rotate(3deg)}50%{transform:scale(1.07,.92)}66%{transform:translateY(-11px) rotate(5deg) scale(.96,1.05)}88%{transform:translateY(-3px) rotate(-2deg)}100%{transform:translateY(0) rotate(0) scale(1.05,.95)}}' +
    '@keyframes bt-scan-look{0%,14%{transform:translate(-1.6px,-1.8px)}22%,34%{transform:translate(-2.4px,-.4px)}42%,100%{transform:translate(-1.4px,-2.2px)}}' +
    '@keyframes bt-scan-blink{0%,93%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.08)}}' +
    '@keyframes bt-scan-in{0%{transform:translateY(26px) scale(.9)}100%{transform:none}}' +
    run('card', 'animation:bt-scan-in .42s cubic-bezier(.2,.9,.3,1.12) both') +
    run('move', `will-change:transform;animation:bt-scan-move ${LOOP}s cubic-bezier(.5,0,.3,1) infinite`) +
    run('zoom', `will-change:transform;animation:bt-scan-zoom ${LOOP}s cubic-bezier(.5,0,.3,1) infinite`) +
    run('hop', `transform-origin:50% 92%;will-change:transform;animation:bt-scan-hop ${beat}s ease-in-out infinite`) +
    run('look', `animation:bt-scan-look ${beat}s ease-in-out infinite`) +
    run('eye', 'animation:bt-scan-blink 3.1s linear infinite') +
    // fotografija i natpis se pretope, ne iskoče
    run('fade', 'transition:opacity .4s ease-out');
  document.head.appendChild(st);
}
const tag = (scan: string) => ({ dataSet: { scan } }) as object;

const G_W = 80;
const G_H = 94;
const BERRIES: [number, number][] = [[16, 34], [32, 31], [48, 31], [64, 34], [24, 48], [40, 47], [56, 48], [32, 62], [48, 62], [40, 76]];

/** Grozd s licem i rukom koja drži povećalo (ishodište je sredina leće; drška završava u ruci). */
function Grape() {
  return (
    <View style={{ width: G_W, height: G_H }}>
      <Svg width={G_W} height={G_H} viewBox={`0 0 ${G_W} ${G_H}`}>
        <Defs>
          <RadialGradient id="btScanB" cx="35%" cy="30%" r="75%">
            <Stop offset="0" stopColor="#C2658E" />
            <Stop offset="0.45" stopColor="#8A2F5C" />
            <Stop offset="1" stopColor="#4A1433" />
          </RadialGradient>
        </Defs>
        {/* nožice */}
        <Path d="M34 82 L31 91 L26 91 M46 82 L49 91 L54 91" stroke="#6B4A2E" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* peteljka i list */}
        <Path d="M40 24 C40 17 42 12 46 8" stroke="#8A6A3C" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <Path d="M43 15 C50 4 64 4 71 12 C66 14 66 18 61 21 C56 19 51 23 43 15 Z" fill="#6E9A4A" stroke="#46692D" strokeWidth={1.2} strokeLinejoin="round" />
        <Path d="M45 15 C53 12 60 12 66 13" stroke="#46692D" strokeWidth={1} fill="none" strokeLinecap="round" />
        {/* ruka do drške povećala */}
        <Path d="M14 36 C5 32 5 22 13 17" stroke="#6B4A2E" strokeWidth={3} fill="none" strokeLinecap="round" />
        {BERRIES.map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={10.4} fill="url(#btScanB)" stroke="#3A0F28" strokeWidth={0.8} />
        ))}
        <Circle cx={14} cy={16} r={3.6} fill="#6B4A2E" />
        {/* osmijeh i obrazi */}
        <Ellipse cx={22} cy={52} rx={4} ry={2.6} fill="#E58AA8" opacity={0.65} />
        <Ellipse cx={58} cy={52} rx={4} ry={2.6} fill="#E58AA8" opacity={0.65} />
        <Path d="M32 53 Q40 62 48 53" stroke="#FFF3F0" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      </Svg>
      {[24, 42].map((x) => (
        <View key={x} {...tag('eye')} style={{ position: 'absolute', left: x, top: 34, width: 14, height: 15, borderRadius: 7, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <View {...tag('look')} style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#1A0E12' }} />
        </View>
      ))}
    </View>
  );
}

function Scene({ photo, gold }: { photo: string | null; gold: string }) {
  // (slika se pojavi postupno kad je spremna; do tada je okvir prazan)
  const shot = (w: number, h: number) => (
    <View {...tag('fade')} style={{ width: w, height: h, opacity: photo ? 1 : 0 }}>
      {photo ? <Image source={{ uri: photo }} style={{ width: w, height: h }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
    </View>
  );
  return (
    <View style={{ width: W, height: H }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ position: 'absolute', left: PX, top: PY, width: PW, height: PH, borderRadius: 16, overflow: 'hidden', backgroundColor: C.panel2 }}>{shot(PW, PH)}</View>
      <View style={{ position: 'absolute', left: PX, top: PY, width: PW, height: PH, borderRadius: 16, borderWidth: 1, borderColor: gold }} />
      <View {...tag('move')} style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}>
        {/* drška */}
        <View style={{ position: 'absolute', left: 22, top: 31, width: 34, height: 7, borderRadius: 3.5, backgroundColor: '#8A6A3C', transform: [{ rotate: '45deg' }] }} />
        {/* leća s povećanom slikom */}
        <View style={{ position: 'absolute', left: -LENS / 2, top: -LENS / 2, width: LENS, height: LENS, borderRadius: LENS / 2, overflow: 'hidden', backgroundColor: C.panel2 }}>
          <View {...tag('zoom')} style={{ position: 'absolute', left: 0, top: 0 }}>{shot(PW * ZOOM, PH * ZOOM)}</View>
        </View>
        <View style={{ position: 'absolute', left: -LENS / 2 - 3, top: -LENS / 2 - 3, width: LENS + 6, height: LENS + 6, borderRadius: LENS / 2 + 3, borderWidth: 4, borderColor: gold }} />
        <View {...tag('hop')} style={{ position: 'absolute', left: 32, top: 32 }}>
          <Grape />
        </View>
      </View>
    </View>
  );
}

export function ScanPopup() {
  if (WEB) ensureCss();
  const { t } = useT();
  const gold = useGold();
  const { on, photo, step } = useScan();
  return (
    <Modal visible={on} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.8)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <View {...tag('card')} style={{ alignItems: 'center', gap: 6, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 18, borderRadius: 24, borderWidth: 1, borderColor: C.chipLine, backgroundColor: C.bg }}>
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
