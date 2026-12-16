// Prekidač ispune okvira (sitna čaša i boca u kutu kartice): bez ispune ostaju samo obrubi i tekst
// preko žive pozadine. Jedna postavka za Analizu, Traži i Podrum; pamti se.
import React from 'react';
import { Pressable } from 'react-native';
import { useT } from '../i18n';
import { useApp } from '../store';
import { GlassBottleMark } from './Spill';
import { usePal } from './ui';

export function BoxesToggle() {
  const { t } = useT();
  const pal = usePal();
  const plain = useApp((st) => st.traziPlain);
  const setPlain = useApp((st) => st.setTraziPlain);
  return (
    <Pressable
      onPress={() => setPlain(!plain)}
      accessibilityRole="switch"
      accessibilityState={{ checked: !plain }}
      accessibilityLabel={t('traziBoxes')}
      hitSlop={8}
      style={({ pressed }) => ({ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 0.9 })}
    >
      <GlassBottleMark ink={pal.text} wine={pal.sel} full={!plain} size={24} />
    </Pressable>
  );
}
