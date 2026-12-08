import React, { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { aromasForGroups, CATEGORIES, Item, LEVELS, optionsFor, PRICES, tr, visibleItems } from '../data/form';
import { defaultGlass, GLASS_BY_ID, wineColour } from '../data/glasses';
import { useT } from '../i18n';
import type { Draft, Wine } from '../logic/types';
import { deletePhoto, takeLabelPhoto, usePhoto } from '../store/photos';
import { accentFor, body, C } from '../theme';
import { Dial } from './Dial';
import { GlassPicker, Pager, PhotoThumb, ScanIcon } from './parts';
import { AccentCtx, Btn, Chip, H, Label, Row, T } from './ui';

type Props = {
  wine: Wine;
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
  onSave: () => string[] | null; // vraća popis polja koja nedostaju
  onChangeWine?: () => void;
  onDelete?: () => void;
  mode: 'new' | 'edit';
  width: number;
  /** Slika spremljene recenzije (u uređivanju) – ne briše se dok se izmjene ne spreme. */
  keepPhoto?: string | null;
};

/** Obrazac recenzije: čaša, kotač kategorija i stavke s ponuđenim odgovorima. */
export function ReviewEditor({ wine, draft, onChange, onSave, onChangeWine, onDelete, mode, width, keepPhoto }: Props) {
  const { t, lang } = useT();
  const [cat, setCat] = useState(0);
  const [info, setInfo] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [priceOpen, setPriceOpen] = useState(false);
  const [missing, setMissing] = useState<string[]>([]);
  const [confirmDel, setConfirmDel] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const photoUri = usePhoto(draft.photo);

  const type = wine.type;
  const items = visibleItems(type, draft.level);
  const filled = (k: string) => (draft.values[k] || []).length > 0;
  const perCat = [0, 1, 2, 3].map((c) => {
    const its = items.filter((i) => i.cat === c);
    return { n: its.length, done: its.filter((i) => filled(i.key)).length };
  });
  const total = items.length + 1;
  const done = items.filter((i) => filled(i.key)).length + (draft.glass ? 1 : 0);
  const colour = wineColour(type, (draft.values.boja || [])[0]);
  const shape = (draft.glass && GLASS_BY_ID[draft.glass]) || defaultGlass(type);
  const accent = accentFor(colour);
  // čaša na početku ima 10 % volumena, ostatak raste s ispunjenim stavkama
  const fill = 0.1 + 0.9 * (total ? done / total : 0);

  const dropPhoto = (id?: string | null) => {
    if (id && id !== keepPhoto) deletePhoto(id);
  };
  const shoot = async (source: 'camera' | 'library') => {
    if (busy) return;
    setBusy(true);
    const res = await takeLabelPhoto(source);
    setBusy(false);
    if (!res) return;
    if ('error' in res) {
      setPhotoMsg(res.error === 'permission' ? t('photoPermission') : t('photoFailed'));
      return;
    }
    dropPhoto(draft.photo);
    onChange({ photo: res.id });
    setPhotoMsg(res.saved ? null : t('photoNotSaved'));
  };
  const removePhoto = () => {
    dropPhoto(draft.photo);
    onChange({ photo: null });
    setPhotoOpen(false);
    setPhotoMsg(null);
  };

  const toggle = (item: Item, id: string) => {
    const cur = draft.values[item.key] || [];
    const next = item.multi ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]) : cur[0] === id ? [] : [id];
    onChange({ values: { ...draft.values, [item.key]: next } });
  };
  const addCustom = (item: Item) => {
    const v = text.trim();
    if (v) onChange({ values: { ...draft.values, [item.key]: [...(draft.values[item.key] || []), 'x:' + v] } });
    setAdding(null);
    setText('');
  };
  const save = () => {
    const miss = onSave();
    setMissing(miss || []);
  };
  const missLabels = missing.map((m) => (m === 'year' ? t('year') : m === 'alcohol' ? t('alcohol') : m === 'price' ? t('price') : t('wineName')));
  const priceLabel = PRICES.find((p) => p.id === draft.price);

  const page = (c: number) => {
    const its = items.filter((i) => i.cat === c);
    return (
      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, gap: 22, alignItems: 'center' }}>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <H size={28}>{tr(CATEGORIES[c], lang)}</H>
          <T size={12} color={C.muted}>{t('filled', { n: perCat[c].done, m: perCat[c].n })} · {t('swipe')}</T>
        </View>
        {its.map((item) => {
          const chosen = draft.values[item.key] || [];
          const groups = (draft.values.grupe || []).filter((g) => !g.startsWith('x:'));
          const opts = item.key === 'arome' ? aromasForGroups(groups, chosen) : optionsFor(item, type);
          const customs = chosen.filter((x) => x.startsWith('x:'));
          return (
            <View key={item.key} style={{ alignItems: 'center', gap: 8, width: '100%' }}>
              <Pressable onPress={() => setInfo(info === item.key ? null : item.key)} accessibilityRole="button" accessibilityState={{ expanded: info === item.key }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 }}>
                <H size={21}>{tr(item.label, lang)}</H>
                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: C.dim, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={[body(600), { fontSize: 11, color: C.muted }]}>?</Text>
                </View>
              </Pressable>
              <T size={11} color={C.muted} style={{ marginTop: -8, letterSpacing: 0.6 }}>{item.multi ? t('moreAnswers') : t('oneAnswer')}</T>
              {item.key === 'arome' ? <T size={12} color={groups.length ? accent : C.dim} center style={{ marginTop: -4 }}>{groups.length ? t('groupsOn') : t('groupsAll')}</T> : null}
              {info === item.key ? (
                <View style={{ maxWidth: 330, backgroundColor: C.panel2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
                  <T size={14} color={C.text2} center>{tr(item.def, lang)}</T>
                </View>
              ) : null}
              <Row wrap center gap={8}>
                {opts.map((op) => <Chip key={op.id} label={op[lang]} on={chosen.includes(op.id)} onPress={() => toggle(item, op.id)} />)}
                {customs.map((cv) => <Chip key={cv} label={cv.slice(2)} on onPress={() => toggle(item, cv)} />)}
                {item.custom && adding !== item.key ? <Chip label={t('ownAnswer')} dashed onPress={() => { setAdding(item.key); setText(''); }} /> : null}
              </Row>
              {adding === item.key ? (
                <Row gap={8} style={{ width: '100%', maxWidth: 340 }}>
                  <TextInput
                    value={text}
                    onChangeText={setText}
                    placeholder={t('ownPlaceholder')}
                    placeholderTextColor={C.dim}
                    autoFocus
                    onSubmitEditing={() => addCustom(item)}
                    style={[body(500), { flex: 1, height: 42, borderRadius: 999, borderWidth: 1, borderColor: C.chipLine, paddingHorizontal: 14, color: C.text, fontSize: 16, backgroundColor: C.panel }]}
                  />
                  <Btn label={t('add')} onPress={() => addCustom(item)} style={{ minHeight: 42 }} />
                </Row>
              ) : null}
            </View>
          );
        })}
        {its.length === 0 ? (
          <View style={{ backgroundColor: C.panel2, borderRadius: 12, padding: 14 }}>
            <T size={14} color={C.muted} center>{t('beginnerEmpty')}</T>
          </View>
        ) : null}
        {c === 3 ? (
          <View style={{ width: '100%', gap: 10, alignItems: 'center' }}>
            <H size={21}>{t('notes')}</H>
            <TextInput
              value={draft.notes}
              onChangeText={(notes) => onChange({ notes })}
              placeholder={t('notesPh')}
              placeholderTextColor={C.dim}
              multiline
              style={[body(400), { width: '100%', minHeight: 96, borderRadius: 14, borderWidth: 1, borderColor: C.chipLine, padding: 12, color: C.text, fontSize: 16, backgroundColor: C.panel, textAlignVertical: 'top' }]}
            />
            <Btn label={mode === 'edit' ? t('saveChanges') : t('saveReview')} onPress={save} style={{ alignSelf: 'stretch', marginTop: 6 }} />
            {missing.length ? <T size={13} color={C.danger} center>{t('missing', { list: missLabels.join(', ') })}</T> : null}
            {onDelete ? <Btn label={confirmDel ? t('confirmDelete') : t('delete')} kind="danger" onPress={() => (confirmDel ? onDelete() : setConfirmDel(true))} style={{ alignSelf: 'stretch' }} /> : null}
          </View>
        ) : null}
      </View>
    );
  };

  const field = (value: string, set: (v: string) => void, w: number, label: string, a11y: string, suffix?: string, bad?: boolean) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <TextInput
        value={value}
        onChangeText={set}
        placeholder={label}
        placeholderTextColor={C.dim}
        keyboardType="decimal-pad"
        accessibilityLabel={a11y}
        style={[body(700), { width: w, height: 34, borderBottomWidth: 1, borderColor: bad ? C.danger : accent, color: accent, fontSize: 15, textAlign: 'center', padding: 0 }]}
      />
      {suffix ? <T size={13} color={C.muted}>{suffix}</T> : null}
    </View>
  );

  return (
    <AccentCtx.Provider value={accent}>
      <View style={{ paddingHorizontal: 20, paddingTop: 14, flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Label>{mode === 'edit' ? t('edit').toUpperCase() : t('newReview').toUpperCase()}</Label>
          <H size={28} style={{ marginTop: 4 }}>{wine.name}</H>
          <T size={13} color={C.muted}>{wine.sort} · {wine.producer}</T>
          {onChangeWine ? (
            <Pressable onPress={onChangeWine} accessibilityRole="button" style={{ minHeight: 28, justifyContent: 'center' }}>
              <T size={12} color={accent} w={600}>{t('changeWine')}</T>
            </Pressable>
          ) : null}
        </View>
        <View style={{ alignItems: 'center', gap: 2, width: 58 }}>
          <Pressable
            onPress={() => (draft.photo ? setPhotoOpen(!photoOpen) : shoot('camera'))}
            accessibilityRole="button"
            accessibilityLabel={draft.photo ? t('labelPhoto') : t('scanLabel')}
            accessibilityState={{ expanded: photoOpen, busy }}
            style={({ pressed }) => ({ width: 52, height: 64, borderRadius: 12, borderWidth: 1, borderColor: draft.photo ? accent : C.chipLine, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed || busy ? 0.6 : 1, overflow: 'hidden' })}
          >
            {draft.photo ? (
              <PhotoThumb id={draft.photo} width={50} height={62} radius={11} />
            ) : (
              <>
                <ScanIcon size={26} color={accent} />
                <Text style={[body(700), { fontSize: 8.5, letterSpacing: 1.1, color: C.muted }]}>{t('labelPhoto').toUpperCase()}</Text>
              </>
            )}
          </Pressable>
          {!draft.photo ? (
            <Pressable onPress={() => shoot('library')} accessibilityRole="button" accessibilityLabel={t('fromGallery')} style={{ minHeight: 24, justifyContent: 'center' }}>
              <Text style={[body(600), { fontSize: 10, color: C.muted, textDecorationLine: 'underline' }]}>{t('fromGallery').toLowerCase()}</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={{ gap: 8, alignItems: 'flex-end' }}>
          <Btn label={t('save')} onPress={save} style={{ minHeight: 40, paddingHorizontal: 16 }} />
          <Pressable onPress={() => onChange({ public: !draft.public })} accessibilityRole="switch" accessibilityState={{ checked: draft.public }} style={{ minHeight: 32, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: C.chipLine, justifyContent: 'center' }}>
            <Text style={[body(600), { fontSize: 12, color: C.muted }]}>{draft.public ? t('public') : t('private')}</Text>
          </Pressable>
        </View>
      </View>

      {photoOpen && draft.photo ? (
        <View style={{ marginHorizontal: 20, marginTop: 10, padding: 10, borderRadius: 16, backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, alignItems: 'center', gap: 10 }}>
          {photoUri ? <Image source={{ uri: photoUri }} style={{ width: '100%', height: 260, borderRadius: 10 }} resizeMode="contain" accessibilityLabel={t('labelPhoto')} /> : null}
          <Row wrap center gap={8}>
            <Chip small label={t('retake')} onPress={() => shoot('camera')} />
            <Chip small label={t('fromGallery')} onPress={() => shoot('library')} />
            <Chip small label={t('removePhoto')} onPress={removePhoto} />
          </Row>
        </View>
      ) : null}
      {photoMsg ? <T size={12} color={C.danger} style={{ paddingHorizontal: 20, paddingTop: 6 }}>{photoMsg}</T> : null}

      <Row wrap gap={14} style={{ paddingHorizontal: 20, paddingTop: 10 }}>
        <Row gap={6}><T size={12} color={C.muted}>{t('year')}</T>{field(draft.year, (year) => onChange({ year: year.replace(/[^0-9]/g, '').slice(0, 4) }), 56, '2024', t('year'), undefined, missing.includes('year'))}</Row>
        <Row gap={6}><T size={12} color={C.muted}>{t('alcohol')}</T>{field(draft.alcohol, (alcohol) => onChange({ alcohol: alcohol.replace(/[^0-9.,]/g, '').slice(0, 4) }), 46, '12,5', t('alcohol'), '%', missing.includes('alcohol'))}</Row>
        <Pressable onPress={() => setPriceOpen(!priceOpen)} accessibilityRole="button" accessibilityState={{ expanded: priceOpen }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34 }}>
          <T size={12} color={C.muted}>{t('price')}</T>
          <Text style={[body(700), { fontSize: 15, color: missing.includes('price') ? C.danger : accent, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: accent }]}>{priceLabel ? priceLabel[lang] : t('choosePrice')} ▾</Text>
        </Pressable>
      </Row>
      {priceOpen ? (
        <Row wrap gap={6} style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          {PRICES.map((p) => <Chip key={p.id} small label={p[lang]} on={draft.price === p.id} onPress={() => { onChange({ price: draft.price === p.id ? '' : p.id }); setPriceOpen(false); }} />)}
        </Row>
      ) : null}
      {missing.length ? <T size={12} color={C.danger} style={{ paddingHorizontal: 20, paddingTop: 6 }}>{t('missing', { list: missLabels.join(', ') })}</T> : null}

      <Row gap={18} center style={{ paddingHorizontal: 20, paddingTop: 8 }}>
        {LEVELS.map((lv, i) => {
          const on = draft.level === i + 1;
          return (
            <Pressable key={i} onPress={() => onChange({ level: (i + 1) as 1 | 2 | 3 })} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ minHeight: 36, justifyContent: 'center', borderBottomWidth: 2, borderColor: on ? accent : 'transparent' }}>
              <Text style={[body(600), { fontSize: 13, color: on ? C.text : C.muted }]}>{tr(lv, lang)}</Text>
            </Pressable>
          );
        })}
      </Row>

      <GlassPicker value={draft.glass} onPick={(glass) => onChange({ glass })} lang={lang} title={t('glass').toUpperCase()} placeholder={t('chooseGlass')} width={width} />

      <Dial
        labels={CATEGORIES.map((c) => tr(c, lang))}
        active={cat}
        progress={perCat.map((p) => (p.n ? p.done / p.n : 0))}
        onPick={setCat}
        glass={shape}
        colour={colour}
        level={fill}
        accent={accent}
        sparkling={type === 'pjenusavo'}
      />

      <View style={{ borderTopWidth: 1, borderColor: C.line }}>
        <Pager width={width} index={cat} onIndex={setCat} pages={[0, 1, 2, 3].map(page)} />
      </View>
    </AccentCtx.Provider>
  );
}
