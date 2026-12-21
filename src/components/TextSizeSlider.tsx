import React, { useRef } from 'react';
import { Platform, View, ViewInstance } from 'react-native';
import { TEXT_STEPS } from '../logic/textScale';
import { useApp } from '../store';
import { C } from '../theme';
import { useT } from '../i18n';
import { T, useGold } from './ui';

const TRACK_W = 240;
const DOT = 14;
const DOT_ON = 24;

/**
 * Postavka „Veličina slova”: vodoravna crta s točkicama (0, 5, 10, 15, 20 %); odabrana točkica je u boji teme.
 * Dodir na točkicu ili povlačenje po crti bira korak, a ispod crte stoji samo odabrani postotak.
 */
export function TextSizeSlider() {
  const { t } = useT();
  const gold = useGold();
  const value = useApp((s) => s.textScale);
  const set = useApp((s) => s.setTextScale);
  const box = useRef<ViewInstance>(null);
  const left = useRef(0);
  // (u rukovateljima se vrijednost čita iz spremišta: uvijek je najnovija)
  const now = () => useApp.getState().textScale;

  const pick = (pageX: number) => {
    const f = Math.max(0, Math.min(1, (pageX - left.current - DOT_ON / 2) / (TRACK_W - DOT_ON)));
    const s = TEXT_STEPS[Math.round(f * (TEXT_STEPS.length - 1))];
    if (s !== now()) set(s);
  };
  const nudge = (d: number) => set(TEXT_STEPS[Math.max(0, Math.min(TEXT_STEPS.length - 1, TEXT_STEPS.indexOf(now()) + d))]);
  // tipkovnica (web): strelice mijenjaju korak
  const key = (e: { key: string; preventDefault?: () => void }) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    if (!d) return;
    e.preventDefault?.();
    nudge(d);
  };
  const label = `${value > 0 ? '+' : ''}${value}\u00A0%`;

  return (
    <View style={{ alignItems: 'center' }}>
      <View
        ref={box}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => {
          const x = e.nativeEvent.pageX;
          box.current?.measureInWindow((px: number) => {
            left.current = px;
            pick(x);
          });
        }}
        onResponderMove={(e) => pick(e.nativeEvent.pageX)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('textSize')}
        accessibilityValue={{ min: 0, max: 20, now: value, text: label }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        {...(Platform.OS === 'web' ? ({ role: 'slider', tabIndex: 0, 'aria-label': t('textSize'), 'aria-valuemin': 0, 'aria-valuemax': 20, 'aria-valuenow': value, 'aria-valuetext': label, onKeyDown: key } as object) : null)}
        style={{ width: TRACK_W + 8, height: 44, justifyContent: 'center', alignItems: 'center', ...(Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'pointer', userSelect: 'none' } as object) : null) }}
      >
        {/* crta */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 4 + DOT_ON / 2, right: 4 + DOT_ON / 2, height: 2, borderRadius: 1, backgroundColor: C.chipLine }} />
        <View pointerEvents="none" style={{ width: TRACK_W, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: (DOT_ON - DOT) / 2 }}>
          {TEXT_STEPS.map((s) => {
            const on = s === value;
            return (
              <View key={s} style={{ width: DOT, height: DOT, alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
                <View
                  style={{
                    width: on ? DOT_ON : DOT,
                    height: on ? DOT_ON : DOT,
                    borderRadius: DOT_ON,
                    flexShrink: 0,
                    backgroundColor: on ? gold : C.bg,
                    borderWidth: on ? 0 : 2,
                    borderColor: s < value ? gold : C.chipLine,
                    ...(on ? { shadowColor: gold, shadowOpacity: 0.45, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } } : null)
                  }}
                />
              </View>
            );
          })}
        </View>
      </View>
      <T size={14} w={700} color={C.gold} style={{ marginTop: 2 }}>{label}</T>
    </View>
  );
}
