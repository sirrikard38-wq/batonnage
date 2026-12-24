// Nijanse odabrane vrste vina ispod izbora „Boja teme” (kao boje vina u novoj analizi). Kad se vrsta promijeni, stare se
// ugase, mjesto se glatko rastegne ili skupi na novu visinu i nove se upale – ništa ispod ne skoči.
import React, { useEffect, useState } from 'react';
import { Platform, View, ViewStyle } from 'react-native';
import { ALL_COLOURS } from '../data/form';
import { useT } from '../i18n';
import { useApp } from '../store';
import { ACCENT_HUES, AccentId } from '../theme';
import { Chip, Row } from './ui';

const OUT = 180;
const web = (s: object) => (Platform.OS === 'web' ? s : {}) as ViewStyle;

export function AccentHues() {
  const { t, lang } = useT();
  const accent = useApp((s) => s.accent);
  const hue = useApp((s) => s.accentHue);
  const setHue = useApp((s) => s.setAccentHue);
  const [shown, setShown] = useState<AccentId>(accent);
  const [h, setH] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (accent === shown) return;
    const id = setTimeout(() => setShown(accent), OUT);
    return () => clearTimeout(id);
  }, [accent, shown]);
  return (
    <View style={[{ alignSelf: 'stretch', height: h }, web({ transitionProperty: 'height', transitionDuration: '0.45s', transitionTimingFunction: 'ease' })]}>
      <View
        onLayout={(e) => setH(Math.ceil(e.nativeEvent.layout.height))}
        style={[{ opacity: accent === shown ? 1 : 0 }, web({ transitionProperty: 'opacity', transitionDuration: accent === shown ? '0.4s' : `${OUT}ms`, transitionTimingFunction: 'ease' })]}
      >
        <Row gap={8} wrap center>
          {Object.entries(ACCENT_HUES[shown]).map(([id, colour]) => {
            const name = ALL_COLOURS.find((o) => o.id === id)?.[lang] || id;
            // (ponovni dodir na odabranu nijansu vraća osnovnu boju vrste)
            return <Chip key={shown + id} small dot={colour} label={name} accessibilityLabel={`${t('accent')}: ${name}`} on={accent === shown && hue === id} onPress={() => setHue(hue === id ? null : id)} />;
          })}
        </Row>
      </View>
    </View>
  );
}
