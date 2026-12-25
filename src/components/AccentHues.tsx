// Nijanse odabrane vrste vina ispod izbora „Boja teme” (kao boje vina u novoj analizi).
import React from 'react';
import { ALL_COLOURS } from '../data/form';
import { useT } from '../i18n';
import { useApp } from '../store';
import { ACCENT_HUES } from '../theme';
import { Swap } from './Swap';
import { Chip, Row } from './ui';

export function AccentHues() {
  const { t, lang } = useT();
  const accent = useApp((s) => s.accent);
  const hue = useApp((s) => s.accentHue);
  const setHue = useApp((s) => s.setAccentHue);
  return (
    <Swap value={accent}>
      {(shown) => (
        <Row gap={8} wrap center>
          {Object.entries(ACCENT_HUES[shown]).map(([id, colour]) => {
            const name = ALL_COLOURS.find((o) => o.id === id)?.[lang] || id;
            // (ponovni dodir na odabranu nijansu vraća osnovnu boju vrste)
            return <Chip key={shown + id} small dot={colour} label={name} accessibilityLabel={`${t('accent')}: ${name}`} on={accent === shown && hue === id} onPress={() => setHue(hue === id ? null : id)} />;
          })}
        </Row>
      )}
    </Swap>
  );
}
