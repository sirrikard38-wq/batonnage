import { router } from 'expo-router';
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, ScrollViewInstance, Text, TextInput, View, ViewInstance } from 'react-native';
import { BatonScroll } from '../../components/BatonScroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SHOW_DEMO } from '../../data/seed';
import { Btn, Chip, DemoTag, H, Label, Row, T, usePal, TapRow, RatingTag } from '../../components/ui';
import { fullImage, PhotoViewer } from '../../components/PhotoViewer';
import { matchesQuery, norm } from '../../components/WineList';
import { CATEGORIES, Level, LEVELS, PRICES, tr } from '../../data/form';
import { resultsLabel, useT, reviewsLabel } from '../../i18n';
import { CRIT_BY_KEY, CRITERIA, valueLabel } from '../../logic/criteria';
import { matches, profileOf } from '../../logic/stats';
import type { Template } from '../../logic/types';
import { allWines, BUILTIN_TEMPLATES, reviewsByWine, useApp, ratingsByWine } from '../../store';
import { body, C } from '../../theme';

export default function SearchTab() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const s = useApp((x) => x.search);
  const setSearch = useApp((x) => x.setSearch);
  const myTemplates = useApp((x) => x.myTemplates);
  const saveTemplate = useApp((x) => x.saveTemplate);
  const deleteTemplate = useApp((x) => x.deleteTemplate);
  const myWines = useApp((x) => x.myWines);
  const catalog = useApp((s) => s.catalog);
  const myReviews = useApp((x) => x.myReviews);
  const startNewReview = useApp((x) => x.startNewReview);
  const [picker, setPicker] = useState(false);
  // razina kriterija u popisu (kao u recenziji: viša razina uključuje i niže); zadano ona iz recenzije
  const draftLevel = useApp((x) => x.draft.level);
  const [lvl, setLvl] = useState<Level>(draftLevel);
  const pal = usePal();
  // kad se doda kriterij, popis ostaje pod prstom (stranica se pomakne za visinu novog kriterija iznad)
  const scroller = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const pickRef = useRef<ViewInstance>(null);
  const anchorTop = useRef<number | null>(null);
  const addCriterion = (key: string) => {
    // zapamti gdje je popis na zaslonu prije dodavanja
    const go = () => setSearch({ active: [...useApp.getState().search.active, key], tpl: null });
    if (!pickRef.current) return go();
    pickRef.current.measureInWindow((_x, y) => {
      anchorTop.current = y;
      go();
    });
  };
  useLayoutEffect(() => {
    const before = anchorTop.current;
    if (before === null) return;
    anchorTop.current = null;
    pickRef.current?.measureInWindow((_x, y) => {
      const d = y - before;
      if (Math.abs(d) > 0.5) scroller.current?.scrollTo({ y: Math.max(0, scrollY.current + d), animated: false });
    });
  }, [s.active.length]);

  const wines = allWines(myWines, catalog);
  const byWine = useMemo(() => reviewsByWine(myReviews), [myReviews]);
  const ratings = ratingsByWine(myReviews);
  // rezultati se crtaju u obrocima (s tisućama vina popis ne smije zapeti)
  const [shown, setShown] = useState(30);
  const [viewer, setViewer] = useState<{ uri: string; fallback?: string } | null>(null);

  const groupName = (g: number) => (g < 0 ? t('general') : CATEGORIES[g][lang]);
  // ugrađeni predlošci: prvih 10 u prvom redu, ostalih 10 u drugom; vlastiti se dodaju naizmjence (kraći red prvi)
  const tplRows = useMemo(() => {
    const rows: Template[][] = [BUILTIN_TEMPLATES.slice(0, 10), BUILTIN_TEMPLATES.slice(10)];
    myTemplates.forEach((tp) => (rows[0].length + 1 <= rows[1].length ? rows[0] : rows[1]).push(tp));
    return rows;
  }, [myTemplates]);
  const tplName = (tp: Template) => (tp.builtin ? tp.name.split('|')[lang === 'hr' ? 0 : 1] : t('myTemplate', { n: tp.name.slice(1) }));
  const setVals = (k: string, list: string[]) => setSearch({ vals: { ...s.vals, [k]: list }, tpl: null });
  const nq = norm(s.q.trim());
  // profil vina (medijan odgovora) računa se samo kad je odabran neki odgovor u kriterijima
  const needsProfile = s.active.some((k) => (s.vals[k] || []).length > 0);
  const results = useMemo(
    () => wines.filter((w) => matchesQuery(w, nq) && (!needsProfile || matches(profileOf(w, byWine), s.active, s.vals, s.modes))),
    [wines, nq, needsProfile, byWine, s.active, s.vals, s.modes]
  );

  return (
    <BatonScroll
      ref={scroller}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }}
      // preglednik ne smije sam „sidriti” sadržaj – to radimo mi, inače bi se pomaknulo dvaput
      style={Platform.OS === 'web' ? ({ overflowAnchor: 'none' } as object) : undefined}
      contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}
    >
      <H size={34}>{t('searchTitle')}</H>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderColor: C.chipLine, height: 46 }}>
        <T size={16} color={C.muted}>⌕</T>
        <TextInput value={s.q} onChangeText={(q) => setSearch({ q })} placeholder={t('searchWine')} placeholderTextColor={C.dim} accessibilityLabel={t('searchWine')} style={[body(500), { flex: 1, color: C.text, fontSize: 16, padding: 0 }]} />
      </View>

      <View style={{ gap: 8 }}>
        <Label color={C.muted}>{t('templates').toUpperCase()}</Label>
        {/* predlošci u dva reda koji se pomiču zajedno; na kraju jedan „Spremi kao predložak” */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 4 }}>
          <View style={{ gap: 8 }}>
            {tplRows.map((row, ri) => (
              <View key={ri} style={{ flexDirection: 'row', gap: 8 }}>
                {ri === 0 ? <Chip small label={t('noTemplate')} on={s.tpl === null} onPress={() => setSearch({ tpl: null, active: [], vals: {}, modes: {} })} /> : null}
                {row.map((tp) => (
                  <Chip key={tp.id} small label={tplName(tp)} on={s.tpl === tp.id} onPress={() => setSearch({ tpl: tp.id, active: [...tp.active], vals: JSON.parse(JSON.stringify(tp.vals)), modes: { ...tp.modes } })} />
                ))}
              </View>
            ))}
          </View>
          <Chip small dashed label={t('saveTemplate')} onPress={saveTemplate} />
        </ScrollView>
        {s.tpl && !s.tpl.startsWith('tpl-') ? (
          <Pressable onPress={() => deleteTemplate(s.tpl as string)} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 28, justifyContent: 'center' }}>
            <T size={12} color={C.danger} w={600}>× {tplName(myTemplates.find((x) => x.id === s.tpl) || { id: '', name: '#?', active: [], vals: {}, modes: {} })}</T>
          </Pressable>
        ) : null}
      </View>

      <T size={12} color={C.muted}>{t('searchInfo')}</T>

      {s.active.map((k) => {
        const c = CRIT_BY_KEY[k];
        if (!c) return null;
        const chosen = s.vals[k] || [];
        const mode = s.modes[k] || 'any';
        return (
          <View key={k} style={{ paddingTop: 12, borderTopWidth: 1, borderColor: C.line, gap: 10 }}>
            <Row gap={8}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <H size={22}>{c.label[lang]}</H>
                <T size={11} color={C.muted} w={600} style={{ letterSpacing: 1 }}>{groupName(c.group).toUpperCase()}</T>
              </View>
              <Pressable
                onPress={() => {
                  const vals = { ...s.vals };
                  delete vals[k];
                  setSearch({ active: s.active.filter((x) => x !== k), vals, tpl: null });
                }}
                accessibilityRole="button"
                accessibilityLabel={'×  ' + c.label[lang]}
                style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.chipLine, alignItems: 'center', justifyContent: 'center' }}
              >
                <T size={16}>×</T>
              </Pressable>
            </Row>
            {c.multi ? (
              <Row gap={6} wrap>
                <T size={12} color={C.muted}>{t('mustHave')}</T>
                <Chip small label={t('anyOf')} on={mode === 'any'} onPress={() => setSearch({ modes: { ...s.modes, [k]: 'any' } })} />
                <Chip small label={t('allOf')} on={mode === 'all'} onPress={() => setSearch({ modes: { ...s.modes, [k]: 'all' } })} />
              </Row>
            ) : null}
            <Row wrap gap={6}>
              {c.options.map((op) => {
                const on = chosen.includes(op.id);
                return <Chip key={op.id} small label={op[lang]} on={on} onPress={() => setVals(k, on ? chosen.filter((x) => x !== op.id) : [...chosen, op.id])} />;
              })}
            </Row>
          </View>
        );
      })}

      <View ref={pickRef}>
        <Chip small dashed label={picker ? t('closeList') : t('addCriterion')} onPress={() => setPicker(!picker)} />
      </View>
      {picker ? (
        <View style={{ gap: 12, padding: 12, borderRadius: 16, backgroundColor: C.panel }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line }}>
            {LEVELS.map((lv, i) => {
              const on = lvl === i + 1;
              return (
                <Pressable key={i} onPress={() => setLvl((i + 1) as Level)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ paddingVertical: 6, paddingHorizontal: 4, borderBottomWidth: 2, borderColor: on ? pal.sel : 'transparent' }}>
                    <Text style={[body(600), { fontSize: 14, color: on ? pal.selText : C.muted }]}>{tr(lv, lang)}</Text>
                  </View>
                </Pressable>
              );
            })}
            {/* dodani filtri / kategorije na odabranoj razini */}
            <T size={12} color={C.muted} w={600} style={{ paddingLeft: 6, paddingTop: 6 }}>
              {s.active.length}/{CRITERIA.filter((c) => c.level <= lvl).length}
            </T>
          </View>
          {[-1, 0, 1, 2, 3].map((g) => {
            const list = CRITERIA.filter((c) => c.group === g && c.level <= lvl && !s.active.includes(c.key));
            if (!list.length) return null;
            return (
              <View key={g} style={{ gap: 6 }}>
                <Label color={C.muted}>{groupName(g).toUpperCase()}</Label>
                <Row wrap gap={6}>
                  {list.map((c) => <Chip key={c.key} small label={'+ ' + c.label[lang]} onPress={() => addCriterion(c.key)} />)}
                </Row>
              </View>
            );
          })}
        </View>
      ) : null}

      <H size={26} style={{ marginTop: 6 }}>{resultsLabel(lang, results.length)}</H>
      {results.slice(0, shown).map((w) => {
        const n = (byWine.get(w.id) || []).length;
        const p = profileOf(w, byWine);
        const price = PRICES.find((x) => x.id === (p.cijena || [])[0]);
        const line = s.active.filter((k) => p[k]).map((k) => p[k].slice(0, 2).map((v) => valueLabel(k, v, lang)).join(', ')).join(' · ');
        return (
          <TapRow key={w.id} onPress={() => router.push({ pathname: '/vino/[id]', params: { id: w.id } })} accessibilityRole="button" style={({ pressed }) => ({ padding: 14, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: pressed ? C.panel2 : C.panel, flexDirection: 'row', gap: 12, alignItems: 'flex-start' })}>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <H size={21}>{w.name}</H>
                {w.demo ? <DemoTag /> : null}
                <RatingTag value={ratings.get(w.id)} />
              </View>
              <T size={12} color={C.muted}>{[w.producer, w.region].filter(Boolean).join(' · ')} · {reviewsLabel(lang, n)}{price ? ' · ' + price[lang] : ''}</T>
              {line ? <T size={12} color={C.gold}>{line}</T> : null}
            </View>
            {/* fotografija butelje u gornjem desnom kutu; dodir je otvara u punoj kvaliteti */}
            {w.thumb ? (
              <Pressable onPress={() => setViewer({ uri: fullImage(w.img) || w.thumb || '', fallback: w.img || w.thumb })} accessibilityRole="button" accessibilityLabel={t('labelPhoto') + ': ' + w.name} style={{ width: 46, height: 62, borderRadius: 8, overflow: 'hidden', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <Image source={{ uri: w.thumb }} style={{ width: 46, height: 62 }} resizeMode="contain" />
              </Pressable>
            ) : null}
          </TapRow>
        );
      })}
      <PhotoViewer uri={viewer ? viewer.uri : null} fallback={viewer?.fallback} caption={t('offCredit')} onClose={() => setViewer(null)} />
      {results.length > shown ? <Chip dashed label={t('showMore', { n: results.length - shown })} onPress={() => setShown(shown + 30)} /> : null}
      {!results.length ? <T size={14} color={C.muted}>{t('noResults')}</T> : null}
      {SHOW_DEMO ? <T size={11} color={C.dim} center>{t('demoNote')}</T> : null}
      <View style={{ gap: 8, alignItems: 'center', paddingTop: 10 }}>
        <T size={13} color={C.muted}>{t('notFound')}</T>
        <Btn label={t('addWine')} kind="ghost" celebrate onPress={() => { startNewReview(null, s.q, false); router.push('/analiza/nova'); }} />
      </View>
    </BatonScroll>
  );
}
