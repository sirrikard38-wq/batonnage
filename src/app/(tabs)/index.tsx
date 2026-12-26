import { useFocusEffect, useIsFocused, usePathname } from 'expo-router';
import { whenIdle } from '../../logic/idle';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReviewEditor } from '../../components/ReviewEditor';
import { PlainCtx, T } from '../../components/ui';
import { GlassCard, GlassTitle } from '../../components/AnalizaHero';
import { EdgeBlur, edgeLevel } from '../../components/EdgeScroll';
import { useIntroDone } from '../../logic/intro';
import { lookFromAnswers } from '../../logic/wineLook';
import { makeStage } from '../../logic/stage';
import { useTabHides, useTabVisits } from '../../logic/tabAway';
import { matchCatalog } from '../../logic/catalogMatch';
import { deletePhoto, scanLabel } from '../../store/photos';
import { StartedDrafts } from '../../components/StartedDrafts';
import { BatonScroll } from '../../components/BatonScroll';
import { BgHandle, LiveBackground, WineBackdrop } from '../../components/LiveBackground';
import { FocusPause } from '../../components/FocusPause';
import { claimNav, openPage } from '../../logic/nav';
import { animIn, animOut, clearAnim, holdGlide, nativeBackAnim } from '../../components/pageAnim';
import { clearEdge, pushBackLayer } from '../../components/edgeBack';
import { useT } from '../../i18n';
import { allWines, draftStarted, draftWine, useApp } from '../../store';
import { C, MAX_W } from '../../theme';


// poruka skeniranja: dva retka, mjesto je rezervirano i kad je nema (popis se ne pomakne kad poruka dođe)
const MSG_H = 34;

function ReviewTab() {
  const { t, lang } = useT();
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
  // polja tražilice vina (naziv, sorta, vrsta, vinarija, berba, alkohol, ocjena, cijena)
  // vino ostaje otvoreno (i kad se mijenjaju kartice) dok se ne spremi; aplikacija kreće od popisa vina
  const reviewOpen = useApp((s) => s.reviewOpen);
  const openSeq = useApp((s) => s.openSeq);
  const setReviewOpen = useApp((s) => s.setReviewOpen);
  // vino analize u izradi (za novo vino složeno od upisanih podataka; pravo vino nastaje pri spremanju)
  const current = useMemo(() => draftWine(draft, myWines, catalog), [draft, myWines, catalog]);
  const wine = reviewOpen ? current : undefined;
  const look = useMemo(() => (wine ? lookFromAnswers(wine.type || draft.type, draft.values, draft.level, draft.glass) : undefined), [wine, draft.type, draft.values, draft.level, draft.glass]);
  // vrh otvorene analize: čaša u pozadini stoji iza njega („Suton”)
  const [stage] = useState(makeStage);
  // popis vina i otvorena analiza leže jedno na drugome; prijelaz među njima je gladak (pageAnim)
  const listBox = useRef<React.ComponentRef<typeof View>>(null);
  const editorBox = useRef<React.ComponentRef<typeof View>>(null);
  // pozadine leže jedna na drugoj: popisa (etiketa s lozom) je uvijek ispod, a otvorenog vina iznad nje blijedi
  const listBg = useRef<BgHandle>(null);
  const wineBg = useRef<React.ComponentRef<typeof View>>(null);
  const [covered, setCovered] = useState(false);
  // poruka skeniranja ispod čaša (provjera slike, čitanje etikete, greška)
  const [scanMsg, setScanMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  // čim se dodirne vino ili „Nova analiza”, popis počne blijedjeti – i dok se analiza još slaže
  // (poruka skeniranja pripada popisu: odlaskom s njega nestaje)
  const leaveList = useCallback(() => {
    setScanMsg(null);
    animOut(listBox.current as unknown as HTMLElement | null, 'left', true);
  }, []);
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
            stage={stage}
            // natrag (povlačenje udesno na prvoj kategoriji, gumb ← ili natrag u pregledniku): na popis vina; nacrt ostaje
            onExit={exitReview}
            backButton
            onSave={saveReview}
          />
        </BatonScroll>
      ) : null,
    [editorWine, draft, openSeq, width, insets.top, setDraft, exitReview, saveReview, stage],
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
      // (loza na popisu raste ispočetka dok pozadina vina iznad nje blijedi)
      listBg.current?.restart();
      // (popis se pojavi tek kad analiza izblijedi – slova se ne preklapaju)
      animOut(ed, 'right', true, 190, 'cubic-bezier(.3,0,.5,1)');
      animIn(list, 'left', 120);
    }
  }, [shown]);
  // povlačenje s lijevog ruba (iPhone) u otvorenoj analizi: analiza klizi za prstom, ispod je živi popis vina
  const tabOn = useIsFocused();
  useEffect(() => {
    if (Platform.OS !== 'web' || !shown || !tabOn) return;
    return pushBackLayer({
      el: () => editorBox.current as unknown as HTMLElement | null,
      // (analiza nema svoju podlogu: pri povlačenju blijedi, a popis se pojavljuje; s prstom blijedi i pozadina vina)
      fadeOver: () => listBox.current as unknown as HTMLElement | null,
      backdrop: () => wineBg.current as unknown as HTMLElement | null,
      reveal: (on) => {
        const list = listBox.current as unknown as HTMLElement | null;
        const ed = editorBox.current as unknown as HTMLElement | null;
        if (!list || !ed) return false;
        if (on) {
          clearAnim(list);
          clearAnim(ed);
          listBg.current?.restart();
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
  // skeniranje etikete: prepoznato vino iz baze otvara analizu tog vina, nepoznato novu analizu s tom slikom
  // (i nazivom pročitanim s etikete)
  // je li kartica Analiza i dalje na vrhu (za kraj skeniranja, koje traje nekoliko sekundi)
  const onTopRef = useRef(onTop);
  useEffect(() => {
    onTopRef.current = onTop;
  });
  const scanNow = async () => {
    if (!claimNav()) return;
    setScanMsg(null);
    const seq = useApp.getState().openSeq;
    // Analiza se otvara samo ako je korisnik i dalje ovdje, na popisu: ako je u međuvremenu sam otvorio drugu
    // analizu ili otišao na drugu karticu, skenirano se ne gura preko toga (slika se odbaci).
    const here = () => useApp.getState().openSeq === seq && !useApp.getState().reviewOpen && onTopRef.current;
    const res = await scanLabel('library', here);
    if (!res || 'error' in res) {
      setScanMsg(res && here() ? { bad: true, text: res.error === 'permission' ? t('photoPermission') : res.error === 'dark' ? t('photoDark') : res.error === 'bright' ? t('photoBright') : res.error === 'blurry' ? t('photoBlurry') : res.error === 'nobottle' ? t('photoNoBottle') : res.error === 'nsfw' ? t('photoNsfw') : t('photoFailed') } : null);
      return;
    }
    const info = res.info;
    const st = useApp.getState();
    const hit = info.text ? matchCatalog(info.text, allWines(st.myWines, st.catalog)) : undefined;
    if (!here()) {
      void deletePhoto(res.id);
      return;
    }
    claimNav();
    leaveList();
    if (hit) startReview(hit.id, res.id);
    else startNewReview(res.id, info.name || '');
  };
  const scanRef = useRef(scanNow);
  useEffect(() => {
    scanRef.current = scanNow;
  });
  const scan = useCallback(() => void scanRef.current(), []);
  // pri svakom povratku na karticu Analiza prvo slovo naslova se iscrta iznova
  const visits = useTabVisits('index');
  // kartica je otišla s ekrana: ukrasno slovo naslova se isprazni (pri povratku se iscrtava iz praznog)
  const hides = useTabHides('index');
  // stara poruka skeniranja (npr. greška) ne čeka na povratak na karticu
  const [msgVisit, setMsgVisit] = useState(visits);
  if (msgVisit !== visits) {
    setMsgVisit(visits);
    if (scanMsg) setScanMsg(null);
  }
  // Visina vidljivog dijela, sadržaja i pomaka: veličina čaša prati vidljivu visinu, a zamućenje pri dnu pokazuje
  // da ispod ima još započetih analiza – stišava se kako se priđe kraju.
  // Magla ne prekriva prvi red započetih analiza: dok je on pri dnu vidljivog dijela, magla je samo u prostoru
  // ispod njega (najmanje 16 px), pa se nazivi čitaju (row = dno prvog reda u sadržaju popisa).
  const sizes = useRef({ vh: 0, ch: 0, y: 0, dy: 0, fr: 0 });
  const [vh, setVh] = useState(0);
  const [below, setBelow] = useState<number | undefined>(undefined); // (undefined = visina još nije poznata)
  const [fogW, setFogW] = useState(0);
  const measure = useCallback((p: { vh?: number; ch?: number; y?: number; dy?: number; fr?: number }) => {
    Object.assign(sizes.current, p);
    const q = sizes.current;
    if (p.vh !== undefined) setVh(Math.round(p.vh));
    setBelow(q.vh ? edgeLevel(q.ch - q.vh - q.y) : undefined);
    const full = Math.max(56, Math.round(q.vh * 0.13));
    setFogW(q.fr ? Math.max(16, Math.min(full, Math.round(q.vh - (q.dy + q.fr - q.y)))) : full);
  }, []);
  // „Skeniraj” i „Nova analiza” (karta s dvije čaše) stoje oko sredine zaslona, vodoravno točno u sredini; naslov je
  // iznad, započete analize ispod. Čaše su što veće (najviše 154 – od 21. 12. 20 % veće), ali tako da karta stane ispod
  // naslova; na niskom zaslonu se smanje (najmanje 101; samo kad inače prvi red započetih analiza ne bi stao, do 64).
  // (karta = natpis 30 + čaša + razmak 16 + čaša + natpis 30, pa je pola karte čaša + 38)
  const screenH = useWindowDimensions().height;
  const [titleH, setTitleH] = useState(118);
  const titleBottom = insets.top + 18 + titleH;
  // kad ima započetih analiza, ispod karte moraju stati naslov „Nastavi analizu” i prvi red (iznad donje trake):
  // razmak 16 + naslov ~40 + 8 + prvi red (+ malo zraka), pa se čaše na niskom zaslonu smanje
  // (i dok obrisana zadnja još stoji kao „Obrisano · Vrati”: tek kad nestane, čaše i loza dobiju to mjesto)
  const started = useApp((s) => [s.draft, ...s.drafts].some(draftStarted));
  const [shownDrafts, setShownDrafts] = useState(started);
  const hasDrafts = started || shownDrafts;
  // (tada čaše i natpisi s mjesta na kojem jesu glatko dođu na novo, u novoj veličini)
  const glide = useRef<(() => void) | null>(null);
  const shownNow = useRef(started);
  const onDraftsShown = useCallback((on: boolean) => {
    if (on === shownNow.current) return;
    shownNow.current = on;
    if (!on) glide.current = holdGlide(listBox.current as unknown as HTMLElement | null);
    setShownDrafts(on);
  }, []);
  useLayoutEffect(() => {
    glide.current?.();
    glide.current = null;
  }, [hasDrafts]);
  const roomAbove = Math.floor(screenH / 2 - titleBottom - 10 - 38);
  const roomBelow = hasDrafts && vh ? Math.floor(vh - screenH / 2 - 38 - 124) : 999;
  // Karta je malo iznad sredine zaslona: razmak od naslova je pola onoga koji bi bio da je karta točno u sredini
  // (bliže riječi „Analiza”), a do „Nastavi analizu” ostaje jasan razmak.
  const gapFor = (g: number) => Math.max(12, Math.round((screenH / 2 - (g + 38) - titleBottom) / 2));
  // Na niskom zaslonu (npr. 320 × 568) ni čaše od 84 px ne ostave mjesta za prvi red: tada se smanje dalje (do 64),
  // da red bude iznad donje trake (izmjereno: od dna karte do dna prvog reda, bez poruke skeniranja).
  const draftsGap = Math.round(Math.max(28, Math.min(56, screenH * 0.05)));
  // (od dna karte do dna prvog reda: razmak 8 ispod karte, 16 u popisu, draftsGap, pa naslov i prvi red)
  const [firstRow, setFirstRow] = useState(0);
  const rowGap = firstRow ? 8 + 16 + draftsGap + firstRow : 0;
  let glassH = Math.max(101, Math.min(154, roomAbove, roomBelow));
  if (hasDrafts && vh && rowGap) while (glassH > 64 && titleBottom + gapFor(glassH) + 2 * glassH + 76 + rowGap > vh - 20) glassH--;
  const cardGap = gapFor(glassH);
  const onFirstRow = useCallback(
    (v: number) => {
      setFirstRow(v);
      measure({ fr: v });
    },
    [measure],
  );
  // gravirano prvo slovo naslova „Nastavi analizu” iscrta se pri svakom povratku na karticu i kad uvod završi
  // (dotad bi se crtalo ispod uvoda, pa se ne bi vidjelo)
  const introN = useIntroDone();
  // popis vina ostaje učitan i dok je analiza otvorena (samo je skriven): povratak na popis je trenutan,
  // bez ponovnog slaganja cijelog popisa i pozadine
  const chooser = useMemo(
    () => (
          <BatonScroll
            key="chooser"
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={32}
            onLayout={(e) => measure({ vh: e.nativeEvent.layout.height })}
            onContentSizeChange={(_w, ch) => measure({ ch })}
            onScroll={(e) => measure({ y: e.nativeEvent.contentOffset.y })}
            contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}
          >
            {/* naslov s graviranim prvim slovom i „karta” s dvije čaše u sredini zaslona */}
            <View>
              <View {...({ dataSet: { glide: '1' } } as object)} onLayout={(e) => setTitleH(Math.round(e.nativeEvent.layout.height))}>
                <GlassTitle text={t('tabReview')} />
              </View>
              <View style={{ marginTop: cardGap, gap: 8 }}>
                <GlassCard
                  glass={glassH}
                  width={Math.round(glassH * 0.84)}
                  scanLabel={t('scan')}
                  newLabel={t('newReview')}
                  onScan={scan}
                  onNew={() => {
                    if (!claimNav()) return;
                    leaveList();
                    // etiketa skenirana u Traži koja još čeka analizu ide u ovu (vlastita fotografija ima prednost pred slikom iz baze)
                    startNewReview(useApp.getState().scanPhoto);
                  }}
                />
                {/* (spremnik je uvijek tu, pa čitač zaslona javi svaku novu poruku; greška se javlja odmah) */}
                {/* (mjesto za poruku uvijek je rezervirano za dva retka, pa se popis ne pomakne kad poruka dođe) */}
                <View accessibilityLiveRegion="polite" style={{ minHeight: MSG_H }}>
                  {scanMsg ? (
                    <T size={12} center color={scanMsg.bad ? C.danger : C.text2} accessibilityRole={scanMsg.bad ? 'alert' : undefined}>
                      {scanMsg.text}
                    </T>
                  ) : null}
                </View>
              </View>
            </View>
            {/* započete analize odmah ispod čaša: sve se čuvaju; dodir na naziv nastavlja, križić uz naziv briše
                (kad ih je više nego što stane, zamućenje pri dnu pokazuje da ispod ima još) */}
            <View style={{ marginTop: draftsGap - MSG_H }} onLayout={(e) => measure({ dy: Math.round(e.nativeEvent.layout.y) })}>
              <StartedDrafts onOpen={openDraft} replay={visits} hold={!introN} blankOn={hides} onFirstRow={onFirstRow} onShown={onDraftsShown} />
            </View>
          </BatonScroll>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [insets.top, lang, openDraft, startNewReview, leaveList, glassH, cardGap, draftsGap, scanMsg, scan, measure, visits, introN, hides, onFirstRow, onDraftsShown],
  );

  return (
    // svako otvaranje vina je nova stranica (od samog vrha), ne nastavlja se gdje se zadnje bilo
    // (ključ je samo redni broj otvaranja: kad se novo vino prepozna s etikete i poveže s bazom, analiza ostaje gdje jest)
    <PlainCtx.Provider value={plain}>
    <View style={{ flex: 1 }}>
    {/* živa pozadina: na popisu tamna vinska etiketa sa zlatnom lozom (kad nema započetih analiza, grane popune i prazno
        mjesto ispod čaša); dok je analiza otvorena, preko nje je čaša tog vina koja se gradi s odgovorima (boja,
        bistroća, suze, mjehurići; vino raste s brojem odgovora) */}
    <LiveBackground kind="etiketa" idle={covered} handleRef={listBg} roomTop={hasDrafts || !vh ? null : titleBottom + cardGap + 2 * glassH + 76} />
    <WineBackdrop on={!!wine} look={look} stage={stage} box={wineBg} onCover={setCovered} />
    {/* skriveni dio ostaje iste veličine (samo proziran i bez dodira), pa se pri prebacivanju ništa ne mjeri iznova */}
    <View ref={listBox} style={[StyleSheet.absoluteFill, { opacity: wine ? 0 : 1 }]} pointerEvents={wine ? 'none' : 'auto'} aria-hidden={!!wine}>
      <FocusPause hidden={!!wine} tab="index">{chooser}</FocusPause>
      {/* ispod ima još (započete analize): magla pri dnu, jača što je više skriveno */}
      <EdgeBlur side="b" level={below} width={fogW || Math.max(56, Math.round(vh * 0.13))} />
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
