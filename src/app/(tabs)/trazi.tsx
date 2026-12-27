import { usePathname } from 'expo-router';
import { FocusPause } from '../../components/FocusPause';
import { openPage } from '../../logic/nav';
import React, { memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollViewInstance, View, ViewInstance } from 'react-native';
import { Text } from '../../components/Txt';
import { EdgeScroll } from '../../components/EdgeScroll';
import { BatonScroll } from '../../components/BatonScroll';
import { LiveBackground } from '../../components/LiveBackground';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PhotoThumb, ScanIcon } from '../../components/parts';
import { matchCatalog } from '../../logic/catalogMatch';
import { deletePhoto, scanLabel, usePhoto } from '../../store/photos';
import { erase, PenCross } from '../../components/PenCross';
import { Rub } from '../../components/rub';
import { boxed, Btn, Chip, H, Label, PlainCtx, Row, T, useFills, useLines, usePal, TapRow, useLevelFit } from '../../components/ui';
import { fullImage, PhotoViewer } from '../../components/PhotoViewer';
import { WineLayer, WineLayers } from '../../components/WineLayer';
import { WineSearch } from '../../components/WineSearch';
import { EMPTY_FIELDS, fieldQuery, hasFields, matchesFields, readFields, WineFields } from '../../logic/wineFilter';
import { useTabHides } from '../../logic/tabAway';
import { CATEGORIES, Level, LEVELS, PRICES, tr } from '../../data/form';
import { defaultGlass, wineColour } from '../../data/glasses';
import { mark } from '../../data/savjeti';
import { resultsLabel, useT, reviewsLabel } from '../../i18n';
import { CRIT_BY_KEY, CRITERIA, valueLabel } from '../../logic/criteria';
import { matches, profileOf } from '../../logic/stats';
import type { Review, Template, Wine } from '../../logic/types';
import { activeTemplates, allWines, BUILTIN_TEMPLATES, combineTemplates, reviewsByWine, useApp, ratingsByWine, useHydrated } from '../../store';
import { body, C } from '../../theme';
import { useK } from '../../textScale';

// okviri na Traži su 10 % prozirni, da se kroz njih nazire pozadina s čašama (slova ostaju puna)
const PANEL = C.panel + 'E6';
/** Razmak među dijelovima stranice. */
const GAP = 16;

type Shot = { uri: string; fallback?: string; own?: boolean };

/** Jedan rezultat: sloj vina (WineLayer). Dodir na fotografiju otvara je u punoj kvaliteti, a ostatak otvara vino. */
const ResultRow = memo(function ResultRow({ w, byWine, rating, active, onPhoto }: { w: Wine; byWine: Map<string, Review[]>; rating?: number; active: string[]; onPhoto: (v: Shot) => void }) {
  const { t, lang } = useT();
  const mine = byWine.get(w.id) || [];
  const p = profileOf(w, byWine);
  const price = PRICES.find((x) => x.id === (p.cijena || [])[0]);
  const line = active.filter((k) => p[k]).map((k) => p[k].slice(0, 2).map((v) => valueLabel(k, v, lang)).join(', ')).join(' · ');
  // fotografija iz baze, a ako je nema, vlastita iz analize tog vina
  const ownId = w.thumb ? null : mine.find((r) => r.photo)?.photo;
  const own = usePhoto(ownId);
  const shot: Shot | null = w.thumb ? { uri: fullImage(w.img) || w.thumb, fallback: w.img || w.thumb } : own ? { uri: own, own: true } : null;
  return (
    <TapRow {...mark('vino')} onPress={() => openPage({ pathname: '/vino/[id]', params: { id: w.id } })} accessibilityRole="button">
      <WineLayer
        id={w.id}
        colour={wineColour(w.type)}
        uri={w.thumb ? w.img || w.thumb : ownId ? own || '' : null}
        shape={defaultGlass(w.type)}
        rating={rating}
        name={w.name}
        demo={w.demo}
        info={[w.country, w.sort, w.region]}
        maker={[w.producer, w.year]}
        over={shot ? <Pressable onPress={() => onPhoto(shot)} accessibilityRole="button" accessibilityLabel={t('labelPhoto') + ': ' + w.name} style={{ position: 'absolute', left: 0, top: 4, width: 82, height: 78 }} /> : null}
      >
        {/* (raspon cijene ostaje u istom retku sa znakom valute) */}
        <T size={12.5} color={C.muted}>{reviewsLabel(lang, mine.length)}{price ? ' · ' + price[lang].replace(/ /g, '\u00A0') : ''}</T>
        {line ? <T size={12.5} color={C.gold}>{line}</T> : null}
      </WineLayer>
    </TapRow>
  );
});

/** Redci rezultata – crtaju se zasebno (i s odgodom), da upis u polja tražilice ostane tečan. */
const ResultRows = memo(function ResultRows({ list, limit, byWine, ratings, active, onPhoto }: { list: Wine[]; limit: number; byWine: Map<string, Review[]>; ratings: Map<string, number>; active: string[]; onPhoto: (v: Shot) => void }) {
  return <WineLayers items={list.slice(0, limit)} idOf={wineId} colourOf={typeColour} render={(w) => <ResultRow w={w} byWine={byWine} rating={ratings.get(w.id)} active={active} onPhoto={onPhoto} />} />;
});
const wineId = (w: Wine) => w.id;
const typeColour = (w: Wine) => wineColour(w.type);

function SearchTab() {
  const kk = useK();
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
  const scanPhoto = useApp((x) => x.scanPhoto);
  const scanFor = useApp((x) => x.scanFor);
  const setScanPhoto = useApp((x) => x.setScanPhoto);
  // skeniranje etikete u tražilici: prepoznato vino odmah se otvori (etiketa ide u njegovu novu analizu),
  // a nepoznato se traži po nazivu pročitanom s etikete
  const [scanMsg, setScanMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  // maknuta etiketa: iz aplikacije ode odmah (ne može završiti u novoj analizi), a njezin se redak – i poruka iznad njega –
  // još glatko ugasi i skupi
  const [scanLeaving, setScanLeaving] = useState<{ id: string; text: string } | null>(null);
  const scanned = scanPhoto ? { id: scanPhoto, text: scanFor ? t('scanForWine') : t('scanPending') } : scanLeaving;
  const labelRow = useRef<ViewInstance>(null);
  const msgRow = useRef<ViewInstance>(null);
  const removeLabel = (button: unknown) => {
    if (!scanPhoto) return;
    setScanLeaving(scanned);
    setScanPhoto(null);
    const done = () => {
      setScanLeaving(null);
      setScanMsg((m) => (m === scanMsg ? null : m));
    };
    erase(button, done, { blocks: [{ el: msgRow.current, gap: GAP }, { el: labelRow.current, gap: GAP }] });
  };
  // je li Traži i dalje na vrhu (skeniranje traje nekoliko sekundi; rezultat se ne gura preko druge stranice)
  const path = usePathname();
  const onTopRef = useRef(true);
  useEffect(() => {
    onTopRef.current = path === '/trazi';
  });
  const scan = async () => {
    const here = () => onTopRef.current;
    setScanMsg(null);
    const res = await scanLabel('library', here);
    if (!res || 'error' in res) {
      setScanMsg(res && here() ? { bad: true, text: res.error === 'permission' ? t('photoPermission') : res.error === 'dark' ? t('photoDark') : res.error === 'bright' ? t('photoBright') : res.error === 'blurry' ? t('photoBlurry') : res.error === 'nobottle' ? t('photoNoBottle') : res.error === 'nsfw' ? t('photoNsfw') : t('photoFailed') } : null);
      return;
    }
    if (!here()) {
      void deletePhoto(res.id);
      return;
    }
    const info = res.info;
    const hit = info.text ? matchCatalog(info.text, allWines(useApp.getState().myWines, useApp.getState().catalog)) : undefined;
    if (hit) {
      setScanPhoto(res.id, hit.id);
      setScanMsg(null);
      openPage({ pathname: '/vino/[id]', params: { id: hit.id } });
      return;
    }
    setScanPhoto(res.id, null);
    if (info.name) setSearch({ f: { ...EMPTY_FIELDS, name: info.name }, q: '' });
    setScanMsg({ text: info.name ? t('scanNotFound', { v: info.name }) : t('scanNothing') });
  };
  const [picker, setPicker] = useState(false);
  // razina kriterija u popisu (kao u recenziji: viša razina uključuje i niže); zadano ona iz recenzije
  const draftLevel = useApp((x) => x.draft.level);
  const [lvl, setLvl] = useState<Level>(draftLevel);
  // širina retka razina i brojača u popisu kriterija (razine se smjeste u ono što brojač ostavi)
  const [lvRow, setLvRow] = useState(0);
  const [lvCount, setLvCount] = useState(0);
  const lvFit = useLevelFit(LEVELS.map((lv) => tr(lv, lang)), lvRow ? lvRow - lvCount : 0, [8, 8, 8]);
  const pal = usePal();
  // kad se doda kriterij, popis ostaje pod prstom (stranica se pomakne za visinu novog kriterija iznad)
  const scroller = useRef<ScrollViewInstance>(null);
  const scrollY = useRef(0);
  const pickRef = useRef<ViewInstance>(null);
  const anchorTop = useRef<number | null>(null);
  const addCriterion = (key: string) => {
    // zapamti gdje je popis na zaslonu prije dodavanja
    const go = () => setSearch({ active: [...useApp.getState().search.active, key], tpl: null, tpls: [] });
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
  const [viewer, setViewer] = useState<Shot | null>(null);

  const groupName = (g: number) => (g < 0 ? t('general') : CATEGORIES[g][lang]);
  // Ništa odabrano se ne poništava (ni nakon dugog izbivanja, ni pri povratku u aplikaciju; tražilica se i sprema).
  // Kad kartica nestane s ekrana (druga kartica ili izlazak iz aplikacije), nevidljivo se presloži: uključeni
  // predlošci i odabrani odgovori u kriterijima na početak svog reda, red predložaka odlistan na početak, a
  // rastvoreno (polje tražilice s kotačićem ili popisom, popis kriterija) zatvoreno – pri povratku se ništa ne miče.
  // Pri samom odabiru red se ne preslaže, da ne skače pod prstom. (Pri pokretanju je odabrano već na početku:
  // spremljena tražilica stigne malo nakon prvog crtanja.)
  const hides = useTabHides('trazi');
  const hydrated = useHydrated();
  const frontKey = `${hides}|${hydrated}`;
  const [front, setFront] = useState(() => ({ key: frontKey, ids: activeTemplates(s), vals: s.vals }));
  if (front.key !== frontKey) setFront({ key: frontKey, ids: activeTemplates(s), vals: s.vals });
  const [seenHide, setSeenHide] = useState(hides);
  if (seenHide !== hides) {
    setSeenHide(hides);
    // (stara greška skeniranja ne čeka na povratak na karticu)
    if (scanMsg?.bad) setScanMsg(null);
    setPicker(false);
  }
  // ugrađeni predlošci: prvih 10 u prvom redu, ostalih 10 u drugom; vlastiti se dodaju u kraći red
  const tplRows = useMemo(() => {
    const rows: Template[][] = [BUILTIN_TEMPLATES.slice(0, 10), BUILTIN_TEMPLATES.slice(10)];
    myTemplates.forEach((tp) => (rows[0].length <= rows[1].length ? rows[0] : rows[1]).push(tp));
    const first = new Set(front.ids);
    return rows.map((row) => [...row.filter((tp) => first.has(tp.id)), ...row.filter((tp) => !first.has(tp.id))]);
  }, [myTemplates, front.ids]);
  const tplName = (tp: Template) => (tp.builtin ? tp.name.split('|')[lang === 'hr' ? 0 : 1] : t('myTemplate', { n: tp.name.slice(1) }));
  // vlastiti predložak koji se briše i kriterij koji se miče glatko nestanu, pa ih tražilica tek onda izgubi; s kriterijem se
  // isključe i predlošci, pa se skupe i njihovi križići ispod reda predložaka
  const critRows = useRef(new Map<string, ViewInstance>());
  const mineRows = useRef(new Map<string, ViewInstance>());
  const mineChips = useRef(new Map<string, ViewInstance>());
  const removeTpl = (id: string, button: unknown) => erase(button, () => deleteTemplate(id), { blocks: [{ el: button, gap: 8 }, { el: mineChips.current.get(id), gap: 8, across: true }] });
  const removeCrit = (key: string, button: unknown) => {
    const done = () => {
      const now = useApp.getState().search;
      const vals = { ...now.vals };
      delete vals[key];
      setSearch({ active: now.active.filter((x) => x !== key), vals, tpl: null, tpls: [] });
    };
    erase(button, done, { blocks: [{ el: critRows.current.get(key), gap: GAP }, ...[...mineRows.current.values()].map((el) => ({ el, gap: 8 }))] });
  };
  const setVals = (k: string, list: string[]) => setSearch({ vals: { ...s.vals, [k]: list }, tpl: null, tpls: [] });
  // predlošci se uključuju i isključuju (više odjednom); kad su svi isključeni, nema kriterija
  const onTpls = activeTemplates(s);
  const toggleTpl = (id: string) => {
    const next = onTpls.includes(id) ? onTpls.filter((x) => x !== id) : [...onTpls, id];
    setSearch({ tpl: null, tpls: next, ...combineTemplates(next, [...BUILTIN_TEMPLATES, ...myTemplates]) });
  };
  // polja tražilice (naziv, sorta, vrsta, vinarija, berba, alkohol, ocjena, cijena): traži se po ispunjenima
  const fields = useMemo(() => readFields(s.f, s.q), [s.f, s.q]);
  const setFields = useCallback((f: WineFields) => setSearch({ f, q: '' }), [setSearch]);
  // poništavanje: prazna polja, bez predložaka i bez kriterija
  const resetSearch = useCallback(() => setSearch({ f: EMPTY_FIELDS, q: '', active: [], vals: {}, modes: {}, tpl: null, tpls: [] }), [setSearch]);
  // (cijena se upisuje u odabranoj valuti)
  const money = useApp((x) => x.currency);
  // popis prati upisano s malom odgodom: slovo se u polju vidi odmah, a tisuće vina se pretraže i nacrtaju iza toga.
  // Odgađa se samo tekst (naziv, sorta, vinarija); odabir (vrsta, berba, ocjena…) mijenja popis odmah, u istom crtanju
  const lateFields = useDeferredValue(fields);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lateQuery = useMemo(() => fieldQuery({ ...fields, name: lateFields.name, sort: lateFields.sort, producer: lateFields.producer }), [fields, lateFields, money]);
  // profil vina (medijan odgovora) računa se samo kad je odabran neki odgovor u kriterijima
  const needsProfile = s.active.some((k) => (s.vals[k] || []).length > 0);
  const results = useMemo(
    () => wines.filter((w) => matchesFields(w, lateQuery, { ratings, byWine }) && (!needsProfile || matches(profileOf(w, byWine), s.active, s.vals, s.modes))),
    [wines, lateQuery, ratings, needsProfile, byWine, s.active, s.vals, s.modes]
  );

  // prekidač ispune (čaša i boca u kutu): bez ispune ostaju samo obrubi i tekst preko pozadine
  const plain = useApp((st) => st.traziPlain);
  const lines = useLines();
  const fills = useFills({ plain });
  return (
    <PlainCtx.Provider value={plain}>
    {/* dok je kartica u pozadini (ili prekrivena), tekuće animacije na njoj miruju */}
    <FocusPause tab="trazi">
    <View style={{ flex: 1 }}>
    {/* živa pozadina: pri svakom otvaranju aplikacije jedna od tema s čašama i vinom */}
    <LiveBackground kind="case" top={insets.top} />
    <BatonScroll
      ref={scroller}
      stay
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }}
      // preglednik ne smije sam „sidriti” sadržaj – to radimo mi, inače bi se pomaknulo dvaput
      style={Platform.OS === 'web' ? ({ overflowAnchor: 'none' } as object) : undefined}
      contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: GAP }}
    >
      {/* naslov, a desno ikona za skeniranje etikete (kao u novoj analizi) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <H size={34} style={{ flex: 1 }}>{t('searchTitle')}</H>
        <Pressable {...mark('sken')} onPress={scan} accessibilityRole="button" accessibilityLabel={t('scanLabel')} style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: pal.sel, backgroundColor: fills.button(), alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
          <ScanIcon size={24} color={pal.text} />
          <Rub line={pal.sel} />
        </Pressable>
      </View>
      {scanMsg ? <View key={scanMsg.text} ref={msgRow}><T size={12} color={scanMsg.bad ? C.danger : pal.selText}>{scanMsg.text}</T></View> : null}
      {/* skenirana etiketa koja još čeka analizu */}
      {scanned ? (
        <View key={scanned.id} ref={labelRow}>
          <View {...boxed(plain)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: lines.box, backgroundColor: fills.box(PANEL) }}>
            <PhotoThumb id={scanned.id} width={36} height={48} radius={6} />
            <T size={12} color={C.muted} style={{ flex: 1 }}>{scanned.text}</T>
            <Pressable onPress={(e) => removeLabel(e.currentTarget)} accessibilityRole="button" accessibilityLabel={t('removePhoto')} style={({ pressed }) => ({ width: 44, height: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.55 : 1 })}>
              <PenCross />
            </Pressable>
          </View>
        </View>
      ) : null}
      <WineSearch fields={fields} onChange={setFields} onReset={resetSearch} canReset={hasFields(fields) || s.active.length > 0 || onTpls.length > 0} wines={wines} byWine={byWine} closeKey={hides} />

      <View {...mark('predlosci')} style={{ gap: 8 }}>
        <Label color={C.muted}>{t('templates').toUpperCase()}</Label>
        {/* predlošci u dva reda koji se pomiču zajedno; na kraju jedan „Spremi kao predložak” */}
        {/* na rubu iza kojeg ima još predložaka zamućenje naznači da se red može listati dalje */}
        <EdgeScroll home={hides} contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 4 }}>
          <View style={{ gap: 8 }}>
            {tplRows.map((row, ri) => (
              <View key={ri} style={{ flexDirection: 'row', gap: 8 }}>
                {row.map((tp) => {
                  const chip = <Chip key={tp.id} small label={tplName(tp)} on={onTpls.includes(tp.id)} onPress={() => toggleTpl(tp.id)} />;
                  return tp.builtin ? chip : <View key={tp.id} ref={(el) => void (el ? mineChips.current.set(tp.id, el) : mineChips.current.delete(tp.id))}>{chip}</View>;
                })}
              </View>
            ))}
          </View>
          <Chip small dashed label={t('saveTemplate')} onPress={saveTemplate} />
        </EdgeScroll>
        {/* uključeni vlastiti predlošci mogu se obrisati */}
        {myTemplates.filter((tp) => onTpls.includes(tp.id)).map((tp) => (
          <Pressable
            key={tp.id}
            ref={(el) => void (el ? mineRows.current.set(tp.id, el) : mineRows.current.delete(tp.id))}
            onPress={(e) => removeTpl(tp.id, e.currentTarget)}
            accessibilityRole="button"
            accessibilityLabel={'× ' + tplName(tp)}
            style={({ pressed }) => ({ alignSelf: 'flex-start', minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.55 : 1 })}
          >
            <PenCross size={18} />
            <T size={12} color={C.danger} w={600}>{tplName(tp)}</T>
          </Pressable>
        ))}
      </View>

      {s.active.map((k) => {
        const c = CRIT_BY_KEY[k];
        if (!c) return null;
        const chosen = s.vals[k] || [];
        const mode = s.modes[k] || 'any';
        return (
          <View key={k} ref={(el) => void (el ? critRows.current.set(k, el) : critRows.current.delete(k))}>
          <View style={{ paddingTop: 12, borderTopWidth: 1, borderColor: C.line, gap: 10 }}>
            <Row gap={8}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <H size={22}>{c.label[lang]}</H>
                <T size={11} color={C.muted} w={600} style={{ letterSpacing: 1 }}>{groupName(c.group).toUpperCase()}</T>
              </View>
              <Pressable
                onPress={(e) => removeCrit(k, e.currentTarget)}
                accessibilityRole="button"
                accessibilityLabel={'×  ' + c.label[lang]}
                style={{ width: 36 * kk, height: 36 * kk, borderRadius: 18 * kk, borderWidth: 1, borderColor: lines.chip, backgroundColor: fills.button(), alignItems: 'center', justifyContent: 'center' }}
              >
                <PenCross size={18} color={fills.cross} />
                <Rub line={lines.chip} />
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
              {[...c.options.filter((op) => (front.vals[k] || []).includes(op.id)), ...c.options.filter((op) => !(front.vals[k] || []).includes(op.id))].map((op) => {
                const on = chosen.includes(op.id);
                return <Chip key={op.id} small label={op[lang]} on={on} onPress={() => setVals(k, on ? chosen.filter((x) => x !== op.id) : [...chosen, op.id])} />;
              })}
            </Row>
          </View>
          </View>
        );
      })}

      <View ref={pickRef} {...mark('kriterij')} style={{ alignSelf: 'flex-start' }}>
        <Chip small dashed label={picker ? t('closeList') : t('addCriterion')} onPress={() => setPicker(!picker)} />
      </View>
      {picker ? (
        <View {...boxed(plain)} style={{ gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: lines.box, backgroundColor: fills.box(PANEL) }}>
          {/* razine i brojač dijele redak: na uskom zaslonu razine dobiju koliko im treba (i manja slova), ne preklapaju se */}
          <View onLayout={(e) => setLvRow(Math.floor(e.nativeEvent.layout.width))} style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: C.line }}>
            {LEVELS.map((lv, i) => {
              const on = lvl === i + 1;
              return (
                <Pressable key={i} onPress={() => setLvl((i + 1) as Level)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ ...(lvFit.equal ? { flex: 1 } : { flexGrow: 1, flexShrink: 0, flexBasis: 'auto' }), minHeight: 40, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ paddingVertical: 6, paddingHorizontal: 4, borderBottomWidth: 2, borderColor: on ? pal.sel : 'transparent' }}>
                    <Text style={[body(600), { fontSize: lvFit.size, color: on ? pal.selText : C.muted }]}>{tr(lv, lang)}</Text>
                  </View>
                </Pressable>
              );
            })}
            {/* dodani filtri / kategorije na odabranoj razini */}
            <T size={12} color={C.muted} w={600} onLayout={(e) => setLvCount(Math.ceil(e.nativeEvent.layout.width))} style={{ paddingLeft: 6, paddingTop: 6, flexShrink: 0 }}>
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
      {results.length ? <ResultRows list={results} limit={shown} byWine={byWine} ratings={ratings} active={s.active} onPhoto={setViewer} /> : null}
      <PhotoViewer uri={viewer ? viewer.uri : null} fallback={viewer?.fallback} caption={viewer?.own ? undefined : t('offCredit')} onClose={() => setViewer(null)} />
      {results.length > shown ? <Chip dashed label={t('showMore', { n: results.length - shown })} onPress={() => setShown(shown + 30)} /> : null}
      {!results.length ? <T size={14} color={C.muted}>{t('noResults')}</T> : null}
      <View style={{ gap: 8, alignItems: 'center', paddingTop: 10 }}>
        <T size={13} color={C.muted}>{t('notFound')}</T>
        <Btn label={t('addWine')} kind="ghost" onPress={() => { startNewReview(scanPhoto, fields, false); setScanMsg(null); openPage('/analiza/nova'); }} />
      </View>
    </BatonScroll>
    </View>
    </FocusPause>
    </PlainCtx.Provider>
  );
}

// navigacija pri svakoj promjeni kartice preda novi opis rute; ekran ga ne koristi (sve čita iz kuka),
// pa se zbog toga ne slaže iznova – listanje kartica ostaje glatko
export default memo(SearchTab, () => true);
