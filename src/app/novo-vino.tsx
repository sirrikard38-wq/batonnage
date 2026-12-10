import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColourFade } from '../components/useColourFade';
import { Btn, Chip, H, Label, Row, T, Tone } from '../components/ui';
import { WINE_TYPES, WineType } from '../data/form';
import { wineColour } from '../data/glasses';
import { useT } from '../i18n';
import { findBlockedIn } from '../logic/moderation';
import { useApp } from '../store';
import { body, C } from '../theme';

export default function NewWine() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ name?: string; scan?: string }>();
  const addWine = useApp((s) => s.addWine);
  const startReview = useApp((s) => s.startReview);
  const scanPhoto = useApp((s) => s.scanPhoto);
  const [f, setF] = useState({ name: params.name || '', producer: '', sort: '', region: '' });
  const [type, setType] = useState<WineType>('bijelo');
  const [err, setErr] = useState<string[]>([]);
  const [wordErr, setWordErr] = useState<string | null>(null);

  const fields: [keyof typeof f, string][] = [['name', t('wineName')], ['producer', t('producer')], ['sort', t('sort')], ['region', t('region')]];
  const submit = () => {
    const miss = fields.filter(([k]) => !f[k].trim()).map(([, l]) => l);
    setErr(miss);
    if (miss.length) return;
    // prostote i govor mržnje se ne spremaju
    const blocked = findBlockedIn(f.name, f.producer, f.sort, f.region);
    setWordErr(blocked ? t('badWords', { w: blocked }) : null);
    if (blocked) return;
    const id = addWine({ name: f.name.trim(), producer: f.producer.trim(), sort: f.sort.trim(), region: f.region.trim(), type });
    // vino dodano iz Skeniraj: slika etikete ide u njegovu prvu recenziju
    startReview(id, params.scan && scanPhoto ? scanPhoto : undefined);
    router.dismissTo({ pathname: '/', params: { w: id } });
  };

  // odabrana vrsta oboji ekran bojom vina (kao recenzija), uz glatki prijelaz
  const colour = useColourFade(wineColour(type));
  const field = ([k, label]: [keyof typeof f, string]) => (
    <View key={k} style={{ gap: 6, flexGrow: 1, flexBasis: 150 }}>
      <T size={12} color={C.muted} w={600}>{label}</T>
      <TextInput
        value={f[k]}
        onChangeText={(v) => setF({ ...f, [k]: v })}
        accessibilityLabel={label}
        maxLength={k === 'name' ? 60 : 80}
        placeholderTextColor={C.dim}
        style={[body(500), { height: 46, borderRadius: 12, borderWidth: 1, borderColor: err.includes(label) ? C.danger : C.chipLine, paddingHorizontal: 14, color: C.text, fontSize: 16, backgroundColor: C.panel }]}
      />
    </View>
  );

  return (
    <Tone wine={colour} d={1}>
      {/* sve na sredini zaslona (po visini i širini) */}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 40, gap: 18 }}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Label>{t('newReview').toUpperCase()}</Label>
          <H size={32} center>{t('newWine')}</H>
        </View>
        {/* naziv i proizvođač u prvom redu, sorta i podrijetlo u drugom (kad nema mjesta, polje prelazi u novi red) */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{fields.slice(0, 2).map(field)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{fields.slice(2).map(field)}</View>
        <View style={{ gap: 8, alignItems: 'center' }}>
          <T size={12} color={C.muted} w={600}>{t('wineType')}</T>
          <Row wrap center gap={8}>
            {WINE_TYPES.map((w) => <Chip key={w.id} label={w[lang]} on={type === w.id} onPress={() => setType(w.id as WineType)} />)}
          </Row>
        </View>
        {err.length ? <T size={13} color={C.danger} center>{t('needField', { f: err.join(', ') })}</T> : null}
        {wordErr ? <T size={13} color={C.danger} center>{wordErr}</T> : null}
        {/* oba gumba kratka i jednake širine, na sredini */}
        <View style={{ alignSelf: 'center', alignItems: 'stretch', gap: 10 }}>
          <Btn label={t('continue')} onPress={submit} style={{ paddingHorizontal: 28 }} />
          <Btn label={t('cancel')} kind="ghost" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ paddingHorizontal: 28 }} />
        </View>
      </ScrollView>
    </Tone>
  );
}
