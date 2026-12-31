import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { type Key, useT } from '../i18n';
import { useK } from '../textScale';
import { C, head } from '../theme';
import { type Cork, type CorkId, corkRatio, pickCork, startCork } from './bg/cep';
import { Text } from './Txt';
import { Btn, H, Hint, Row, T, useFills, useLines, usePal } from './ui';

// Prozor za spremanje analize: ocjena vina vadičepom ili čepom (pri svakom otvaranju nasumično jedan od sedam, bg/cep.ts), pa
// „Javno” ili „Privatno”. Ocjena živi ovdje, da se dok prst vuče ne slaže iznova cijela analiza.

const HOW: Record<CorkId, Key> = { krilati: 'rateKrilati', konobarski: 'rateKonobarski', dugi: 'rateDugi', pet: 'ratePet', pjenusac: 'ratePjenusac', pera: 'ratePera', spirala: 'rateSpirala' };
/** Ocjena kako se prikazuje: uvijek dvije decimale (npr. 3,58). */
const fmtRating = (v: number) => v.toFixed(2).replace('.', ',');

function RateCork({ wine, panel, value, onChange }: { wine: string; panel: string; value: number | null; onChange: (v: number) => void }) {
  const { t } = useT();
  const k = useK();
  const pal = usePal();
  const win = useWindowDimensions();
  const [id] = useState(pickCork);
  const [first] = useState(value);
  const host = useRef<HTMLCanvasElement | null>(null);
  const cork = useRef<Cork | null>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });
  const look = useRef({ panel, wine, k });
  useLayoutEffect(() => {
    look.current = { panel, wine, k };
    cork.current?.look(look.current);
  }, [panel, wine, k]);
  useLayoutEffect(() => {
    if (!host.current) return;
    const c = startCork(host.current, id, first, look.current, (v) => change.current(v));
    cork.current = c;
    return () => {
      cork.current = null;
      c.stop();
    };
  }, [id, first]);
  const now = value === null ? '–' : fmtRating(value);
  // (na niskom zaslonu slika je manja, da prozor što prije stane)
  const width = Math.min(300, Math.max(190, win.height * 0.35) / Math.max(0.8, corkRatio(id)));
  return (
    <View style={{ alignItems: 'center', gap: 10 }} {...({ dataSet: { noswipe: '1' } } as object)}>
      <Hint size={12}>{t(HOW[id])}</Hint>
      <Text style={[head, { fontSize: 40, lineHeight: 46, color: pal.text }]}>{now}</Text>
      <View style={{ width, maxWidth: '100%', aspectRatio: 1 / corkRatio(id) }}>
        {React.createElement('canvas', {
          ref: host,
          'data-cep': id,
          role: 'slider',
          tabIndex: 0,
          'aria-label': t('ratingAvg'),
          'aria-valuemin': 0,
          'aria-valuemax': 5,
          'aria-valuenow': value ?? 0,
          'aria-valuetext': now,
          style: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', WebkitTapHighlightColor: 'transparent' }
        })}
      </View>
    </View>
  );
}

export function RateWindow({ visible, wine, first, onClose, onSave }: { visible: boolean; wine: string; first: number | null; onClose: () => void; onSave: (pub: boolean, rating: number) => void }) {
  const { t } = useT();
  const fills = useFills();
  const lines = useLines();
  // u uređivanju kreće od spremljene ocjene (starije su imale tri decimale); zatvaranje prozora je ne briše
  const [rating, setRating] = useState<number | null>(first === null ? null : Math.round(first * 100) / 100);
  const save = (pub: boolean) => rating !== null && onSave(pub, rating);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityLabel={t('cancel')} style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.74)' }}>
        {/* prozor viši od zaslona (uzak ili položen mobitel) lista se; inače stoji u sredini */}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Pressable onPress={() => undefined} accessibilityRole="none" style={{ width: '100%', maxWidth: 360, backgroundColor: fills.solid(), borderRadius: 22, borderWidth: 1, borderColor: lines.box, padding: 22, gap: 16 }}>
            <H size={24} center>{t('ratePrompt')}</H>
            <RateCork wine={wine} panel={fills.solid()} value={rating} onChange={setRating} />
            <T size={13} color={C.muted} center>{t('savePrompt')}</T>
            <Row gap={10}>
              <Btn label={t('public')} onPress={() => save(true)} disabled={rating === null} style={{ flex: 1 }} />
              <Btn label={t('private')} onPress={() => save(false)} disabled={rating === null} style={{ flex: 1 }} />
            </Row>
            <Hint size={12}>{t('privacyHint')}</Hint>
            <Btn label={t('cancel')} kind="ghost" onPress={onClose} />
          </Pressable>
        </ScrollView>
      </Pressable>
    </Modal>
  );
}
