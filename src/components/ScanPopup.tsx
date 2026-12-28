import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Image, Modal, Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { defaultGlass, wineColour } from '../data/glasses';
import { useT } from '../i18n';
import type { Wine } from '../logic/types';
import { ratingsByWine, useApp } from '../store';
import { usePhoto } from '../store/photos';
import { answerWine, useScan } from '../store/scan';
import { C } from '../theme';
import { startShow } from './bg/grozd/predstava';
import { Swap } from './Swap';
import { Btn, T, TapRow, useFills, useGold } from './ui';
import { WineLayer, WineLayers } from './WineLayer';

// Prozor dok se skenirana fotografija analizira: grozd izvodi nasumičnu točku od 10 s (bg/grozd), a iza njega je
// fotografija koju je korisnik upravo snimio. Prozor stoji najmanje jednu cijelu točku (MIN_SHOWN u store/scan.ts).
// Kad nije jasno koje je vino na etiketi, na istom mjestu zatim stoji pitanje s najviše tri prijedloga.

const WEB = Platform.OS === 'web';
const SIDE = 300;
const PAD = 14;
/** Koliko val prvog i zadnjeg sloja prelazi popis (lista bi ga odrezala). */
const SEAM = 6;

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

const wineId = (w: Wine) => w.id;
const typeColour = (w: Wine) => wineColour(w.type);

/** Ponuđeno vino, isti izgled kao u Traži. */
function Guess({ w }: { w: Wine }) {
  const reviews = useApp((s) => s.myReviews);
  const ownId = w.thumb ? null : reviews.find((r) => r.wineId === w.id && r.photo)?.photo;
  const own = usePhoto(ownId);
  return (
    <TapRow onPress={() => answerWine(w)} accessibilityRole="button" accessibilityLabel={[w.name, w.producer].filter(Boolean).join(', ')}>
      <WineLayer
        id={w.id}
        colour={wineColour(w.type)}
        uri={w.thumb ? w.img || w.thumb : ownId ? own || '' : null}
        shape={defaultGlass(w.type)}
        rating={ratingsByWine(reviews).get(w.id)}
        name={w.name}
        demo={w.demo}
        info={[w.country, w.sort, w.region]}
        maker={[w.producer, w.year]}
      />
    </TapRow>
  );
}

function Question({ wines }: { wines: Wine[] }) {
  const { t } = useT();
  const { height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  return (
    // (na malom zaslonu s najvećim slovima vina se listaju, a pitanje i gumb uvijek se vide)
    <View style={{ gap: 12, maxHeight: height - inset.top - inset.bottom - 2 * 16 - 2 * PAD - 4 }}>
      <T size={18} w={700} center accessibilityRole="header">{t('whichWine')}</T>
      <ScrollView style={{ flexGrow: 0, marginHorizontal: -PAD }} contentContainerStyle={{ paddingVertical: SEAM }}>
        <WineLayers items={wines} idOf={wineId} colourOf={typeColour} render={(w) => <Guess w={w} />} />
      </ScrollView>
      <Btn kind="ghost" label={t('noneOfThese')} onPress={() => answerWine(null)} />
    </View>
  );
}

export function ScanPopup() {
  if (WEB) ensureCss();
  const { t } = useT();
  const gold = useGold();
  const fills = useFills();
  const { on, photo, step, ask } = useScan();
  return (
    <Modal visible={on} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.8)', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <View {...tag('card')} style={{ width: SIDE + 2 * PAD + 2, maxWidth: '100%', padding: PAD, paddingBottom: PAD + 4, borderRadius: 28, borderWidth: 1, borderColor: C.chipLine, backgroundColor: fills.solid(C.bg) }}>
          <Swap value={ask}>
            {(wines) =>
              wines ? (
                <Question wines={wines} />
              ) : (
                <View style={{ alignItems: 'center', gap: PAD }}>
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
              )
            }
          </Swap>
        </View>
      </View>
    </Modal>
  );
}
