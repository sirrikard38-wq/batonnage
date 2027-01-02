import { useNavigation } from 'expo-router';
import React, { memo, useState } from 'react';
import { View } from 'react-native';
import { tr } from '../data/form';
import { PartId, PARTS, TIPS } from '../data/savjeti';
import { Key, useT } from '../i18n';
import { pageBack } from '../logic/nav';
import { startTour } from '../logic/vodic';
import { C } from '../theme';
import { Btn, Chip, H, Hint, Row, T } from './ui';

const NAME: Record<PartId, Key> = { analiza: 'tabReview', trazi: 'tabSearch', podrum: 'tabCellar' };

/** Kategorija „Vodič” u Vinskoj akademiji: pokreće vodič kroz cijelu aplikaciju ili jedan njezin dio, a ispod su i svi savjeti. */
export const GuidePage = memo(function GuidePage({ next, onNext }: { next: string; onNext: () => void }) {
  const { t, lang, zn } = useT();
  const nav = useNavigation();
  const [no, setNo] = useState(false);
  const go = (part?: PartId) => {
    // Vodič kreće s kartica. Iznad stranice vina ili analize koja se uređuje ne kreće: nespremljeno bi se izgubilo.
    const under = (nav.getState()?.routes || []).slice(0, -1);
    if (under.length > 1 || (under[0] && under[0].name !== '(tabs)')) return setNo(true);
    if (pageBack()) startTour(part);
  };
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 6, gap: 16 }}>
      <H size={34}>{t('guide')}</H>
      <T size={15} color={C.text2}>{t('guideIntro')}</T>
      {no ? <Hint size={13}>{t('guideFrom')}</Hint> : <Btn label={t('guideAll')} onPress={() => go()} />}
      {PARTS.map((p) => (
        <View key={p.id} style={{ gap: 10, paddingTop: 14, borderTopWidth: 1, borderColor: C.line }}>
          <Row gap={12} style={{ justifyContent: 'space-between' }}>
            <H size={22}>{t(NAME[p.id])}</H>
            {no ? null : <Chip small label={t('guideShow')} accessibilityLabel={`${t(NAME[p.id])}: ${t('guideShow')}`} onPress={() => go(p.id)} />}
          </Row>
          {TIPS.filter((x) => p.places.includes(x.place) && x.read !== null).map((x) => (
            <T key={x.id} size={14} color={C.text2} style={{ lineHeight: 21 }}>{tr(x.read || x.text, lang)}</T>
          ))}
        </View>
      ))}
      <Chip label={zn ? `${next} ${t('schoolNext')}` : `${t('schoolNext')}: ${next} →`} onPress={onNext} />
      <View style={{ height: 8 }} />
    </View>
  );
});
