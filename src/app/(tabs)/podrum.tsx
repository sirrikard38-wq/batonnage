import { router } from 'expo-router';
import { FocusPause } from '../../components/FocusPause';
import React, { memo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import { BackupRow } from '../../components/BackupRow';
import { BatonScroll } from '../../components/BatonScroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { AccentHues } from '../../components/AccentHues';
import { CorkLabel, Corkscrew, LogoMark, PourOut } from '../../components/parts';
import { HWheel } from '../../components/HWheel';
import { CURRENCIES, CurrencyCode } from '../../logic/money';
import { MyReviews } from '../../components/MyReviews';
import { LiveBackground } from '../../components/LiveBackground';
import { boxed, Btn, Chip, FitLine, H, PlainCtx, Row, T, lineFitSize, useChipFit, useFills, useFontsTick, useGold, useLines, usePal } from '../../components/ui';
import { ShapeThumb, StudyPair } from '../../components/StudyShapes';
import { SHAPE_IDS, ShapeId } from '../../logic/podrumShape';
import { TextSizeSlider } from '../../components/TextSizeSlider';
import { WeekPoints } from '../../components/WeekPoints';
import { today } from '../../logic/quiz';
import { studyText } from '../../logic/study';
import { WINE_TYPES } from '../../data/form';
import { mark } from '../../data/savjeti';
import { useT, reviewsLabel } from '../../i18n';
import { useApp } from '../../store';
import { alfa, sjaj } from '../../studio';
import { useTabResets } from '../../logic/tabAway';
import { askTilt, explainTilt } from '../../logic/tilt';
import { MotionDemo } from '../../components/MotionDemo';
import { ACCENT_IDS, ACCENTS, C, head, MAX_W } from '../../theme';

// u kotačiću valuta euro je u sredini, ostale su lijevo i desno od njega
const WHEEL_ORDER = ['GBP', 'CHF', 'SEK', 'USD', 'EUR', 'AUD', 'CAD', 'JPY'];
const WHEEL_CURRENCIES = [...CURRENCIES].sort((a, b) => WHEEL_ORDER.indexOf(a.code) - WHEEL_ORDER.indexOf(b.code));

function CellarTab() {
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const myReviews = useApp((s) => s.myReviews);
  const setLang = useApp((s) => s.setLang);
  const defaultPublic = useApp((s) => s.defaultPublic);
  const setDefaultPublic = useApp((s) => s.setDefaultPublic);
  const resetAll = useApp((s) => s.resetAll);
  const [confirm, setConfirm] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const currencyCode = useApp((s) => s.currency);
  const setCurrencyCode = useApp((s) => s.setCurrencyCode);
  const width = Math.min(useWindowDimensions().width, MAX_W);
  const list = myReviews;

  // bez ispune okvira (čaša i boca u kutu): samo obrubi i tekst preko pozadine
  const temaProzirna = useApp((s) => s.traziPlain);
  const plain = true;
  const setPlain = useApp((s) => s.setTraziPlain);
  const outline = useApp((s) => s.outline);
  // boja teme: naglasna boja aplikacije (zadano zlatna), u bojama vrsta vina
  const accent = useApp((s) => s.accent);
  const setAccent = useApp((s) => s.setAccent);
  const sparkling = useApp((s) => s.sparkling);
  const setSparkling = useApp((s) => s.setSparkling);
  const wineType = (id: string) => WINE_TYPES.find((x) => x.id === id)?.[lang] || id;
  // (boje su uvijek u jednom retku, da se Pjenušavo ispod njih ne pomiješa s bojom)
  const accentFit = useChipFit(ACCENT_IDS.map(wineType), width - 40);
  const gold = useGold();
  // pristup pokretu (nagib mobitela pomiče pozadine): zadano uključen; pri isključivanju kratko objašnjenje
  const motionOn = useApp((s) => s.tiltPref !== false);
  const setTiltPref = useApp((s) => s.setTiltPref);
  const [motionNote, setMotionNote] = useState(false);
  const motionYes = () => {
    setMotionNote(false);
    setTiltPref(true);
    // (iPhone dopuštenje smije dati samo iz dodira – ovo je taj dodir; ako je već dopustio, ništa ne pita.
    // Ako ga iPhone ne da, sada se – jer je korisnik to sam tražio – pokaže kratko objašnjenje.)
    explainTilt(true);
    void askTilt();
  };
  const motionNo = () => {
    if (!motionOn) return;
    setTiltPref(false);
    setMotionNote(true);
  };
  const hints = useApp((s) => s.hints);
  const setHints = useApp((s) => s.setHints);
  const setOutline = useApp((s) => s.setOutline);
  const quiz = useApp((s) => s.quiz);
  // oblik Akademije i kviza: odabrani par ili (Nasumično) nasumični par ovog ulaska u aplikaciju
  const shapePref = useApp((s) => s.podrumShape);
  const shape = useApp((s) => (s.podrumShape === 'blind' ? s.blindShape : s.podrumShape));
  const setShapePref = useApp((s) => s.setPodrumShape);
  const blindTasting = useApp((s) => s.blindTasting);
  const quizLeft = quiz.lastDone !== today();
  // (samo cijele minute: sat akademije dodaje sekunde svakih 5 s, a Podrum se zbog toga ne smije iscrtavati iznova)
  const studiedMin = useApp((s) => Math.floor((s.studySeconds || 0) / 60));
  const scroller = useRef<ScrollViewInstance>(null);
  // čep na dnu postavki: zatvori ih i vrati stranicu na vrh (gdje je vadičep)
  // (zatvaranjem postavki poništava se i „Sigurno? Dodirni ponovno za brisanje.” – inače bi jedan dodir pri
  // idućem otvaranju obrisao sve)
  const closeSettings = () => {
    setSettingsOpen(false);
    setConfirm(false);
    scroller.current?.scrollTo({ y: 0, animated: true });
  };
  // (najširi fontovi na uskom zaslonu: naslov se smanji da oblačić s bodovima stane)
  const nazivVel = lineFitSize('bâtonnage', 30, Math.min(useWindowDimensions().width, MAX_W) - 40 - 34 - 24 - 78, useFontsTick(), { family: String(head.fontFamily), min: 16 });
  const lines = useLines();
  const fills = useFills({ plain });
  // nakon više od minute odsutnosti s kartice rastvorene postavke se zatvore (same postavke ostaju kakve jesu);
  // sortiranje i filteri mojih analiza se ne poništavaju (pamte se u spremištu)
  const podrumResets = useTabResets('podrum');
  const [seenReset, setSeenReset] = useState(podrumResets);
  if (seenReset !== podrumResets) {
    setSeenReset(podrumResets);
    setSettingsOpen(false);
    setConfirm(false);
  }
  return (
    <PlainCtx.Provider value={plain}>
    {/* dok je kartica u pozadini (ili prekrivena), tekuće animacije na njoj miruju */}
    <FocusPause tab="podrum">
    <View style={{ flex: 1 }}>
    {/* živa pozadina: kameni podrum s bačvama koje se pomiču s nagibom mobitela */}
    <LiveBackground kind="podrum" />
    <BatonScroll ref={scroller} stay contentContainerStyle={{ paddingTop: insets.top + 18, paddingHorizontal: 20, paddingBottom: 32, gap: 16 }}>
      {/* zaglavlje je iznad ostatka stranice: oblačić s bodovima (ispod zvjezdice) ne smiju prekriti postavke */}
      <Row gap={12} style={{ zIndex: 10 }}>
        <LogoMark size={34} accent={gold} />
        <H size={nazivVel} style={{ flex: 1 }}>bâtonnage</H>
        {/* bodovi iz kviza ovaj tjedan */}
        <WeekPoints />
      </Row>
      {/* postavke: vadičep i riječ „Postavke” ispod njega – dodir na bilo koje rasklopi redove s odgovorima */}
      <Pressable {...mark('postavke', { dataSet: settingsOpen ? { mir: '1' } : {} })} onPress={() => { if (settingsOpen) setConfirm(false); setSettingsOpen(!settingsOpen); }} accessibilityRole="button" accessibilityLabel={t('settings')} accessibilityState={{ expanded: settingsOpen }} aria-expanded={settingsOpen} style={({ pressed }) => ({ alignSelf: 'center', marginTop: 12, marginBottom: 'calc(16px - 16px * var(--st-raz,1))' as unknown as number, minWidth: 64, alignItems: 'center', opacity: pressed ? 0.75 : 1 })}>
        <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
          <Corkscrew size={44} color={gold} open={settingsOpen} />
        </View>
        <CorkLabel open={settingsOpen} label={t('settings')} color={gold} />
      </Pressable>
      {/* postavke „iscure” iz vadičepa – samo redovi s odgovorima */}
      {/* kapljica seže do vrha podignutog vadičepa (razmak u popisu + prazan dio ispod njega) */}
      <PourOut open={settingsOpen} colour={gold} lift={46}>
        {/* (svaka stavka postavki ima svoj naslov; prvi je malo niže, da ga kapljica iz vadičepa ne dotiče) */}
        <View style={{ alignItems: 'center', gap: 8, marginTop: 12 }}>
          <H size={20}>{t('language')}</H>
          <Row gap={8} wrap center>
            <Chip small label="Hrvatski" on={lang === 'hr'} onPress={() => setLang('hr')} />
            <Chip small label="English" on={lang === 'en'} onPress={() => setLang('en')} />
          </Row>
        </View>
        {/* javno / privatno odnosi se na analize: naslov „Analiza” stoji iznad izbora */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('tabReview')}</H>
          <Row gap={8} wrap center>
            <Chip small label={t('public')} accessibilityLabel={`${t('tabReview')}: ${t('public')}`} on={defaultPublic} onPress={() => setDefaultPublic(true)} />
            <Chip small label={t('private')} accessibilityLabel={`${t('tabReview')}: ${t('private')}`} on={!defaultPublic} onPress={() => setDefaultPublic(false)} />
          </Row>
        </View>
        {/* tema: pozadina elemenata je prozirna (samo obrub i tekst preko žive pozadine – zadano) ili puna */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('theme')}</H>
          <Row gap={8} wrap center>
            <Chip small label={t('themeClear')} accessibilityLabel={`${t('theme')}: ${t('themeClear')}`} on={temaProzirna} onPress={() => setPlain(true)} />
            <Chip small label={t('themeFull')} accessibilityLabel={`${t('theme')}: ${t('themeFull')}`} on={!temaProzirna} onPress={() => setPlain(false)} />
          </Row>
        </View>
        {/* boja teme: naglasna boja cijele aplikacije (ispune odabranog, tekućine, ikone, obrubi u boji) – po vrstama
            vina. Ispod vrsta su nijanse odabrane vrste, a ispod njih, u svojem retku: Pjenušavo – dodatak bilo kojoj boji, dodir ga upali ili ugasi */}
        <View {...mark('p-boja')} style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('accent')}</H>
          <Row gap={accentFit.gap} wrap center>
            {ACCENT_IDS.map((id) => {
              const name = wineType(id);
              return <Chip key={id} small fit={accentFit} dot={ACCENTS[id]} label={name} accessibilityLabel={`${t('accent')}: ${name}`} on={accent === id} onPress={() => setAccent(id)} />;
            })}
          </Row>
          <AccentHues />
          <View style={{ marginTop: 8 }}>
            <Chip small label={wineType('pjenusavo')} accessibilityLabel={`${t('accent')}: ${wineType('pjenusavo')}`} on={sparkling} onPress={() => setSparkling(!sparkling)} />
          </View>
        </View>
        {/* obrub: boja obruba elemenata (odgovori, polja, okviri) – bijela ili crna */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('outline')}</H>
          <Row gap={8} wrap center>
            <Chip small label={t('outlineWhite')} accessibilityLabel={`${t('outline')}: ${t('outlineWhite')}`} on={outline === 'white'} onPress={() => setOutline('white')} />
            <Chip small label={t('outlineBlack')} accessibilityLabel={`${t('outline')}: ${t('outlineBlack')}`} on={outline === 'black'} onPress={() => setOutline('black')} />
          </Row>
        </View>
        {/* oblik Akademije i kviza: pet parova ili Nasumično (nasumičan par; svaki dodir daje drugi) */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('studyShape')}</H>
          {[SHAPE_IDS.slice(0, 3), SHAPE_IDS.slice(3)].map((row, i) => (
            <Row key={i} gap={8} center>
              {row.map((id) => <ShapeChoice key={id} id={id} on={shapePref === id} label={`${t('studyShape')}: ${t(`shape_${id}`)}`} onPress={() => setShapePref(id)} />)}
            </Row>
          ))}
          <Chip small label={t('blindTasting')} accessibilityLabel={`${t('studyShape')}: ${t('blindTasting')}`} on={shapePref === 'blind'} onPress={blindTasting} />
        </View>
        {/* veličina slova: crta s točkicama (0–20 %, korak 5 %), ispod odabrani postotak; ne poništava se pri novom pokretanju */}
        <View style={{ alignItems: 'center', gap: 4 }}>
          <H size={20}>{t('textSize')}</H>
          <TextSizeSlider />
        </View>
        {/* pristup pokretu: Da = pozadine prate nagib mobitela (bez ikakvog upita aplikacije), Ne = ne prate ga */}
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('motion')}</H>
          <Row gap={8} wrap center>
            <Chip small label={t('yes')} accessibilityLabel={`${t('motion')}: ${t('yes')}`} on={motionOn} onPress={motionYes} />
            <Chip small label={t('no')} accessibilityLabel={`${t('motion')}: ${t('no')}`} on={!motionOn} onPress={motionNo} />
          </Row>
        </View>
        {/* savjeti: pri prvom dolasku na zaslon i nakon 20–40 s bez dodira nešto zasvijetli uz kratku rečenicu */}
        <View {...mark('p-savjeti')} style={{ alignSelf: 'center', alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('hints')}</H>
          <Row gap={8} wrap center>
            <Chip small label={t('yes')} accessibilityLabel={`${t('hints')}: ${t('yes')}`} on={hints} onPress={() => setHints(true)} />
            <Chip small label={t('no')} accessibilityLabel={`${t('hints')}: ${t('no')}`} on={!hints} onPress={() => setHints(false)} />
          </Row>
        </View>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <H size={20}>{t('currency')}</H>
          <HWheel
            items={WHEEL_CURRENCIES.map((c) => ({ value: c.code, big: c.sym, small: c.name }))}
            value={currencyCode}
            onPick={(v) => setCurrencyCode(v as CurrencyCode)}
            width={Math.min(320, width - 72)}
            color={C.text}
            accent={gold}
            label={t('currency')}
          />
        </View>
        {/* sigurnosna kopija: cijeli podrum u jednoj datoteci */}
        <BackupRow />
        {/* izvor podataka: uvijek u jednom retku (slova se po potrebi smanje) */}
        <FitLine text={t('offCredit')} size={12} color={C.muted} />
        <Btn label={confirm ? t('resetConfirm') : t('resetAll')} kind="danger" style={{ alignSelf: 'center' }} onPress={() => { if (confirm) { resetAll(); setConfirm(false); } else setConfirm(true); }} />
      </PourOut>
      {/* čep stoji odmah ispod vadičepa; kad se postavke otvore, vadičep i čep se razmaknu i postavke se rašire
          među njima. Čep je uvijek tu: dodir ga otvara, odnosno zatvara (i vraća stranicu na vrh). */}
      <Pressable {...mark('cep')} onPress={() => (settingsOpen ? closeSettings() : setSettingsOpen(true))} accessibilityRole="button" accessibilityLabel={settingsOpen ? t('settingsClose') : t('settings')} style={({ pressed }) => ({ alignSelf: 'center', alignItems: 'center', gap: 4, minHeight: 44, minWidth: 96, justifyContent: 'center', marginTop: settingsOpen ? 0 : -18, opacity: pressed ? 0.7 : 1 })}>
        <Svg width={30} height={34} viewBox="0 0 30 34">
          <Path d="M7 3h16l2 26a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z" fill={fills.button(alfa(gold, 0.13))} stroke={gold} strokeWidth={1.6} strokeLinejoin="round" />
          <Path d="M9.5 9h4M17 12h4M9 17h5M17.5 21h3.5M10 25h4" stroke={gold} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
        </Svg>
        {settingsOpen ? <T size={11} w={700} color={C.gold} style={{ letterSpacing: 1.4 }}>{t('settingsClose').toUpperCase()}</T> : null}
      </Pressable>
      {/* Vinska akademija i Dnevni kviz: par oblika iste širine, jedan ispod drugoga, po sredini (oblik se bira
          u postavkama; mjesto je uvijek iste visine, pa promjena oblika ništa ne pomiče) */}
      <StudyPair
        shape={shape}
        schoolTitle={t('schoolTitle')}
        studyLine={t('studyTime', { v: studyText(studiedMin * 60, lang) })}
        quizTitle={t('quizTitle')}
        quizLine={quizLeft ? t('quizOpen') : t('quizDoneShort', { n: quiz.score, s: quiz.streak })}
        quizWaiting={quizLeft}
      />
      <Row gap={10} {...mark('analize')} style={{ justifyContent: 'space-between' }}>
        <H size={24}>{t('cellarTitle')}</H>
        <T size={13} color={C.muted}>{reviewsLabel(lang, list.length)}</T>
      </Row>
      {!list.length ? (
        <View {...boxed(plain)} style={{ gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: lines.box, backgroundColor: fills.box() }}>
          <T size={14} color={C.text2}>{t('cellarEmpty')}</T>
          <Btn label={t('startReview')} onPress={() => router.navigate('/')} />
        </View>
      ) : null}
      {/* moje analize: javno / privatno, sortiranje i filteri (ne poništavaju se ni nakon dugog izbivanja) */}
      <MyReviews />

    </BatonScroll>
    {/* upozorenje pri isključivanju pristupa pokretu: što se time gubi (i da pristup služi samo tome) */}
    <Modal visible={motionNote} transparent animationType="fade" onRequestClose={() => setMotionNote(false)}>
      <Pressable onPress={() => setMotionNote(false)} accessibilityLabel={t('motionKeepOff')} style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.78)' }}>
        {/* prozor viši od zaslona (položen mobitel) lista se; inače stoji u sredini */}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Pressable onPress={() => undefined} accessibilityRole="none" style={{ width: '100%', maxWidth: 360, backgroundColor: fills.solid(), borderRadius: 22, borderWidth: 1, borderColor: lines.box, padding: 22, gap: 14, alignItems: 'center' }}>
          <H size={22} center>{t('motionOffTitle')}</H>
          {motionNote ? <MotionDemo width={220} /> : null}
          <T size={14} color={C.text2} center>{t('motionOffText')}</T>
          <View style={{ alignSelf: 'stretch', gap: 10 }}>
            <Btn label={t('motionTurnOn')} onPress={motionYes} />
            <Btn label={t('motionKeepOff')} kind="ghost" onPress={() => setMotionNote(false)} />
          </View>
        </Pressable>
        </ScrollView>
      </Pressable>
    </Modal>
    </View>
    </FocusPause>
    </PlainCtx.Provider>
  );
}

/** Sličica para u postavkama: odabrani je ispunjen bojom teme (kao odabrani gumb), ostali samo s obrubom. */
function ShapeChoice({ id, on, label, onPress }: { id: ShapeId; on: boolean; label: string; onPress: () => void }) {
  const gold = useGold();
  const pal = usePal();
  const fills = useFills();
  const lines = useLines();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      {...({ 'aria-pressed': on } as object)}
      style={({ pressed }) => ({
        width: 84,
        height: 58,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: on ? gold : lines.chip,
        backgroundColor: on ? gold : fills.chip,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.75 : 1,
        ...(on ? sjaj(gold, 0.35) : null)
      })}
    >
      <ShapeThumb shape={id} width={66} color={on ? pal.ink : C.text2} />
    </Pressable>
  );
}

// navigacija pri svakoj promjeni kartice preda novi opis rute; ekran ga ne koristi (sve čita iz kuka),
// pa se zbog toga ne slaže iznova – listanje kartica ostaje glatko
export default memo(CellarTab, () => true);
