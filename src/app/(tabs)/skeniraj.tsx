import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScanIcon } from '../../components/parts';
import { Btn, Chip, H, Row, T } from '../../components/ui';
import { WineList } from '../../components/WineList';
import { BatonScroll } from '../../components/BatonScroll';
import { useT } from '../../i18n';
import type { Wine } from '../../logic/types';
import { allReviews, allWines, useApp } from '../../store';
import { takeLabelPhoto, usePhoto } from '../../store/photos';
import { C } from '../../theme';

/** Skeniraj: slikaj etiketu pa odaberi vino (slika ide u novu recenziju) – ili samo pronađi vino po nazivu. */
export default function ScanTab() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const myReviews = useApp((s) => s.myReviews);
  const scanPhoto = useApp((s) => s.scanPhoto);
  const setScanPhoto = useApp((s) => s.setScanPhoto);
  const startReview = useApp((s) => s.startReview);
  const startNewReview = useApp((s) => s.startNewReview);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const uri = usePhoto(scanPhoto);

  const shoot = async (source: 'camera' | 'library') => {
    if (busy) return;
    setBusy(true);
    const res = await takeLabelPhoto(source, () => setMsg(t('photoChecking')));
    setBusy(false);
    if (!res) return;
    if ('error' in res) {
      setMsg(res.error === 'permission' ? t('photoPermission') : res.error === 'dark' ? t('photoDark') : res.error === 'bright' ? t('photoBright') : res.error === 'blurry' ? t('photoBlurry') : res.error === 'nobottle' ? t('photoNoBottle') : res.error === 'nsfw' ? t('photoNsfw') : t('photoFailed'));
      return;
    }
    setScanPhoto(res.id);
    setMsg(res.saved ? null : t('photoNotSaved'));
  };
  const pick = (w: Wine) => {
    if (scanPhoto) {
      startReview(w.id, scanPhoto);
      setMsg(null);
      router.navigate({ pathname: '/', params: { w: w.id } });
    } else {
      router.push({ pathname: '/vino/[id]', params: { id: w.id } });
    }
  };

  return (
    <BatonScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      <H size={34}>{t('scanTitle')}</H>
      {scanPhoto ? (
        <View style={{ flexDirection: 'row', gap: 14, padding: 12, borderRadius: 18, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, alignItems: 'center' }}>
          {uri ? (
            <Image source={{ uri }} style={{ width: 84, height: 112, borderRadius: 10, backgroundColor: C.panel2 }} resizeMode="cover" accessibilityLabel={t('labelPhoto')} />
          ) : (
            <View style={{ width: 84, height: 112, borderRadius: 10, backgroundColor: C.panel2 }} />
          )}
          <View style={{ flex: 1, gap: 6 }}>
            <H size={22}>{t('whichWine')}</H>
            <T size={13} color={C.muted}>{t('whichWineHint')}</T>
            <Row wrap gap={6}>
              <Chip small label={t('retake')} onPress={() => shoot('camera')} />
              <Chip small label={t('removePhoto')} onPress={() => { setScanPhoto(null); setMsg(null); }} />
            </Row>
          </View>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Pressable
            onPress={() => shoot('camera')}
            accessibilityRole="button"
            accessibilityLabel={t('scanLabel')}
            accessibilityState={{ busy }}
            style={({ pressed }) => ({ height: 156, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.gold, backgroundColor: pressed ? C.panel2 : C.panel, alignItems: 'center', justifyContent: 'center', gap: 10, opacity: busy ? 0.6 : 1 })}
          >
            <ScanIcon size={46} color={C.gold} />
            <T size={17} w={700} color={C.gold}>{t('scanLabel')}</T>
          </Pressable>
          <Pressable onPress={() => shoot('library')} accessibilityRole="button" accessibilityLabel={t('fromGallery')} style={{ alignSelf: 'center', minHeight: 32, justifyContent: 'center', paddingHorizontal: 8 }}>
            <T size={13} color={C.muted} style={{ textDecorationLine: 'underline' }}>{t('fromGallery')}</T>
          </Pressable>
          <T size={13} color={C.muted}>{t('scanHint')}</T>
        </View>
      )}
      {msg ? <T size={12} color={C.danger}>{msg}</T> : null}
      <WineList wines={allWines(myWines, catalog)} reviews={allReviews(myReviews)} q={q} onQ={setQ} onPick={pick} />
      <View style={{ gap: 8, alignItems: 'center', paddingTop: 6 }}>
        <T size={13} color={C.muted}>{t('notFound')}</T>
        <Btn label={t('addWine')} kind="ghost" celebrate onPress={() => { startNewReview(scanPhoto, q); setMsg(null); router.navigate('/'); }} />
      </View>
    </BatonScroll>
  );
}
