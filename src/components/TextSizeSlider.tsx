import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, View, ViewInstance } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { TEXT_STEPS } from '../logic/textScale';
import { useApp } from '../store';
import { C, mix } from '../theme';
import { useT } from '../i18n';
import { T, useFills, useGold } from './ui';

// Postavka „Veličina slova”: vodoravna crta s praznim obrisima grozda – od najmanjeg (0 %) do najvećeg – pa se vidi
// da se ide od manjih prema većim slovima. Odabrani grozd je pun (u boji teme) i prati prst glatko: između dvaju
// praznih grozdova velik je razmjerno udaljenosti od jednog i drugog; kad se prst pusti, sklizne na najbliži korak.
// Klizač drži dodir za sebe (data-noswipe): dok se povlači, kartice se ne pomiču lijevo-desno.

const TRACK_W = 264;
/** Visina najmanjeg i najvećeg grozda (px); širina je 24/28 visine. */
const S_MIN = 16;
const S_MAX = 31;
const ASPECT = 24 / 28;
const PAD = Math.ceil((S_MAX * ASPECT) / 2) + 2;
const ROW_H = S_MAX + 14;
const N = TEXT_STEPS.length;
// (studio: veličina može biti i između koraka)
const najblizi = (v: number) => (TEXT_STEPS as readonly number[]).reduce((a, s, i, L) => (Math.abs(s - v) < Math.abs(L[a] - v) ? i : a), 0);
const GAP = (TRACK_W - 2 * PAD) / (N - 1);
const sizeAt = (i: number) => S_MIN + ((S_MAX - S_MIN) * i) / (N - 1);

/** Grozd (obris ili pun) u koordinatama 24 × 28: peteljka s listićem i šest bobica (3 – 2 – 1). */
function Grape({ h, stroke, fill, sw }: { h: number; stroke: string; fill: string; sw: number }) {
  const w = h * ASPECT;
  const k = 24 / w; // debljina crte ostaje ista bez obzira na veličinu grozda
  const berries: [number, number][] = [[6.2, 10.2], [12, 9.8], [17.8, 10.2], [9.1, 15.6], [14.9, 15.6], [12, 21]];
  return (
    <Svg width={w} height={h} viewBox="0 0 24 28">
      <Path d="M12 2 C12 4 12.3 5.2 12 6.8" stroke={stroke} strokeWidth={sw * k} fill="none" strokeLinecap="round" />
      <Path d="M12.4 3.9 C14.6 2 17.7 2.2 19.2 3.7 C17.3 5.5 14.6 5.6 12.4 3.9 Z" stroke={stroke} strokeWidth={sw * k * 0.8} fill={fill} strokeLinejoin="round" />
      {berries.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={3.15} stroke={stroke} strokeWidth={sw * k} fill={fill} />
      ))}
    </Svg>
  );
}

export function TextSizeSlider() {
  const { t } = useT();
  const gold = useGold();
  const fills = useFills();
  const off = fills.full ? mix(fills.chip, gold, 0.35) : C.chipLine;
  const value = useApp((s) => s.textScale);
  const set = useApp((s) => s.setTextScale);
  const box = useRef<ViewInstance>(null);
  const left = useRef(0);
  const idx = najblizi(value);
  // položaj punog grozda (0 … broj koraka − 1, i između) – prati prst, a izvan povlačenja stoji na odabranom koraku
  const [pos] = useState(() => new Animated.Value(idx));
  const dragging = useRef(false);
  // (u rukovateljima se vrijednost čita iz spremišta: uvijek je najnovija)
  const now = () => useApp.getState().textScale;
  const glide = (to: number) => Animated.timing(pos, { toValue: to, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  // promjena izvana (tipkovnica, čitač zaslona): grozd sklizne na novi korak
  useEffect(() => {
    if (!dragging.current) glide(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  const at = (pageX: number) => Math.max(0, Math.min(N - 1, (pageX - left.current - PAD) / GAP));
  const follow = (pageX: number) => {
    const p = at(pageX);
    pos.setValue(p);
    // slova se mijenjaju čim je grozd bliže sljedećem koraku
    const s = TEXT_STEPS[Math.round(p)];
    if (s !== now()) set(s);
  };
  const release = () => {
    dragging.current = false;
    glide(najblizi(now()));
  };
  const nudge = (d: number) => set(TEXT_STEPS[Math.max(0, Math.min(N - 1, najblizi(now()) + d))]);
  // tipkovnica (web): strelice mijenjaju korak
  const key = (e: { key: string; preventDefault?: () => void }) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!d) return;
    e.preventDefault?.();
    nudge(d);
  };
  const label = `${value > 0 ? '+' : ''}${value}\u00A0%`;
  const thumbScale = pos.interpolate({ inputRange: [0, N - 1], outputRange: [S_MIN / S_MAX, 1] });
  const thumbX = pos.interpolate({ inputRange: [0, N - 1], outputRange: [PAD - (S_MAX * ASPECT) / 2, PAD + GAP * (N - 1) - (S_MAX * ASPECT) / 2] });
  const fillW = pos.interpolate({ inputRange: [0, N - 1], outputRange: [0, GAP * (N - 1)] });

  return (
    <View style={{ alignItems: 'center' }}>
      <View
        ref={box}
        {...({ dataSet: { noswipe: '1' } } as object)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          dragging.current = true;
          const x = e.nativeEvent.pageX;
          box.current?.measureInWindow((px: number) => {
            left.current = px;
            follow(x);
          });
        }}
        onResponderMove={(e) => follow(e.nativeEvent.pageX)}
        onResponderRelease={release}
        onResponderTerminate={release}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('textSize')}
        accessibilityValue={{ min: TEXT_STEPS[0], max: TEXT_STEPS[N - 1], now: value, text: label }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        {...(Platform.OS === 'web' ? ({ role: 'slider', tabIndex: 0, 'aria-label': t('textSize'), 'aria-valuemin': TEXT_STEPS[0], 'aria-valuemax': TEXT_STEPS[N - 1], 'aria-valuenow': value, 'aria-valuetext': label, onKeyDown: key } as object) : null)}
        style={{ width: TRACK_W, height: ROW_H, justifyContent: 'center', ...(Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'pointer', userSelect: 'none' } as object) : null) }}
      >
        {/* crta i zlatni dio do punog grozda */}
        <View pointerEvents="none" style={{ position: 'absolute', left: PAD, width: GAP * (N - 1), height: 2, borderRadius: 1, backgroundColor: off }} />
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: PAD, width: fillW, height: 2, borderRadius: 1, backgroundColor: gold }} />
        {/* prazni grozdovi, od najmanjeg do najvećeg */}
        {TEXT_STEPS.map((s, i) => {
          const h = sizeAt(i);
          return (
            <View key={s} pointerEvents="none" style={{ position: 'absolute', left: PAD + GAP * i - (h * ASPECT) / 2, top: (ROW_H - h) / 2 }}>
              <Grape h={h} stroke={i <= idx ? gold : off} fill={fills.button(C.bg)} sw={1.5} />
            </View>
          );
        })}
        {/* pun grozd: prati prst, velik razmjerno položaju između dvaju praznih */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 0,
            top: (ROW_H - S_MAX) / 2,
            transform: [{ translateX: thumbX }, { scale: thumbScale }],
            ...(Platform.OS === 'web' ? ({ filter: `drop-shadow(0 0 6px ${gold})` } as object) : { shadowColor: gold, shadowOpacity: 0.45, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } })
          }}
        >
          <Grape h={S_MAX} stroke={gold} fill={gold} sw={1.5} />
        </Animated.View>
      </View>
      <T size={14} w={700} color={C.gold} style={{ marginTop: 2 }}>{label}</T>
    </View>
  );
}
