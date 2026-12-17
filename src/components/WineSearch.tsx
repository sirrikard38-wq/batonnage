import React, { useEffect, useMemo, useRef } from 'react';
import { Platform, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Key, useT } from '../i18n';
import { currency } from '../logic/money';
import { FIELD_KEYS, FIELD_KIND, FieldKey, hasFields, WineFields } from '../logic/wineFilter';
import { useApp } from '../store';
import { C } from '../theme';
import { FieldChip, Label, usePal } from './ui';

// Tražilica vina: osam polja, po dva u retku (Naziv, Sorta, Vrsta, Vinarija, Berba, Postotak alkohola, Ocjena,
// Cijena). Polja izgledaju kao odgovori u analizi – upisano polje zasvijetli – a traži se samo po ispunjenima.
// Iznad polja: povećalo i gumb koji poništi cijelu tražilicu.

/** Povećalo (isti crtež kao ikona kartice Traži, veće). */
export function SearchIcon({ size = 28, color = C.gold }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={1.6} fill="none" />
      <Path d="M20 20l-3.5-3.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** Poništavanje tražilice: kružna strelica unatrag. */
export function ResetIcon({ size = 26, color = C.text }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4.24 13.22 A7.8 7.8 0 1 0 6.49 6.89 L4.23 9.15" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M4.23 4.6 V9.15 H8.8" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

const HALF = (Platform.OS === 'web' ? { width: 'calc(50% - 4px)' } : { width: '48.7%' }) as object;
const LABEL: Record<FieldKey, Key> = { name: 'fName', sort: 'fSort', type: 'fType', producer: 'fProducer', year: 'fYear', alc: 'fAlc', rating: 'fRating', price: 'fPrice' };
const MAX: Record<FieldKey, number> = { name: 60, sort: 40, type: 20, producer: 40, year: 4, alc: 5, rating: 4, price: 8 };

type Props = {
  fields: WineFields;
  onChange: (f: WineFields) => void;
  onReset: () => void;
  /** Ima li se što poništiti (zadano: je li ijedno polje ispunjeno). */
  canReset?: boolean;
};

export const WineSearch = React.memo(function WineSearch({ fields, onChange, onReset, canReset }: Props) {
  const { t } = useT();
  const pal = usePal();
  // (cijena se upisuje u odabranoj valuti: natpis prati promjenu valute)
  useApp((s) => s.currency);
  const cur = useRef(fields);
  const change = useRef(onChange);
  useEffect(() => {
    cur.current = fields;
    change.current = onChange;
  });
  // jedna stalna funkcija po polju: upis u jedno polje ne crta iznova ostalih sedam
  const setters = useMemo(() => {
    const out = {} as Record<FieldKey, (v: string) => void>;
    FIELD_KEYS.forEach((k) => {
      out[k] = (v: string) => change.current({ ...cur.current, [k]: v });
    });
    return out;
  }, []);
  const dirty = canReset ?? hasFields(fields);
  const caption = (k: FieldKey) => (k === 'rating' ? t('fRatingFrom') : k === 'price' ? `${t('fPriceTo')} (${currency().sym})` : undefined);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <SearchIcon size={28} color={pal.selText} />
          <Label>{t('searchBy').toUpperCase()}</Label>
        </View>
        <Pressable
          onPress={onReset}
          disabled={!dirty}
          accessibilityRole="button"
          accessibilityLabel={t('searchReset')}
          accessibilityState={{ disabled: !dirty }}
          style={({ pressed }) => ({ width: 44, height: 44, marginRight: -8, alignItems: 'center', justifyContent: 'center', opacity: !dirty ? 0.35 : pressed ? 0.6 : 1 })}
        >
          <ResetIcon size={26} color={dirty ? pal.selText : C.muted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {FIELD_KEYS.map((k) => (
          <FieldChip key={k} label={t(LABEL[k])} caption={caption(k)} value={fields[k]} onChangeText={setters[k]} kind={FIELD_KIND[k]} maxLength={MAX[k]} style={HALF} />
        ))}
      </View>
    </View>
  );
});
