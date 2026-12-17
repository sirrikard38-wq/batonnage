import { useFocusEffect, useIsFocused, usePathname } from 'expo-router';
import { whenIdle } from '../../logic/idle';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReviewEditor } from '../../components/ReviewEditor';
import { boxed, Btn, H, Label, PlainCtx, T, TapRow, useGold, useLines } from '../../components/ui';
import { WineList } from '../../components/WineList';
import { EMPTY_FIELDS, WineFields } from '../../logic/wineFilter';
import { useTabResets } from '../../logic/tabAway';
import { StartedDrafts } from '../../components/StartedDrafts';
import { MyReviews } from '../../components/MyReviews';
import { BatonScroll } from '../../components/BatonScroll';
import { LiveBackground } from '../../components/LiveBackground';
import { FocusPause } from '../../components/FocusPause';
import { claimNav, openPage } from '../../logic/nav';
import { animIn, animOut, clearAnim, nativeBackAnim } from '../../components/pageAnim';
import { clearEdge, pushBackLayer } from '../../components/edgeBack';
import { WeekPoints } from '../../components/WeekPoints';
import { useT } from '../../i18n';
import { NEW_WINE } from '../../logic/types';
import { today } from '../../logic/quiz';
import { allReviews, allWines, draftWine, useApp } from '../../store';
import { C, MAX_W } from '../../theme';

/** Boja etikete u pozadini prema vrsti vina (kao na ikoni aplikacije). */
const LABEL_RGB: Record<string, [number, number, number]> = { crno: [139, 35, 67], bijelo: [176, 138, 52], rose: [184, 82, 96], pjenusavo: [168, 140, 70], desertno: [181, 110, 40] };
const labelColour = (type?: string | null): [number, number, number] => LABEL_RGB[type || 'crno'] || LABEL_RGB.crno;

function ReviewTab() {
  const { t, lang } = useT();
  const gold = useGold();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const draft = useApp((s) => s.draft);
  const setDraft = useApp((s) => s.setDraft);
  const saveDraft = useApp((s) => s.saveDraft);
  const startReview = useApp((s) => s.startReview);
  const startNewReview = useApp((s) => s.startNewReview);
  const resumeDraft = useApp((s) => s.resumeDraft);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const catalogState = useApp((s) => s.catalogState);
  const myReviews = useApp((s) => s.myReviews);
  // polja tražilice vina (naziv, sorta, vrsta, vinarija, berba, alkohol, ocjena, cijena)
  const [fields, setFields] = useState<WineFields>(EMPTY_FIELDS);
  const [mineOpen, setMineOpen] = useState(false);
  // nakon više od minute odsutnosti s kartice: tražilica i filteri kreću prazni, a sve rastvoreno se zatvori
  const resets = useTabResets('index');
  const [seenReset, setSeenReset] = useState(resets);
  if (seenReset !== resets) {
    setSeenReset(resets);
    setFields(EMPTY_FIELDS);
    setMineOpen(false);
  }
  const quizLeft = useApp((s) => s.quiz.lastDone !== today());
  // vino ostaje otvoreno (i kad se mijenjaju kartice) dok se ne spremi; aplikacija kreće od popisa vina
  const reviewOpen = useApp((s) => s.reviewOpen);
  const openSeq = useApp((s) => s.openSeq);
  const setReviewOpen = useApp((s) => s.setReviewOpen);
  const wines = useMemo(() => allWines(myWines, catalog), [myWines, catalog]);
  // vino analize u izradi (za novo vino složeno od upisanih podataka; pravo vino nastaje pri spremanju)
  const current = useMemo(() => draftWine(draft, myWines, catalog), [draft, myWines, catalog]);
  const wine = reviewOpen ? current : undefined;
  // popis vina i otvorena analiza leže jedno na drugome; prijelaz među njima je gladak (pageAnim)
  const listBox = useRef<React.ComponentRef<typeof View>>(null);
  const editorBox = useRef<React.ComponentRef<typeof View>>(null);
  // čim se dodirne vino ili „Nova analiza”, popis počne blijedjeti – i dok se analiza još slaže
  const leaveList = useCallback(() => animOut(listBox.current as unknown as HTMLElement | null, 'left', true), []);
  const open = useCallback(
    (id: string) => {
      if (!claimNav()) return;
      leaveList();
      if (id === NEW_WINE) setReviewOpen(true);
      else startReview(id);
    },
    [leaveList, setReviewOpen, startReview],
  );
  // nastavak započete analize iz popisa „Nastavi analizu”
  const openDraft = useCallback(
    (id: string) => {
      if (!claimNav()) return;
      leaveList();
      resumeDraft(id);
    },
    [leaveList, resumeDraft],
  );

  // web/Android: otvoreno vino dodaje korak u povijest, pa gumb natrag na ovoj kartici vraća na popis vina
  const wid = wine?.id;
  // oznaka se postavlja tek kad i adresa u pregledniku pokazuje ovu karticu: pri zatvaranju npr. stranice vina
  // usmjerivač je već ovdje, a preglednik se tek vraća korak natrag – ta bi „natrag” inače zatvorila vino
  const path = usePathname();
  const onTop = path === '/';
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'web' || !wid || !onTop) return;
      const marked = () => !!(window.history.state && (window.history.state as { __bat?: string }).__bat);
      const stacked = () => /\/(vino|analiza|skola|kviz)(\/|$)/.test(window.location.pathname);
      let here = '';
      const onPop = () => {
        // natrag s našeg koraka (ista kartica, bez oznake) zatvara vino; natrag na drugu karticu ga ostavlja
        if (here && window.location.pathname === here && !marked()) setReviewOpen(false);
      };
      let tries = 0;
      const arm = () => {
        if (stacked() && tries++ < 20) return void (timer = setTimeout(arm, 50));
        if (!marked()) window.history.pushState({ ...(window.history.state || {}), __bat: wid }, '', window.location.href);
        here = window.location.pathname;
        window.addEventListener('popstate', onPop);
      };
      let timer: ReturnType<typeof setTimeout> | null = setTimeout(arm, 0);
      return () => {
        if (timer) clearTimeout(timer);
        window.removeEventListener('popstate', onPop);
      };
    }, [wid, onTop, setReviewOpen])
  );


  const exitReview = useCallback(() => (Platform.OS === 'web' && (window.history.state as { __bat?: string } | null)?.__bat ? window.history.back() : setReviewOpen(false)), [setReviewOpen]);
  const saveReview = useCallback(
    (pub: boolean, rating?: number) => {
      setDraft({ public: pub, rating });
      const r = saveDraft();
      if (r.ok) {
        const to = { pathname: '/vino/[id]' as const, params: { id: r.wineId, saved: '1' } };
        // korak „otvorena analiza” u povijesti se prvo makne, pa natrag sa stranice vina ide ravno na popis
        if (Platform.OS === 'web' && (window.history.state as { __bat?: string } | null)?.__bat) {
          const go = () => {
            window.removeEventListener('popstate', go);
            setTimeout(() => openPage(to), 0);
          };
          window.addEventListener('popstate', go);
          window.history.back();
        } else openPage(to);
        return null;
      }
      return r.missing;
    },
    [setDraft, saveDraft],
  );

  // zatvorena analiza se prvo samo sakrije (povratak na popis je odmah), a makne se tek kad je aplikacija mirna
  const [linger, setLinger] = useState(false);
  useEffect(() => {
    if (wine) {
      const id = setTimeout(() => setLinger(true), 0);
      return () => clearTimeout(id);
    }
    if (!linger) return;
    // (prvo neka analiza glatko izblijedi, pa se tek onda makne – i to kad aplikacija miruje, ne usred pokreta)
    return whenIdle(() => setLinger(false), 320, 2500);
  }, [wine, linger]);
  const editorWine = wine || (linger ? current : undefined);
  // otvorena analiza (i ona koja se upravo zatvara, dok ne nestane): crta se iznova samo kad se nešto u njoj promijeni
  const shown = !!wine;
  const editor = useMemo(
    () =>
      editorWine ? (
        <BatonScroll key={`open:${openSeq}`} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 24 }}>
          <ReviewEditor
            key={openSeq}
            wine={editorWine}
            draft={draft}
            onChange={setDraft}
            mode="new"
            width={width}
            // natrag (povlačenje udesno na prvoj kategoriji, gumb ← ili natrag u pregledniku): na popis vina; nacrt ostaje
            onExit={exitReview}
            backButton
            onSave={saveReview}
          />
        </BatonScroll>
      ) : null,
    [editorWine, draft, openSeq, width, insets.top, setDraft, exitReview, saveReview],
  );

  // skriveni dio se ne može ni fokusirati (npr. strelicama na tipkovnici iPhonea): preglednik ga preskače
  // glatki prijelaz popis ↔ analiza: analiza doklizi zdesna dok popis blijedi; natrag obratno
  const seenShown = useRef<boolean | null>(null);
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const list = listBox.current as unknown as HTMLElement | null;
    const ed = editorBox.current as unknown as HTMLElement | null;
    const first = seenShown.current === null;
    const changed = seenShown.current !== shown;
    seenShown.current = shown;
    if (first || !changed) return;
    // (analiza povučena s ruba ostala je pomaknuta udesno: sad je skrivena, pa se vrati na mjesto)
    if (!shown) clearEdge(ed);
    if (nativeBackAnim()) {
      // natrag je odradila gesta (iPhoneova ili naša s ruba) – ono ispod je već na ekranu
      clearAnim(list);
      clearAnim(ed);
      return;
    }
    if (shown) {
      // (popis već blijedi od dodira; ako ne, sad)
      if (!list?.getAnimations?.().some((a) => a.id === 'bt-page')) animOut(list, 'left', true);
      animIn(ed, 'right');
    } else {
      animIn(list, 'left');
      animOut(ed, 'right', true, 190);
    }
  }, [shown]);
  // povlačenje s lijevog ruba (iPhone) u otvorenoj analizi: analiza klizi za prstom, ispod je živi popis vina
  const tabOn = useIsFocused();
  useEffect(() => {
    if (Platform.OS !== 'web' || !shown || !tabOn) return;
    return pushBackLayer({
      el: () => editorBox.current as unknown as HTMLElement | null,
      // (analiza i popis dijele istu pozadinu: analiza pri povlačenju blijedi, a popis se pojavljuje)
      fadeOver: () => listBox.current as unknown as HTMLElement | null,
      reveal: (on) => {
        const list = listBox.current as unknown as HTMLElement | null;
        const ed = editorBox.current as unknown as HTMLElement | null;
        if (!list || !ed) return false;
        if (on) {
          clearAnim(list);
          clearAnim(ed);
        } else {
          // odustajanje: sve kako je bilo (analiza vidljiva, popis skriven)
          list.style.opacity = '0';
          ed.style.opacity = '1';
        }
        return true;
      },
      commit: exitReview,
    });
  }, [shown, tabOn, exitReview]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const set = (r: React.RefObject<React.ComponentRef<typeof View> | null>, off: boolean) => {
      const el = r.current as unknown as HTMLElement | null;
      if (el) el.toggleAttribute('inert', off);
    };
    set(listBox, shown);
    set(editorBox, !shown);
  });
  // bez ispune okvira (čaša i boca u kutu): samo obrubi i tekst preko pozadine – i na popisu i u analizi
  const plain = useApp((st) => st.traziPlain);
  const lines = useLines();
  const pickWine = useCallback((x: { id: string }) => open(x.id), [open]);
  // popis vina ostaje učitan i dok je analiza otvorena (samo je skriven): povratak na popis je trenutan,
  // bez ponovnog slaganja cijelog popisa i pozadine
  const chooser = useMemo(
    () => (
          <BatonScroll key="chooser" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -12, zIndex: 5 }}>
              <Label>{t('newReview').toUpperCase()}</Label>
              {/* desni kut: bodovi iz kviza ovaj tjedan */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <WeekPoints />
              </View>
            </View>
            <H size={32}>{t('chooseWine')}</H>
            {/* započete analize: sve se čuvaju; dodir na naziv nastavlja, ikona uz naziv briše */}
            <StartedDrafts onOpen={openDraft} />
            {/* podsjetnik na dnevni kviz dok nije riješen */}
            {quizLeft ? (
              <TapRow onPress={() => openPage('/kviz')} accessibilityRole="button" {...boxed(plain)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: gold, backgroundColor: plain ? 'transparent' : pressed ? C.panel2 : C.panel })}>
                <T size={13} color={C.text2} style={{ flex: 1 }}>{t('quizReminder')}</T>
                <T size={16} color={C.gold}>→</T>
              </TapRow>
            ) : null}
            {/* natpis + ~40 točaka sa svake strane, na sredini */}
            <Btn label={t('addWine')} liquidBoost={1.2} style={{ alignSelf: 'center', paddingHorizontal: 40 }} onPress={() => { if (!claimNav()) return; leaveList(); startNewReview(null, fields); }} />
            {/* moje analize (sklopivo): javno / privatno, sortiranje i filteri – isto kao u Podrumu */}
            {myReviews.length ? (
              <View style={{ gap: 12 }}>
                <Pressable onPress={() => setMineOpen(!mineOpen)} accessibilityRole="button" accessibilityState={{ expanded: mineOpen }} {...boxed(plain)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: lines.box, backgroundColor: plain ? 'transparent' : C.panel }}>
                  <Label>{t('myAnalyses').toUpperCase()} · {myReviews.length}</Label>
                  <T size={14} color={C.muted}>{mineOpen ? '▴' : '▾'}</T>
                </Pressable>
                {mineOpen ? <MyReviews key={resets} /> : null}
              </View>
            ) : null}
            <WineList key={resets} wines={wines} reviews={allReviews(myReviews)} fields={fields} onFields={setFields} onPick={pickWine} />
            <View style={{ height: 8 }} />
            {catalogState === 'loading' ? <T size={12} color={C.muted} center>{t('catalogLoading')}</T> : catalogState === 'error' ? <T size={12} color={C.danger} center>{t('catalogError')}</T> : null}
            <T size={11} color={C.dim} center>{t('offCredit')}</T>
          </BatonScroll>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fields, wines, myReviews, mineOpen, quizLeft, catalogState, insets.top, lang, openDraft, pickWine, startNewReview, plain, lines, leaveList, resets],
  );


  return (
    // svako otvaranje vina je nova stranica (od samog vrha), ne nastavlja se gdje se zadnje bilo
    // (ključ je samo redni broj otvaranja: kad se novo vino prepozna s etikete i poveže s bazom, analiza ostaje gdje jest)
    <PlainCtx.Provider value={plain}>
    <View style={{ flex: 1 }}>
    {/* živa pozadina: tamna vinska etiketa sa zlatnom lozom; dok se ocjenjuje vino, u boji tog vina */}
    <LiveBackground kind="etiketa" colour={wine ? labelColour(draft.type) : undefined} />
    {/* skriveni dio ostaje iste veličine (samo proziran i bez dodira), pa se pri prebacivanju ništa ne mjeri iznova */}
    <View ref={listBox} style={[StyleSheet.absoluteFill, { opacity: wine ? 0 : 1 }]} pointerEvents={wine ? 'none' : 'auto'} aria-hidden={!!wine}>
      <FocusPause hidden={!!wine} tab="index">{chooser}</FocusPause>
    </View>
    {editor ? (
      <View ref={editorBox} style={[StyleSheet.absoluteFill, { opacity: shown ? 1 : 0 }]} pointerEvents={shown ? 'auto' : 'none'} aria-hidden={!shown}>
        <FocusPause hidden={!shown}>{editor}</FocusPause>
      </View>
    ) : null}
    </View>
    </PlainCtx.Provider>
  );
}

// navigacija pri svakoj promjeni kartice preda novi opis rute; ekran ga ne koristi (sve čita iz kuka),
// pa se zbog toga ne slaže iznova – listanje kartica ostaje glatko
export default memo(ReviewTab, () => true);
