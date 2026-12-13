import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { AROMA_SUBS, aromasForGroups, CATEGORIES, Item, LEVELS, optionsFor, PRICES, tr, visibleItems } from '../data/form';
import { defaultGlass, GLASS_BY_ID, wineColour } from '../data/glasses';
import { router } from 'expo-router';
import { lessonForItem } from '../data/skola';
import { useT } from '../i18n';
import type { Draft, Wine } from '../logic/types';
import { validateDraft } from '../store';
import { deletePhoto, takeLabelPhoto, usePhoto } from '../store/photos';
import { body, C, paletteFor } from '../theme';
import { Dial } from './Dial';
import { findBlocked, findBlockedIn } from '../logic/moderation';
import { fullImage, PhotoViewer } from './PhotoViewer';
import { readLabel } from '../logic/labelRead';
import { Pour } from './Pour';
import { useColourFade } from './useColourFade';
import { Wheel, WHEEL_ITEM_H, WheelItem } from './Wheel';
import { GlassPicker, makePosChannel, Pager, PhotoThumb, ScanIcon } from './parts';
import { Btn, Chip, LiquidView, H, Row, T, Tone } from './ui';

// kotačići: berba od ove godine (najranije 2026.) do 2000., alkohol 11–15 % u koracima od 0,5 % (kao na etiketi),
// cijena do 60–100 €; na dnu svakog je „Unesi sam” za upis tipkovnicom
const MAX_YEAR = Math.max(2026, new Date().getFullYear());
const OWN = '__own';
const YEARS: WheelItem[] = Array.from({ length: MAX_YEAR - 2000 + 1 }, (_, k) => ({ value: String(MAX_YEAR - k), label: String(MAX_YEAR - k) }));
const ALCOHOLS: WheelItem[] = Array.from({ length: 9 }, (_, k) => {
  const v = (11 + k * 0.5).toFixed(1).replace('.', ',');
  return { value: v, label: v };
});
const WHEEL_PRICES = PRICES.slice(0, 5);
const num = (s: string) => parseFloat(s.replace(',', '.'));
const fmtNum = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
/** Raspon cijene za upisani iznos (za medijan i tražilicu). */
const priceRange = (eur: number) => (eur <= 10 ? 'p0' : eur <= 20 ? 'p1' : eur <= 35 ? 'p2' : eur <= 60 ? 'p3' : eur <= 100 ? 'p4' : 'p5');

type Props = {
  wine: Wine;
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
  /** Spremi s odabranom vidljivošću; vraća popis polja koja nedostaju. */
  onSave: (pub: boolean) => string[] | null;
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
  const [missing, setMissing] = useState<string[]>([]);
  const [confirmDel, setConfirmDel] = useState(false);
  const [viewer, setViewer] = useState<{ uri: string; fallback?: string; caption?: string } | null>(null);
  const [labelMsg, setLabelMsg] = useState<string | null>(null);
  // najnoviji nacrt (čitanje etikete završi nakon što se nacrt možda već promijenio)
  const draftRef = useRef(draft);
  useEffect(() => {
    draftRef.current = draft;
  });
  const [openWheel, setOpenWheel] = useState<string | null>(null);
  const [pos] = useState(makePosChannel);
  const [customFor, setCustomFor] = useState<string | null>(null);
  const [customText, setCustomText] = useState('');
  const [customErr, setCustomErr] = useState<string | null>(null);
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
  // nova boja vina se glatko pretopi iz trenutne (ne upali se odjednom)
  const colour = useColourFade(wineColour(type, (draft.values.boja || [])[0]));
  const shape = (draft.glass && GLASS_BY_ID[draft.glass]) || defaultGlass(type);
  // boje uz ovo vino: slova jača što su dalje od kotača (d), odabrano jednake boje
  const P = (d: number) => paletteFor(colour, d);
  const pHead = P(1);
  const pFields = P(0.8);
  const pLevels = P(0.6);
  const itemD = (i: number) => Math.min(1, 0.3 + 0.15 * i);
  // čaša na početku ima 10 % volumena, ostatak raste s ispunjenim stavkama
  const fill = 0.1 + 0.9 * (total ? done / total : 0);

  const dropPhoto = (id?: string | null) => {
    if (id && id !== keepPhoto) deletePhoto(id);
  };
  const shoot = async (source: 'camera' | 'library') => {
    if (busy) return;
    setBusy(true);
    const res = await takeLabelPhoto(source, () => setPhotoMsg(t('photoChecking')));
    setBusy(false);
    if (!res) return;
    if ('error' in res) {
      setPhotoMsg(res.error === 'permission' ? t('photoPermission') : res.error === 'dark' ? t('photoDark') : res.error === 'bright' ? t('photoBright') : res.error === 'blurry' ? t('photoBlurry') : res.error === 'nobottle' ? t('photoNoBottle') : res.error === 'nsfw' ? t('photoNsfw') : t('photoFailed'));
      return;
    }
    dropPhoto(draft.photo);
    onChange({ photo: res.id });
    setPhotoMsg(res.saved ? null : t('photoNotSaved'));
    // s etikete se pročitaju berba, alkohol i sorta i upišu tamo gdje još ništa nije upisano
    setLabelMsg(t('labelReading'));
    const info = await readLabel(res.data);
    const d = draftRef.current;
    const patch: Partial<Draft> = {};
    if (info.year && !d.year) patch.year = info.year;
    if (info.alcohol && !d.alcohol) patch.alcohol = info.alcohol;
    if (info.sort && !wine.sort && !d.sort) patch.sort = info.sort;
    if (Object.keys(patch).length) onChange(patch);
    const found = [patch.sort, patch.year, patch.alcohol ? patch.alcohol + ' %' : ''].filter(Boolean).join(' · ');
    setLabelMsg(found ? t('labelRead', { v: found }) : null);
    if (found) setTimeout(() => setLabelMsg(null), 4000);
  };
  const removePhoto = () => {
    dropPhoto(draft.photo);
    onChange({ photo: null });
    setPhotoMsg(null);
  };

  const toggle = (item: Item, id: string) => {
    const cur = draft.values[item.key] || [];
    const next = item.multi ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]) : cur[0] === id ? [] : [id];
    onChange({ values: { ...draft.values, [item.key]: next } });
  };
  const addCustom = (item: Item) => {
    const v = text.trim();
    const blocked = findBlocked(v);
    setWordErr(blocked ? t('badWords', { w: blocked }) : null);
    if (blocked) return;
    const cur = draft.values[item.key] || [];
    const id = 'x:' + v;
    // isti vlastiti odgovor dvaput se ne dodaje; kod „jednog odgovora” vlastiti odgovor zamjenjuje odabrani
    if (v && !cur.includes(id)) onChange({ values: { ...draft.values, [item.key]: item.multi ? [...cur, id] : [id] } });
    setAdding(null);
    setText('');
  };
  // Spremi: prvo provjera obaveznih polja, pa prozor „Javno ili Privatno”
  const [ask, setAsk] = useState(false);
  // brojke uz razine: koliko stavki ima svaka razina (pojave se na dodir, ~3 s, pa nestanu)
  const [countsFade] = useState(() => new Animated.Value(0));
  const countsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (countsTimer.current) clearTimeout(countsTimer.current);
  }, []);
  // svaki dodir: brojke se pojave i ostanu potpuno vidljive 2 s, pa glatko nestanu
  const flashCounts = () => {
    if (countsTimer.current) clearTimeout(countsTimer.current);
    countsFade.stopAnimation();
    Animated.timing(countsFade, { toValue: 1, duration: 250, useNativeDriver: false }).start();
    countsTimer.current = setTimeout(() => {
      Animated.timing(countsFade, { toValue: 0, duration: 500, useNativeDriver: false }).start();
    }, 250 + 2000);
  };
  // zabranjene riječi (prostote, mržnja) u bilješkama ili vlastitim odgovorima: ne sprema se
  const [wordErr, setWordErr] = useState<string | null>(null);
  const save = () => {
    const blocked = findBlockedIn(draft.notes, ...Object.values(draft.values).flat().filter((v) => v.startsWith('x:')).map((v) => v.slice(2)));
    setWordErr(blocked ? t('badWords', { w: blocked }) : null);
    if (blocked) return;
    const bad = validateDraft(draft);
    const miss = bad && !bad.ok ? bad.missing.filter((m) => m !== 'wine') : [];
    setMissing(miss);
    if (!miss.length) setAsk(true);
  };
  const finish = (pub: boolean) => {
    setAsk(false);
    const miss = onSave(pub);
    setMissing(miss || []);
  };
  const missLabels = missing.map((m) => (m === 'year' ? t('year') : m === 'alcohol' ? t('alcohol') : m === 'price' ? t('price') : t('wineName')));
  // kotačići za berbu, alkohol i cijenu (vrijednost se računa tek kad se kotač zavrti ili dodirne)
  const own: WheelItem = { value: OWN, label: t('ownEntry'), small: true };
  const yearItems = [...YEARS, own];
  const alcItems = [...ALCOHOLS, own];
  const priceItems: WheelItem[] = [...WHEEL_PRICES.map((p) => ({ value: p.id, label: p[lang] })), own];
  const yIn = YEARS.findIndex((y) => y.value === draft.year);
  const yOwn = yIn < 0 && /^\d{4}$/.test(draft.year);
  const aNum = num(draft.alcohol);
  const aIn = aNum >= 11 && aNum <= 15 && Number.isInteger(aNum * 2) ? Math.round((aNum - 11) * 2) : -1;
  const aOwn = aIn < 0 && aNum >= 3 && aNum <= 25;
  const pIn = draft.priceExact ? -1 : WHEEL_PRICES.findIndex((p) => p.id === draft.price);
  const pOwn = !!draft.priceExact || draft.price === 'p5';
  const closeWheel = () => {
    setOpenWheel(null);
    setCustomFor(null);
    setCustomErr(null);
  };
  const startCustom = (key: string, current: string) => {
    setCustomFor(key);
    setCustomText(current);
    setCustomErr(null);
  };
  const wheels = [
    {
      key: 'year', title: t('year'), items: yearItems, start: 0, width: 64,
      index: yIn >= 0 ? yIn : yOwn ? YEARS.length : -1,
      shown: yIn >= 0 || yOwn ? draft.year : '',
      ph: '1995', kb: 'number-pad' as const,
      pick: (i: number) => (i === YEARS.length ? startCustom('year', yOwn ? draft.year : '') : (onChange({ year: YEARS[i].value }), setCustomFor(null))),
      commit: (v: string) => {
        // samo četiri znamenke (ne prihvaća npr. „2020abc” ili „1999,5”)
        const y = /^\s*\d{4}\s*$/.test(v) ? parseInt(v, 10) : NaN;
        if (!(y >= 1900 && y <= MAX_YEAR)) return t('badYear', { max: MAX_YEAR });
        onChange({ year: String(y) });
        return null;
      }
    },
    {
      key: 'alcohol', title: t('alcohol'), items: alcItems, start: 0, width: 64,
      index: aIn >= 0 ? aIn : aOwn ? ALCOHOLS.length : -1,
      shown: aIn >= 0 ? ALCOHOLS[aIn].label + ' %' : aOwn ? fmtNum(aNum) + ' %' : '',
      ph: '16,5', kb: 'decimal-pad' as const,
      pick: (i: number) => (i === ALCOHOLS.length ? startCustom('alcohol', aOwn ? fmtNum(aNum) : '') : (onChange({ alcohol: ALCOHOLS[i].value }), setCustomFor(null))),
      commit: (v: string) => {
        const n = /^\s*\d{1,2}([.,]\d{1,2})?\s*$/.test(v) ? num(v.trim()) : NaN;
        if (!(n >= 3 && n <= 25)) return t('badAlcohol');
        onChange({ alcohol: fmtNum(n) });
        return null;
      }
    },
    {
      key: 'price', title: t('price'), items: priceItems, start: 1, width: 92,
      index: pIn >= 0 ? pIn : pOwn ? WHEEL_PRICES.length : -1,
      shown: pIn >= 0 ? priceItems[pIn].label : draft.priceExact ? draft.priceExact + ' €' : draft.price === 'p5' ? PRICES[5][lang] : '',
      ph: '150', kb: 'decimal-pad' as const,
      pick: (i: number) => (i === WHEEL_PRICES.length ? startCustom('price', draft.priceExact || '') : (onChange({ price: WHEEL_PRICES[i].id, priceExact: '' }), setCustomFor(null))),
      commit: (v: string) => {
        const n = /^\s*\d{1,5}([.,]\d{1,2})?\s*$/.test(v) ? num(v.trim()) : NaN;
        if (!(n > 0 && n < 100000)) return t('badPrice');
        onChange({ price: priceRange(n), priceExact: fmtNum(n) });
        return null;
      }
    }
  ];
  const openW = wheels.find((w) => w.key === openWheel);
  const hasPhoto = !!draft.photo || !!wine.img;
  const draftSort = draft.sort || '';
  const field = (key: string) => {
    const w = wheels.find((x) => x.key === key);
    if (!w) return null;
    const bad = missing.includes(w.key);
    const open = openWheel === w.key;
    return (
      <Text
        key={w.key}
        onPress={() => {
          if (open) return closeWheel();
          setOpenWheel(w.key);
          if (w.index === w.items.length - 1) startCustom(w.key, w.key === 'price' ? draft.priceExact || '' : w.shown.replace(' %', ''));
          else setCustomFor(null);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${w.title}: ${w.shown || t('choosePrice')}`}
        style={[body(w.shown ? 700 : 600), { fontSize: 13, color: bad ? C.danger : open ? pFields.selText : w.shown ? pFields.text : pFields.muted, textDecorationLine: 'underline', textDecorationStyle: 'solid', textDecorationColor: open ? pFields.sel : bad ? C.danger : pFields.muted }]}
      >
        {w.shown || w.title}
      </Text>
    );
  };

  const page = (c: number) => {
    const its = items.filter((i) => i.cat === c);
    return (
      <View style={{ paddingHorizontal: 14, paddingTop: 12, paddingBottom: 28, gap: 22, alignItems: 'center' }}>
        <Tone d={0.2}>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <H size={28}>{tr(CATEGORIES[c], lang)}</H>
            <T size={12} color={C.muted}>{t('filled', { n: perCat[c].done, m: perCat[c].n })}</T>
          </View>
        </Tone>
        {its.map((item, idx) => {
          const pi = P(itemD(idx));
          const chosen = draft.values[item.key] || [];
          const groups = (draft.values.grupe || []).filter((g) => !g.startsWith('x:'));
          const opts = item.key === 'arome' ? aromasForGroups(groups, chosen) : optionsFor(item, type);
          const customs = chosen.filter((x) => x.startsWith('x:'));
          return (
            <Tone key={item.key} d={itemD(idx)}>
            <View style={{ alignItems: 'center', gap: 8, width: '100%' }}>
              {/* naziv stavke je centriran točno ispod naziva kategorije; ikona stoji sa strane i ne pomiče riječ */}
              <Pressable onPress={() => setInfo(info === item.key ? null : item.key)} accessibilityRole="button" accessibilityState={{ expanded: info === item.key }} style={{ justifyContent: 'center', minHeight: 36, maxWidth: '76%' }}>
                <H size={21} center>{tr(item.label, lang)}</H>
                {/* boca: klik otvori objašnjenje (boca natoči u čašu), ponovni klik zatvori */}
                <View style={{ position: 'absolute', left: '100%', top: 0, bottom: 0, marginLeft: 8, justifyContent: 'center' }}>
                  <Pour open={info === item.key} ink={pi.text} wine={pi.sel} />
                </View>
              </Pressable>
              {/* „jedan odgovor” je zadano pa se ne piše; napomena samo kad se smije odabrati više */}
              {item.multi ? <T size={11} color={C.muted} style={{ marginTop: -8, letterSpacing: 0.6 }}>{t('moreAnswers')}</T> : null}
              {item.key === 'arome' ? <T size={12} color={groups.length ? pi.text : C.dim} center style={{ marginTop: -4 }}>{groups.length ? t('groupsOn') : t('groupsAll')}</T> : null}
              {info === item.key ? (
                <View style={{ maxWidth: 330, backgroundColor: C.panel2, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
                  <T size={14} color={C.text2} center>{tr(item.def, lang)}</T>
                  <Pressable onPress={() => router.push({ pathname: '/skola', params: { t: lessonForItem(item.key, item.cat) } })} accessibilityRole="button" style={{ alignSelf: 'center', minHeight: 32, justifyContent: 'center', paddingHorizontal: 6 }}>
                    <T size={12} w={700} color={pi.text} style={{ textDecorationLine: 'underline' }}>{t('schoolMore')}</T>
                  </Pressable>
                </View>
              ) : null}
              {item.key === 'arome'
                ? // arome složene po podskupinama (agrumi, svježe voće, cvijeće…)
                  AROMA_SUBS.filter((sg) => opts.some((op) => op.sub === sg.id)).map((sg) => (
                    <View key={sg.id} style={{ alignItems: 'center', gap: 6, width: '100%' }}>
                      <Text style={[body(700), { fontSize: 10.5, letterSpacing: 1.4, color: pi.muted, marginTop: 4 }]}>{tr(sg, lang).toUpperCase()}</Text>
                      <Row wrap center gap={6} style={{ rowGap: 8 }}>
                        {opts.filter((op) => op.sub === sg.id).map((op) => <Chip key={op.id} small label={op[lang]} on={chosen.includes(op.id)} onPress={() => toggle(item, op.id)} />)}
                      </Row>
                    </View>
                  ))
                : null}
              <Row wrap center gap={6} style={{ rowGap: 8 }}>
                {item.key === 'arome' ? null : opts.map((op) => <Chip key={op.id} small label={op[lang]} on={chosen.includes(op.id)} onPress={() => toggle(item, op.id)} />)}
                {customs.map((cv) => <Chip key={cv} small label={cv.slice(2)} on onPress={() => toggle(item, cv)} />)}
                {item.custom && adding !== item.key ? <Chip small label={t('ownAnswer')} dashed onPress={() => { setAdding(item.key); setText(''); }} /> : null}
              </Row>
              {adding === item.key ? (
                <Row gap={8} style={{ width: '100%', maxWidth: 340 }}>
                  <TextInput
                    value={text}
                    onChangeText={setText}
                    maxLength={40}
                    placeholder={t('ownPlaceholder')}
                    placeholderTextColor={C.dim}
                    autoFocus
                    onSubmitEditing={() => addCustom(item)}
                    style={[body(500), { flex: 1, height: 42, borderRadius: 999, borderWidth: 1, borderColor: C.chipLine, paddingHorizontal: 14, color: pi.text, fontSize: 16, backgroundColor: C.panel }]}
                  />
                  <Btn label={t('add')} onPress={() => addCustom(item)} style={{ minHeight: 42 }} />
                </Row>
              ) : null}
              {adding === item.key && wordErr ? (
                <T size={12} color={C.danger} center>{wordErr}</T>
              ) : null}
            </View>
            </Tone>
          );
        })}
        {c === 3 ? (
          <Tone d={1}>
          <View style={{ width: '100%', gap: 10, alignItems: 'center' }}>
            <H size={21}>{t('notes')}</H>
            <TextInput
              value={draft.notes}
              onChangeText={(notes) => onChange({ notes })}
              maxLength={2000}
              placeholder={t('notesPh')}
              placeholderTextColor={C.dim}
              multiline
              style={[body(400), { width: '100%', minHeight: 96, borderRadius: 14, borderWidth: 1, borderColor: C.chipLine, padding: 12, color: pHead.text, fontSize: 16, backgroundColor: C.panel, textAlignVertical: 'top' }]}
            />
            <Btn label={mode === 'edit' ? t('saveChanges') : t('saveReview')} onPress={save} drip={1} style={{ alignSelf: 'stretch', marginTop: 6 }} />
            {missing.length ? <T size={13} color={C.danger} center>{t('missing', { list: missLabels.join(', ') })}</T> : null}
            {wordErr && !adding ? <T size={13} color={C.danger} center>{wordErr}</T> : null}
            {onDelete ? <Btn label={confirmDel ? t('confirmDelete') : t('delete')} kind="danger" onPress={() => (confirmDel ? onDelete() : setConfirmDel(true))} style={{ alignSelf: 'stretch' }} /> : null}
          </View>
          </Tone>
        ) : null}
      </View>
    );
  };

  return (
    <Tone wine={colour} d={1}>
      {/* vrh: „Spremi recenziju”; naziv i podaci na sredini; ispod fotografija butelje s ikonom za skeniranje desno */}
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 10 }}>
        <Btn label={t('saveReview')} onPress={save} drip={1} style={{ alignSelf: 'flex-start', minHeight: 38, paddingHorizontal: 18 }} />
        {/* naziv na sredini, ispod svi podaci o vinu u jednom (centriranom) retku */}
        <View style={{ gap: 4, alignItems: 'center' }}>
          <H size={wine.name.length <= 22 ? 26 : wine.name.length <= 40 ? 21 : 18} numberOfLines={3} center>{wine.name}</H>
          {/* berba, alkohol i cijena su samo vrijednosti (podcrtane = mogu se dodirnuti); dok nisu upisane piše naziv */}
          <Text style={[body(500), { fontSize: 13, lineHeight: 20, color: C.muted, textAlign: 'center' }]}>
            {[draftSort || wine.sort, wine.producer, wine.region].filter(Boolean).join(' · ')}
            {[draftSort || wine.sort, wine.producer, wine.region].some(Boolean) ? ' · ' : ''}
            {field('year')}
            {' · '}
            {field('alcohol')}
            {' · '}
            {field('price')}
          </Text>
          {onChangeWine ? (
            <Pressable onPress={onChangeWine} accessibilityRole="button" style={{ minHeight: 28, justifyContent: 'center' }}>
              <T size={12} color={pHead.text} w={600} style={{ textDecorationLine: 'underline' }}>{t('changeWine')}</T>
            </Pressable>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          {hasPhoto ? <View style={{ width: 52 }} /> : null}
          <View style={{ alignItems: 'center', gap: 4 }}>
            {/* fotografija: vlastita slika etikete ili slika iz baze vina; dodir je otvara u punoj kvaliteti */}
            <Pressable
              onPress={() => {
                if (draft.photo && photoUri) setViewer({ uri: photoUri });
                else if (wine.img) setViewer({ uri: fullImage(wine.img) || wine.img, fallback: wine.img, caption: t('offCredit') });
                else shoot('library');
              }}
              accessibilityRole="button"
              accessibilityLabel={draft.photo || wine.img ? t('labelPhoto') : t('scanLabel')}
              accessibilityState={{ busy }}
              style={({ pressed }) => ({ width: 104, height: 140, borderRadius: 14, borderWidth: 1, borderColor: draft.photo ? pHead.sel : C.chipLine, alignItems: 'center', justifyContent: 'center', gap: 4, opacity: pressed || busy ? 0.6 : 1, overflow: 'hidden', backgroundColor: wine.img && !draft.photo ? '#FFFFFF' : 'transparent' })}
            >
              {draft.photo ? (
                <PhotoThumb id={draft.photo} width={102} height={138} radius={13} />
              ) : wine.img ? (
                <Image source={{ uri: wine.img }} style={{ width: 102, height: 138 }} resizeMode="contain" accessibilityLabel={wine.name} />
              ) : (
                <>
                  <ScanIcon size={30} color={pHead.text} />
                  <Text style={[body(700), { fontSize: 9, letterSpacing: 1.1, color: pHead.muted }]}>{t('labelPhoto').toUpperCase()}</Text>
                </>
              )}
            </Pressable>
            {draft.photo ? (
              <Pressable onPress={removePhoto} accessibilityRole="button" accessibilityLabel={t('removePhoto')} style={{ minHeight: 24, justifyContent: 'center' }}>
                <Text style={[body(600), { fontSize: 11, color: C.dim, textDecorationLine: 'underline' }]}>{t('removePhoto')}</Text>
              </Pressable>
            ) : null}
          </View>
          {/* skeniranje: mobitel ponudi kameru ili galeriju; bez fotografije okvir „Etiketa” sam skenira, pa gumba sa strane nema */}
          {hasPhoto ? <Pressable onPress={() => shoot('library')} accessibilityRole="button" accessibilityLabel={t('scanLabel')} style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: pHead.sel, alignItems: 'center', justifyContent: 'center', opacity: pressed || busy ? 0.6 : 1 })}>
            <ScanIcon size={24} color={pHead.text} />
          </Pressable> : null}
        </View>
      </View>
      <PhotoViewer uri={viewer ? viewer.uri : null} fallback={viewer?.fallback} caption={viewer?.caption} onClose={() => setViewer(null)} />

      <Tone d={0.9}>
      {photoMsg ? <T size={12} color={C.danger} center style={{ paddingHorizontal: 20, paddingTop: 6 }}>{photoMsg}</T> : null}
      {labelMsg ? <T size={12} color={pHead.selText} center style={{ paddingHorizontal: 20, paddingTop: 4 }}>{labelMsg}</T> : null}
      </Tone>

      <Tone d={0.8}>
      {/* kotačić se pojavi tek na dodir male oznake u vrhu (Berba / Alkohol / Cijena) */}
      {openW ? (
        <View style={{ alignItems: 'center', paddingTop: 10, gap: 4 }}>
          {((w) => (
            <View style={{ alignItems: 'center', gap: 6 }}>
              <T size={10.5} w={700} color={pFields.muted} style={{ letterSpacing: 1.6 }}>{w.title.toUpperCase()}</T>
                {/* kotačić s istaknutim srednjim redom */}
                  <View>
                    <View pointerEvents="none" style={{ position: 'absolute', left: -4, right: -4, top: 2 * WHEEL_ITEM_H, height: WHEEL_ITEM_H, borderRadius: 10, backgroundColor: C.panel2, borderWidth: 1, borderColor: w.index >= 0 ? pFields.sel : C.line2 }} />
                    <Wheel
                      items={w.items}
                      index={w.index}
                      start={w.start}
                      onPick={(i, tapped) => {
                        w.pick(i);
                        // dodir na vrijednost zatvara kotačić (osim „Unesi sam”, gdje se otvara upis)
                        if (tapped && i !== w.items.length - 1) closeWheel();
                      }}
                      // zavrćen kotač koji 2 s stoji na istoj vrijednosti sam se potvrdi i zatvori
                      onRest={(i) => { if (i !== w.items.length - 1) closeWheel(); }}
                      width={w.width}
                      label={w.title}
                      color={pFields.text}
                      fontSize={w.key === 'price' ? 15 : 18}
                    />
                  </View>
                {customFor === w.key ? (
                  // „Unesi sam” je zadnji red kotačića, pa polje za upis dolazi odmah ispod njega (preko praznih redova)
                  <View style={{ alignItems: 'center', gap: 6, marginTop: 8 - 2 * WHEEL_ITEM_H }}>
                    <TextInput
                      value={customText}
                      onChangeText={(v) => { setCustomText(v); setCustomErr(null); }}
                      maxLength={8}
                      autoFocus
                      keyboardType={w.kb}
                      returnKeyType="done"
                      placeholder={w.ph}
                      placeholderTextColor={C.dim}
                      accessibilityLabel={`${w.title} (${t('ownEntry').toLowerCase()})`}
                      onSubmitEditing={() => { const err = w.commit(customText); if (err) setCustomErr(err); else closeWheel(); }}
                      style={[body(700), { width: w.width, height: 42, borderRadius: 10, borderWidth: 1, borderColor: customErr ? C.danger : pFields.sel, color: pFields.text, fontSize: 17, textAlign: 'center', backgroundColor: C.panel, padding: 0 }]}
                    />
                    <Chip small on label={t('ok')} onPress={() => { const err = w.commit(customText); if (err) setCustomErr(err); else closeWheel(); }} />
                  </View>
                ) : null}
            </View>
          ))(openW)}
          {customErr ? <T size={12} color={C.danger} center>{customErr}</T> : openW.index < 0 && !customFor ? <T size={11} color={C.muted} center>{t('wheelHint')}</T> : null}
        </View>
      ) : null}
      {missing.length ? <T size={12} color={C.danger} style={{ paddingHorizontal: 20, paddingTop: 6 }}>{t('missing', { list: missLabels.join(', ') })}</T> : null}
      </Tone>

      <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingTop: 14 }}>
        {LEVELS.map((lv, i) => {
          const on = draft.level === i + 1;
          return (
            <Pressable key={i} onPress={() => { onChange({ level: (i + 1) as 1 | 2 | 3 }); flashCounts(); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 }}>
              <View style={{ paddingVertical: 6, paddingHorizontal: 4, borderBottomWidth: 2, borderColor: on ? pLevels.sel : 'transparent' }}>
                <Text style={[body(600), { fontSize: 14, color: on ? pLevels.selText : pLevels.muted }]}>{tr(lv, lang)}</Text>
              </View>
              <Animated.View style={{ opacity: countsFade }}>
                {/* odabrana razina: značka s brojem je „tekuća” */}
                <LiquidView fill={on ? pLevels.sel : null} style={{ minWidth: 22, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: on ? 'transparent' : C.line2, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={[body(700), { fontSize: 11, color: on ? pLevels.ink : pLevels.text }]}>{visibleItems(type, (i + 1) as 1 | 2 | 3).length}</Text>
                </LiquidView>
              </Animated.View>
            </Pressable>
          );
        })}
      </View>

      <Tone d={0.35}>
        <GlassPicker value={draft.glass} onPick={(glass) => onChange({ glass })} lang={lang} title={t('glass').toUpperCase()} placeholder={t('chooseGlass')} width={width} />
      </Tone>

      <Dial
        labels={CATEGORIES.map((c) => tr(c, lang))}
        active={cat}
        progress={perCat.map((p) => (p.n ? p.done / p.n : 0))}
        counts={perCat.map((p) => p.n)}
        onPick={setCat}
        pos={pos}
        glass={shape}
        colour={colour}
        level={fill}
        sparkling={type === 'pjenusavo'}
      />

      <View style={{ borderTopWidth: 1, borderColor: C.line }}>
        <Pager width={width} index={cat} onIndex={setCat} pages={[0, 1, 2, 3].map(page)} pos={pos} />
      </View>

      <Modal visible={ask} transparent animationType="fade" onRequestClose={() => setAsk(false)}>
        <Tone wine={colour} d={1}>
          <Pressable onPress={() => setAsk(false)} accessibilityLabel={t('cancel')} style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.74)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <Pressable onPress={() => undefined} accessibilityRole="none" style={{ width: '100%', maxWidth: 360, backgroundColor: C.panel, borderRadius: 22, borderWidth: 1, borderColor: C.line2, padding: 22, gap: 16 }}>
              <H size={24} center>{t('savePrompt')}</H>
              <Row gap={10}>
                <Btn label={t('public')} onPress={() => finish(true)} style={{ flex: 1 }} />
                <Btn label={t('private')} onPress={() => finish(false)} style={{ flex: 1 }} />
              </Row>
              <T size={12} color={C.muted} center>{t('privacyHint')}</T>
              <Btn label={t('cancel')} kind="ghost" onPress={() => setAsk(false)} />
            </Pressable>
          </Pressable>
        </Tone>
      </Modal>
    </Tone>
  );
}
