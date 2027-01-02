import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Platform, Pressable, View, ViewInstance } from 'react-native';
import { Text, TextInput } from './Txt';
import { useK } from '../textScale';
import { answersOf, AROMA_SUBS, aromasForGroups, CATEGORIES, Item, Lang, LEVELS, optionsFor, PRICES, tr, visibleItems, WINE_TYPES, WineType } from '../data/form';
import { defaultGlass, wineColour } from '../data/glasses';
import { useIsFocused } from 'expo-router';
import { mark } from '../data/savjeti';
import { lessonForItem } from '../data/skola';
import { useT } from '../i18n';
import { CALM, glideBy } from '../logic/glide';
import { userBusy } from '../logic/idle';
import { useTabHides, useTabResets, useTabVisits } from '../logic/tabAway';
import { Draft, NEW_WINE, Wine, WineInfo } from '../logic/types';
import { allWines, draftInfo, useApp, validateDraft } from '../store';
import { deletePhoto, labelOf, scanLabel, usePhoto } from '../store/photos';
import { AcademyMini } from './AcademyMark';
import { erase, fadeIn, PenCross } from './PenCross';
import { body, C, paletteFor } from '../theme';
import { SutonStage } from './SutonStage';
import { makeStage, Stage } from '../logic/stage';
import { findBlocked, findBlockedIn } from '../logic/moderation';
import { fullImage, PhotoViewer } from './PhotoViewer';
import { GRAPES, LabelInfo, REGION_NAMES } from '../logic/labelText';
import { nextStage, PourStage, PourTitle, stageOpen } from './Spill';
import { RateWindow } from './RateWindow';
import { fromEurText, money, toEur } from '../logic/money';
import { useColourFade } from './useColourFade';
import { row, useGlideBlocks } from './useGlideBlocks';
import { EDGE, edgeBounce, isIOS, useSwipe } from './swipe';
import { systemBackJustNow } from '../logic/navGuard';
import { openPage } from '../logic/nav';
import { AndersenInitial, pickAndersen, useWarmAndersen } from './Andersen';
import { WheelItem } from './Wheel';
import { HWheel } from './HWheel';
import { LineField } from './LineField';
import { NaVrh } from './NaVrh';
import { PenCtx, usePenFont } from './pera';
import { penMark, usePen } from './pero';
import { GlassPicker, makePosChannel, Pager, PhotoThumb, ScanIcon } from './parts';
import { Smoke, SmokeCtx, SmokeField, SMOKE_INK } from './Smoke';
import { Btn, Chip, DripPolicyProvider, FxLayer, inkShade, LiquidView, H, Hint, Row, T, Tone, useFills, useFontsTick, useLevelFit, useLines, usePalAt, wordFitSize, breakable } from './ui';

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

// šanse za kapljice / mjehuriće na odgovorima i gumbima u analizi, prema razini
const POLICY = { 1: { drop: 0.85, bubble: 0 }, 2: { drop: 0.4, bubble: 0 }, 3: { drop: 0.1, bubble: 0.2 } } as const;

/** Uputa uz kotačić: čim se vrijednost odabere, izblijedi, ali joj mjesto ostane dok je kotačić otvoren (inače bi sadržaj
 *  ispod išao gore, pa sa sljedećim kotačićem opet dolje). */
function WheelHint({ on }: { on: boolean }) {
  const { t } = useT();
  const [used, setUsed] = useState(on);
  if (on && !used) setUsed(true);
  if (!used) return null;
  return <Hint size={11} style={[{ marginHorizontal: 20, opacity: on ? 1 : 0 }, Platform.OS === 'web' ? ({ transitionProperty: 'opacity', transitionDuration: '260ms' } as object) : null]}>{t('wheelHint')}</Hint>;
}

const INFO_FIELDS = ['name', 'producer', 'sort', 'region', 'type'] as const;
type InfoKey = (typeof INFO_FIELDS)[number];
const normTxt = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

type Props = {
  wine: Wine;
  draft: Draft;
  onChange: (patch: Partial<Draft>) => void;
  /** Spremi s odabranom vidljivošću; vraća popis polja koja nedostaju. */
  onSave: (pub: boolean, rating: number) => string[] | null;
  onChangeWine?: () => void;
  onDelete?: () => void;
  /** Izlaz iz analize povlačenjem s lijevog ruba (upisano ostaje kao nacrt). */
  onExit?: () => void;
  /** Gumb ← pokraj „Spremi analizu” (za analizu otvorenu u kartici Analiza). */
  backButton?: boolean;
  mode: 'new' | 'edit';
  width: number;
  /** Slika spremljene recenzije (u uređivanju) – ne briše se dok se izmjene ne spreme. */
  keepPhoto?: string | null;
  /** Vrh analize („Suton”): čaša u pozadini stoji iza njega i prati odabranu kategoriju. */
  stage?: Stage;
};

/** Obrazac recenzije: čaša, kotač kategorija i stavke s ponuđenim odgovorima. */
const NO_VALUES: string[] = [];
// Nazivi i podaci na vrhu pisani su perom na 80 % prijašnje veličine (vlasnik, 1. 1. 2027.). Fontovi pera imaju niža mala slova od
// prijašnja dva, pa su to (mjereno po visini i širini slova) ove veličine, a ukrasno slovo naziva je 50 umjesto 62. Veličina se
// množi s `k` odabranog fonta (pera.ts), a visina retka je za sve ista.
const PEN_TITLE = 20.5;
const PEN_LINE = { lineHeight: 23 };
const PEN_FIELD = 16;
const INITIAL = 50;
/** Redak podataka na vrhu: ispiše se pri ulasku, a pomiče se glatko. */
const PEN_ROW = penMark('polje', { red: '1' });
// (točkica između dva podatka je iz osnovnog fonta: u pisanima nije uvijek na sredini; visina retka 0 = redak zbog nje ne naraste)
const DOT = <Text style={[body(400), { fontStyle: 'normal', lineHeight: 0 }]}>{' · '}</Text>;

type ItemBlockProps = {
  item: Item;
  /** udaljenost od kotača (jačina boje slova) */
  d: number;
  lang: Lang;
  type: WineType;
  chosen: string[];
  /** odabrane skupine aroma (samo za stavku „arome”) */
  groups: string[];
  /** zadnja u kategoriji: čim je odgovorena, uz nju je strelica za vrh analize */
  last: boolean;
  stage: PourStage;
  adding: boolean;
  text: string;
  wordErr: string | null;
  onToggle: (item: Item, id: string) => void;
  onStage: (key: string) => void;
  onAdding: (key: string | null) => void;
  onText: (v: string) => void;
  onAddCustom: (item: Item) => void;
};

/**
 * Jedna stavka analize (naslov, objašnjenje i odgovori). Slaže se iznova samo kad se promijeni baš ona
 * (odabrani odgovor, otvoreno objašnjenje…), a ne pri svakom dodiru bilo gdje u analizi ili promjeni kategorije.
 */
/**
 * Nakon prvog odgovora na stavku s jednim odgovorom stranica se mirno pomakne tako da sljedeća stavka dođe u
 * gornju trećinu zaslona – ali samo ako je sljedeća nisko ili izvan zaslona, nikad više od pola zaslona, ne ako
 * je korisnik u međuvremenu sam dotaknuo zaslon, i ne kad je uključeno „manje kretanja”. Stavke s više odgovora
 * (arome, mane…) se ne pomiču: tamo se bira više toga.
 */
function revealNext(key: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  setTimeout(() => {
    if (userBusy(200)) return;
    const el = [...document.querySelectorAll<HTMLElement>(`[data-item="${key}"]`)].find((e) => !e.closest('[inert]') && e.getBoundingClientRect().left >= -2 && e.getBoundingClientRect().left < window.innerWidth - 2);
    const nextEl = el?.nextElementSibling as HTMLElement | null;
    if (!el || !nextEl) return;
    let sc: HTMLElement | null = el.parentElement;
    while (sc && !(/auto|scroll/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 4)) sc = sc.parentElement;
    if (!sc) return;
    const vh = window.innerHeight;
    const top = nextEl.getBoundingClientRect().top;
    if (top < vh * 0.55) return;
    glideBy(sc, Math.min(top - vh * 0.34, vh * 0.5), CALM);
  }, 340);
}

const ItemBlock = React.memo(function ItemBlock({ item, d, lang, type, chosen, groups, last, stage, adding, text, wordErr, onToggle, onStage, onAdding, onText, onAddCustom }: ItemBlockProps) {
  const { t } = useT();
  const pi = usePalAt(d);
  const fills = useFills({ pal: pi });
  const lines = useLines();
  const opts = useMemo(() => (item.key === 'arome' ? aromasForGroups(groups, chosen) : optionsFor(item, type)), [item, groups, chosen, type]);
  const customs = chosen.filter((x) => x.startsWith('x:'));
  return (
            <Tone d={d}>
            <View {...({ dataSet: { item: item.key } } as object)} style={{ alignItems: 'center', gap: 8, width: '100%' }}>
              {/* naziv stavke centriran ispod naziva kategorije; boca i čaša sa strane (četiri dodira u krug) */}
              <PourTitle
                label={tr(item.label, lang)}
                stage={stage}
                ink={pi.text}
                wine={pi.sel}
                size={PEN_TITLE}
                penned
                onPress={() => onStage(item.key)}
              />
              {/* „jedan odgovor” je zadano pa se ne piše; napomena samo kad se smije odabrati više */}
              {item.multi ? <Hint size={11} style={{ marginTop: -8 }} textStyle={{ letterSpacing: 0.6 }}>{t('moreAnswers')}</Hint> : null}
              {item.key === 'arome' ? <Hint size={12} color={groups.length ? pi.text : C.muted} style={{ marginTop: -4 }}>{groups.length ? t('groupsOn') : t('groupsAll')}</Hint> : null}
              {stageOpen(stage) ? (
                <View style={{ maxWidth: 330, backgroundColor: fills.solid(C.panel2), borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
                  <T size={14} color={C.text2} center>{tr(item.def, lang)}</T>
                  <Pressable onPress={() => openPage({ pathname: '/skola', params: lessonForItem(item.key) })} accessibilityRole="button" accessibilityLabel={`${t('schoolTitle')}: ${tr(item.label, lang)}`} style={({ pressed }) => ({ alignSelf: 'center', minHeight: 44, minWidth: 56, alignItems: 'center', justifyContent: 'center', marginTop: 6, marginBottom: -4, opacity: pressed ? 0.6 : 1 })}>
                    <AcademyMini />
                  </Pressable>
                </View>
              ) : null}
              {item.key === 'arome'
                ? // arome složene po podskupinama (agrumi, svježe voće, cvijeće…)
                  AROMA_SUBS.filter((sg) => opts.some((op) => op.sub === sg.id)).map((sg) => (
                    <View key={sg.id} style={{ alignItems: 'center', gap: 6, width: '100%' }}>
                      <Text style={[body(700), { fontSize: 10.5, letterSpacing: 1.4, color: pi.muted, marginTop: 4 }]}>{tr(sg, lang).toUpperCase()}</Text>
                      <Row wrap center gap={6} style={{ rowGap: 8 }}>
                        {opts.filter((op) => op.sub === sg.id).map((op) => <Chip key={op.id} small label={op[lang]} on={chosen.includes(op.id)} onPress={() => onToggle(item, op.id)} />)}
                      </Row>
                    </View>
                  ))
                : null}
              <Row wrap center gap={6} style={{ rowGap: 8 }} {...(item.key === 'arome' ? null : mark('odgovori'))}>
                {item.key === 'arome' ? null : opts.map((op) => <Chip key={op.id} small label={op[lang]} on={chosen.includes(op.id)} onPress={() => onToggle(item, op.id)} />)}
                {customs.map((cv) => <Chip key={cv} small label={cv.slice(2)} on onPress={() => onToggle(item, cv)} />)}
                {item.custom && !adding ? <Chip small label={t('ownAnswer')} dashed onPress={() => onAdding(item.key)} /> : null}
              </Row>
              {adding ? (
                <Row gap={8} style={{ width: '100%', maxWidth: 340 }}>
                  {/* (minWidth 0: polje se suzi koliko treba da „Dodaj” stane u redak i na uskom zaslonu) */}
                  <SmokeField r={999} line={lines.chip} style={{ flex: 1, minWidth: 0 }}>
                    <TextInput
                      value={text}
                      onChangeText={onText}
                      maxLength={40}
                      placeholder={t('ownPlaceholder')}
                      placeholderTextColor={FAINT_INK}
                      autoFocus
                      onSubmitEditing={() => onAddCustom(item)}
                      style={[body(500), { width: '100%', height: 42, paddingHorizontal: 16, color: SMOKE_INK, fontSize: 16 }, BARE]}
                    />
                  </SmokeField>
                  <Btn label={t('add')} onPress={() => onAddCustom(item)} style={{ minHeight: 42 }} />
                </Row>
              ) : null}
              {adding && wordErr ? (
                <T size={12} color={C.danger} center>{wordErr}</T>
              ) : null}
              {last ? <NaVrh on={chosen.length > 0} /> : null}
            </View>
            </Tone>
  );
});

// polje za upis na dimljenom staklu nema svoju podlogu ni obrub; dok je prazno, natpis u njemu je bijel i blijed
const BARE = { backgroundColor: 'transparent', borderWidth: 0, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null) } as object;
const FAINT_INK = 'rgba(255,255,255,0.6)';
// okvir slike: boja crte i podloge glatko prijeđe kad slika dođe ili ode
const SWAP = (Platform.OS === 'web' ? { transitionProperty: 'border-color, background-color', transitionDuration: '0.34s' } : null) as object;

/** Uređivač analize: odabrano je tekućina u boji vina, a sve neodabrano od dimljenog stakla (`Smoke.tsx`). */
export function ReviewEditor(props: Props) {
  return (
    <SmokeCtx.Provider value>
      <Editor {...props} />
    </SmokeCtx.Provider>
  );
}

function Editor({ wine, draft, onChange, onSave, onChangeWine, onDelete, onExit, backButton, mode, width, keepPhoto, stage: stageIn }: Props) {
  const kk = useK();
  const { t, lang } = useT();
  const [cat, setCat] = useState(0);
  // visina sadržaja polja Bilješke (polje raste s tekstom)
  const [notesH, setNotesH] = useState(0);
  const lines = useLines();
  // ikona boce i čaše uz svaku stavku: faza 0–3 (u krug); opis je otvoren u fazama 1 i 3
  const [stages, setStages] = useState<Record<string, PourStage>>({});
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
  // nova analiza novog vina kreće s otvorenim upisom naziva
  const [openWheel, setOpenWheel] = useState<string | null>(() => (draft.wineId === NEW_WINE && !draftInfo(draft).name ? 'name' : null));
  // nakon više od minute odsutnosti s kartice Analiza: rastvoreni opisi stavki i otvoreni kotačić se zatvore
  // (odgovori, upisano i odabrana kategorija ostaju)
  const tabResets = useTabResets('index');
  const [seenReset, setSeenReset] = useState(tabResets);
  if (seenReset !== tabResets) {
    setSeenReset(tabResets);
    setStages({});
    setOpenWheel(null);
  }
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // koje je polje ili kotačić sada otvoreno (za kotačić koji se zatvori sam, nakon trena)
  const openRef = useRef(openWheel);
  useEffect(() => {
    openRef.current = openWheel;
  });
  const [pos] = useState(makePosChannel);
  // (bez vrha izvana – npr. u testu – vrh ima svoj, samo pozadina ga tada ne vidi)
  const [ownStage] = useState(makeStage);
  const stage = stageIn || ownStage;
  const [customFor, setCustomFor] = useState<string | null>(null);
  const [customText, setCustomText] = useState('');
  const [customErr, setCustomErr] = useState<string | null>(null);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const [infoText, setInfoText] = useState('');
  // Povlačenje prstom bilo gdje u analizi lista kategorije u krug (Ring, `grab="page"`): nakon Zaključnog dolazi Vidno, prije
  // Vidnog Zaključno. Natrag iz analize ide se zato samo s lijevog ruba zaslona (na iPhoneu tu gestu vodi edgeBack) ili
  // gumbom ←; analiza koju nije otvorilo ništa drugo samo se malo pomakne i vrati, kao magnet.
  const headRef = useRef<ViewInstance>(null);
  // što se pojavi, nestane ili naraste pomakne ono ispod sebe glatko, bez skoka
  const openRow = useRef<ViewInstance>(null);
  useGlideBlocks(headRef, openWheel, openRow, () => stage.measure(true));
  // podaci o vinu i nazivi podkategorija pri svakom se ulasku ispišu perom, svaki put nasumičnim od deset fontova
  const hides = useTabHides('index');
  const pen = usePenFont(hides);
  usePen(headRef, hides, useTabVisits('index'));
  // Andersenovo prvo slovo: pri svakom otvaranju analize nasumično jedan od pet stilova
  const [andersen] = useState(pickAndersen);
  const focused = useIsFocused();
  const live = useRef(focused);
  useEffect(() => {
    live.current = focused;
  });
  useSwipe(({ dx, x0 }) => {
    const node = headRef.current as unknown as HTMLElement | null;
    if (x0 >= EDGE || dx < 0 || isIOS() || !live.current || !node || node.offsetParent === null || node.closest('[aria-hidden="true"]')) return;
    // (ako je preglednik već sam otišao natrag gestom s ruba, ne izlazi se još jednom)
    if (systemBackJustNow()) return;
    if (onExit) onExit();
    else edgeBounce(1);
  });
  // kapljice / mjehurići na gumbima razina (brojač po gumbu) i njihove veličine
  const [lvFx, setLvFx] = useState([0, 0, 0]);
  const [lvSize, setLvSize] = useState([{ w: 0, h: 0 }, { w: 0, h: 0 }, { w: 0, h: 0 }]);
  const [infoErr, setInfoErr] = useState<string | null>(null);
  // naziv se pri početku nove analize samo pokaže (crta s „Naziv”), bez tipkovnice: korisnik bira upis ili
  // etiketu. Tipkovnica se otvori tek na dodir polja (ili kad se nakon upisa sam otvori idući podatak).
  const [infoFocus, setInfoFocus] = useState(false);
  // najveća visina prijedloga (sorta, podrijetlo) otkad je polje otvoreno
  const [tips, setTips] = useState<{ key: string; h: number }>({ key: '', h: 0 });
  // vino prepoznato s etikete (iz baze) – „Nije to vino?” vraća na podatke pročitane s etikete
  const [matched, setMatched] = useState<{ name: string; info: WineInfo } | null>(null);
  const linkDraftWine = useApp((s) => s.linkDraftWine);
  const photoUri = usePhoto(draft.photo);

  const type = wine.type;
  const items = visibleItems(type, draft.level);
  const values = useMemo(() => answersOf(type, draft.values), [type, draft.values]);
  const filled = (k: string) => (values[k] || []).length > 0;
  const perCat = [0, 1, 2, 3].map((c) => {
    const its = items.filter((i) => i.cat === c);
    return { n: its.length, done: its.filter((i) => filled(i.key)).length };
  });
  // nova boja vina se glatko pretopi iz trenutne (ne upali se odjednom)
  const colour = useColourFade(wineColour(type, (values.boja || [])[0]));
  // boje uz ovo vino: slova jača što su dalje od kotača (d), odabrano jednake boje
  const P = (d: number) => paletteFor(colour, d);
  const pHead = P(1);
  const pFields = P(0.8);
  const pLevels = P(0.6);
  // razine u retku (širina minus rubovi 12 + 12): uz natpis razmak 4 + 4, gap 5 i značka s brojem stavki
  const lvCounts = [1, 2, 3].map((l) => visibleItems(type, l as 1 | 2 | 3).length);
  const lvFit = useLevelFit(LEVELS.map((lv) => tr(lv, lang)), width - 24, lvCounts.map((n) => 8 + 5 + Math.max(22, String(n).length * 7 + 10) * kk + 1));
  const itemD = (i: number) => Math.min(1, 0.3 + 0.15 * i);

  const dropPhoto = (id?: string | null) => {
    if (id && id !== keepPhoto) deletePhoto(id);
  };
  // (analiza se može zatvoriti dok se fotografija čita: slika tada ne smije završiti u nekoj drugoj analizi)
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);
  const shoot = async (source: 'camera' | 'library') => {
    // (vino se traži samo za novo vino, među vlastitima i u bazi; analiza vina iz baze već zna koje je)
    const known = () => {
      const { myWines, catalog } = useApp.getState();
      return draftRef.current.wineId === NEW_WINE ? allWines(myWines, catalog) : [];
    };
    // (izbornik fotografija ostao otvoren, a korisnik je prešao na drugu karticu: slika se ne uzima)
    const res = await scanLabel(source, () => open.current && live.current, known);
    if (!res) return;
    if (!open.current) {
      if (!('error' in res)) void deletePhoto(res.id);
      return;
    }
    if ('error' in res) {
      setPhotoMsg(res.error === 'permission' ? t('photoPermission') : res.error === 'dark' ? t('photoDark') : res.error === 'bright' ? t('photoBright') : res.error === 'blurry' ? t('photoBlurry') : res.error === 'nobottle' ? t('photoNoBottle') : res.error === 'nsfw' ? t('photoNsfw') : t('photoFailed'));
      return;
    }
    dropPhoto(draftRef.current.photo);
    onChange({ photo: res.id });
    setPhotoMsg(res.saved ? null : t('photoNotSaved'));
    setMatched(null);
    fillFrom(res.info, res.wine);
  };
  // s etikete se pročitaju berba, alkohol, sorta, naziv, vinarija, podrijetlo i vrsta i upišu tamo gdje još ništa nije upisano;
  // ako je skeniranje prepoznalo novo vino, analiza se poveže s tim vinom iz baze
  const fillFrom = (info: LabelInfo, wineSeen?: Wine) => {
    const d = draftRef.current;
    const nowNew = d.wineId === NEW_WINE;
    const patch: Partial<Draft> = { scanned: true };
    // (berba i alkohol s boce vrijede više od onih koje je analiza dobila iz baze; upisano rukom ostaje)
    if (info.year && (!d.year || d.year === String(wine.year))) patch.year = info.year;
    if (info.alcohol && (!d.alcohol || d.alcohol === String(wine.alc).replace('.', ','))) patch.alcohol = info.alcohol;
    const cur = draftInfo(d);
    const next: WineInfo = { ...cur };
    const keys: InfoKey[] = nowNew ? ['name', 'producer', 'sort', 'region', 'type'] : ['producer', 'sort', 'region'];
    const added = keys.filter((k) => {
      const v = info[k];
      if (!v || next[k] || (!nowNew && wine[k as 'producer' | 'sort' | 'region'])) return false;
      (next as Record<string, string>)[k] = v;
      return true;
    });
    if (added.length) patch.info = next;
    if (nowNew && added.includes('type') && next.type) {
      patch.type = next.type;
      if (!d.glass || d.glass === defaultGlass(d.type).id) patch.glass = defaultGlass(next.type).id;
    }
    const hit = nowNew ? wineSeen : undefined;
    onChange(patch);
    // naziv je sada poznat: polje za upis naziva, otvoreno u praznoj analizi, zatvori se
    if (hit || added.includes('name')) setOpenWheel((w) => (w === 'name' ? null : w));
    if (hit) {
      linkDraftWine(hit.id);
      setMatched({ name: hit.name, info: next });
      setLabelMsg(t('labelMatched', { v: [hit.name, hit.producer].filter(Boolean).join(' · ') }));
      return;
    }
    const typeName = (id?: WineType) => WINE_TYPES.find((x) => x.id === id)?.[lang] || '';
    const found = [...added.map((k) => (k === 'type' ? typeName(next.type) : next[k])), patch.year, patch.alcohol ? patch.alcohol + ' %' : ''].filter(Boolean).join(' · ');
    setLabelMsg(found ? t('labelRead', { v: found }) : null);
    if (found) setTimeout(() => setLabelMsg(null), 5000);
  };
  // podaci s fotografije snimljene u Traži upišu se jednom, čim se analiza otvori
  const fillRef = useRef(fillFrom);
  useEffect(() => {
    fillRef.current = fillFrom;
  });
  useEffect(() => {
    if (mode !== 'new' || !draft.photo || draft.scanned || !photoUri) return;
    let live = true;
    void labelOf(draft.photo, photoUri).then((info) => live && fillRef.current(info));
    return () => {
      live = false;
    };
  }, [mode, draft.photo, draft.scanned, photoUri]);
  // „Nije to vino?” – analiza se odvoji od prepoznatog vina i vrati na podatke pročitane s etikete
  const unlink = () => {
    if (!matched) return;
    onChange({ wineId: NEW_WINE, info: matched.info, ...(matched.info.type ? { type: matched.info.type } : null) });
    setMatched(null);
    setLabelMsg(null);
  };
  // iz analize slika ode odmah, a na zaslonu se još glatko ugasi: red ispod nje se skupi (ako nije ostala slika iz baze), a na
  // njezino mjesto glatko dođe ono što tu stoji bez nje
  const [fading, setFading] = useState<string | null>(null);
  const [swapped, setSwapped] = useState(false);
  const photo = draft.photo || fading;
  const photoRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const photoRow = useRef<React.ComponentRef<typeof View> | null>(null);
  const removePhoto = (button: unknown) => {
    if (!draft.photo) return;
    setFading(draft.photo);
    dropPhoto(draft.photo);
    onChange({ photo: null });
    setPhotoMsg(null);
    const done = () => {
      setFading(null);
      setSwapped(true);
    };
    erase(button, done, wine.img ? { blocks: [{ el: button, gap: 10, across: true }], fades: [photoRef.current] } : { blocks: [{ el: photoRow.current, gap: 6 }], fades: [photoRef.current] });
  };

  // zabranjene riječi (prostote, mržnja) u bilješkama ili vlastitim odgovorima: ne sprema se
  const [wordErr, setWordErr] = useState<string | null>(null);
  // rukovatelji stavki su stalni (čitaju najnovije stanje iz referenci), pa se neizmijenjene stavke ne slažu iznova
  const latest = useRef({ onChange, text, t, type });
  useEffect(() => {
    latest.current = { onChange, text, t, type };
  });
  const toggle = useCallback((item: Item, id: string) => {
    const values = draftRef.current.values;
    const cur = answersOf(latest.current.type, values)[item.key] || [];
    const next = item.multi ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]) : cur[0] === id ? [] : [id];
    latest.current.onChange({ values: { ...values, [item.key]: next } });
    // prvi odgovor na stavku s jednim odgovorom: stranica se lagano pomakne do sljedeće stavke
    if (!item.multi && !cur.length && next.length) revealNext(item.key);
  }, []);
  const addCustom = useCallback((item: Item) => {
    const v = latest.current.text.trim();
    const blocked = findBlocked(v);
    setWordErr(blocked ? latest.current.t('badWords', { w: blocked }) : null);
    if (blocked) return;
    const values = draftRef.current.values;
    const cur = values[item.key] || [];
    const id = 'x:' + v;
    // isti vlastiti odgovor dvaput se ne dodaje; kod „jednog odgovora” vlastiti odgovor zamjenjuje odabrani
    if (v && !cur.includes(id)) latest.current.onChange({ values: { ...values, [item.key]: item.multi ? [...cur, id] : [id] } });
    setAdding(null);
    setText('');
  }, []);
  const stageNext = useCallback((key: string) => setStages((st) => ({ ...st, [key]: nextStage(st[key] || 0) })), []);
  const startAdding = useCallback((key: string | null) => {
    setAdding(key);
    setText('');
  }, []);
  const grupe = draft.values.grupe;
  const aromaGroups = useMemo(() => (grupe || []).filter((g) => !g.startsWith('x:')), [grupe]);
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
  const save = () => {
    const blocked = findBlockedIn(draft.notes, ...Object.values(draft.values).flat().filter((v) => v.startsWith('x:')).map((v) => v.slice(2)));
    setWordErr(blocked ? t('badWords', { w: blocked }) : null);
    if (blocked) return;
    const bad = validateDraft(draft);
    const miss = bad && !bad.ok ? bad.missing.filter((m) => m !== 'wine') : [];
    setMissing(miss);
    if (!miss.length) setAsk(true);
  };
  // ocjena se bira u prozoru za spremanje (obavezna)
  const savedAt = useRef(0);
  const finish = (pub: boolean, rating: number) => {
    // (dvostruki dodir ili oba gumba odjednom: sprema se jednom)
    const now = Date.now();
    if (now - savedAt.current < 800) return;
    savedAt.current = now;
    setAsk(false);
    const miss = onSave(pub, rating);
    setMissing(miss || []);
  };
  // popis „nedostaje” se smanjuje kako se polja upisuju (ne čeka novi pokušaj spremanja)
  const liveBad = validateDraft(draft);
  const liveMissing: string[] = liveBad && !liveBad.ok ? liveBad.missing : [];
  const shownMissing = missing.filter((m) => liveMissing.includes(m));
  const missLabels = shownMissing.map((m) => (m === 'year' ? t('year') : m === 'alcohol' ? t('alcohol') : m === 'price' ? t('price') : m === 'producer' ? t('producer') : m === 'sort' ? t('sort') : m === 'region' ? t('region') : m === 'type' ? t('wineType') : t('wineName')));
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
      shown: pIn >= 0 ? priceItems[pIn].label : draft.priceExact ? money(num(draft.priceExact)) : draft.price === 'p5' ? PRICES[5][lang] : '',
      ph: '150', kb: 'decimal-pad' as const,
      pick: (i: number) => (i === WHEEL_PRICES.length ? startCustom('price', draft.priceExact ? fromEurText(num(draft.priceExact)) : '') : (onChange({ price: WHEEL_PRICES[i].id, priceExact: '' }), setCustomFor(null))),
      commit: (v: string) => {
        const n = /^\s*\d{1,5}([.,]\d{1,2})?\s*$/.test(v) ? num(v.trim()) : NaN;
        if (!(n > 0 && n < 100000)) return t('badPrice');
        // upisano u odabranoj valuti, sprema se u eurima
        const eur = toEur(n);
        onChange({ price: priceRange(eur), priceExact: fmtNum(eur) });
        return null;
      }
    }
  ];
  const openW = wheels.find((w) => w.key === openWheel);
  const hasPhoto = !!photo || !!wine.img;
  // podaci o vinu: novo vino ih sve upisuje u analizi; postojećem se mogu upisati samo oni koji mu nedostaju
  const isNew = draft.wineId === NEW_WINE;
  const winfo = draftInfo(draft);
  const infoVal = (k: InfoKey): string => {
    if (k === 'type') {
      const wt = WINE_TYPES.find((x) => x.id === (isNew ? winfo.type : wine.type));
      return wt ? wt[lang] : '';
    }
    return (isNew ? '' : wine[k]) || winfo[k] || '';
  };
  const infoEditable = (k: InfoKey) => isNew || (k !== 'type' && !wine[k]);
  const infoTitle = (k: InfoKey) => (k === 'name' ? t('nameShort') : k === 'producer' ? t('producer') : k === 'sort' ? t('sort') : k === 'region' ? t('region') : t('typeShort'));
  const setInfoField = (k: InfoKey, v: string) => {
    const patch: Partial<Draft> = { info: { ...(draftRef.current.info || {}), ...(k === 'sort' || !draftRef.current.sort ? {} : { sort: draftRef.current.sort }), [k]: v } };
    if (k === 'type') {
      // vrsta mijenja pitanja i predodređenu čašu (ako čaša nije sam odabrana)
      const tp = v as WineType;
      patch.type = tp;
      if (!draft.glass || draft.glass === defaultGlass(draft.type).id) patch.glass = defaultGlass(tp).id;
    }
    onChange(patch);
  };
  const openInfo = (k: InfoKey) => {
    if (openWheel === k) return closeWheel();
    setOpenWheel(k);
    setCustomFor(null);
    setCustomErr(null);
    setInfoText(k === 'type' ? '' : infoVal(k));
    setInfoErr(null);
    setInfoFocus(true);
    setTips({ key: k, h: 0 });
  };
  const commitInfo = (k: InfoKey, value?: string) => {
    const v = (value ?? infoText).trim();
    if (!v) return setInfoErr(t('needField', { f: infoTitle(k) }));
    const blocked = findBlocked(v);
    if (blocked) return setInfoErr(t('badWords', { w: blocked }));
    setInfoField(k, v);
    openNext(k);
  };
  const infoKey = (INFO_FIELDS as readonly string[]).includes(openWheel || '') ? (openWheel as InfoKey) : null;
  // nakon upisa ili odabira (`done`) sam se otvori idući podatak koji nedostaje – u istoj sličici, pa sadržaj ispod ne skoči
  // gore dok se staro polje zatvori i opet dolje kad se novo otvori
  const openNext = (done: string) => {
    if (openRef.current !== done) return;
    const left = validateDraft(draftRef.current);
    const missing: string[] = left && !left.ok ? left.missing : [];
    const next = ['name', 'producer', 'sort', 'region', 'year', 'alcohol', 'price'].find((k) => k !== done && missing.includes(k));
    if (next && (INFO_FIELDS as readonly string[]).includes(next)) return openInfo(next as InfoKey);
    closeWheel();
    if (next) setOpenWheel(next);
  };
  useEffect(() => () => {
    if (wheelTimer.current) clearTimeout(wheelTimer.current);
  }, []);
  const suggestions = (k: InfoKey): string[] => {
    const q = normTxt(infoText.trim());
    if (q.length < 2 || (k !== 'sort' && k !== 'region')) return [];
    const list = k === 'sort' ? GRAPES : REGION_NAMES;
    return list.filter((g) => normTxt(g).includes(q) && normTxt(g) !== q).slice(0, 8);
  };
  // podatak o vinu u vrhu: upisan = samo vrijednost; može se upisati = podcrtano (dok je prazno piše naziv polja)
  // naziv vina s Andersenovim slovom (samo na webu i kad je naziv upisan)
  const nameEditable = infoEditable('name');
  // ostatak naziva stoji na dnu velikog slova: prvi redak ima istu osnovnu crtu kao slovo
  const [initial, setInitial] = useState({ w: 0, h: 0 });
  const nameTop = (fs: number) => (initial.h ? Math.max(0, Math.round(4 + initial.h - (fs * 1.2 - fs) / 2 - fs * 0.8)) : 8);
  useWarmAndersen(andersen, INITIAL);
  const nameArt = (() => {
    const full = infoVal('name').trim();
    if (Platform.OS !== 'web' || !full) return null;
    const first = Array.from(full)[0];
    return { full, first, rest: full.slice(first.length), size: full.length <= 22 ? 20 : full.length <= 40 ? 17 : 14.5 };
  })();
  // Stupac s podacima je uzak: riječ šira od njega (npr. „Espéridesfontaine”) smanji slova toga retka, umjesto da se
  // prelomi usred riječi bez crtice.
  const [colW, setColW] = useState(0);
  const colRef = useRef<ViewInstance>(null);
  // (izmjeri se prije iscrtavanja, pa se vrh sa svakim novim podatkom složi odjednom, a ne u nekoliko koraka)
  useLayoutEffect(() => {
    const el = colRef.current as unknown as HTMLElement | null;
    if (Platform.OS === 'web' && el) setColW(el.offsetWidth);
  }, [initial.w, nameArt?.first, width]);
  const fonts = useFontsTick();
  const nameFs = nameArt ? wordFitSize(nameArt.rest, Math.round(nameArt.size * andersen.ss), colW, fonts, { family: andersen.script }) : 0;
  const infoField = (k: InfoKey, own = false) => {
    // (`own`: sam je svoj redak, pa se pomiče glatko)
    const mine = own ? PEN_ROW : null;
    const v = infoVal(k);
    const big = k === 'name';
    const size = wordFitSize(v, (big ? (v.length <= 22 ? 24.5 : v.length <= 40 ? 20.5 : 17.5) : PEN_FIELD) * pen.k, colW, fonts, pen);
    const lineHeight = Math.round((size / pen.k) * 1.18);
    if (!infoEditable(k)) return v ? <Text key={k} {...mine} style={[own ? pen.row : pen.text, { fontSize: size, lineHeight, color: pHead.text }]}>{breakable(v)}</Text> : null;
    const bad = shownMissing.includes(k);
    const open = openWheel === k;
    return (
      <Text
        key={k}
        {...mine}
        onPress={() => openInfo(k)}
        accessibilityRole="button"
        accessibilityLabel={`${infoTitle(k)}: ${v || t('choosePrice')}`}
        style={[own ? pen.row : pen.text, { fontSize: size, lineHeight, color: bad ? C.danger : open ? pFields.selText : v ? pHead.text : pFields.muted, textDecorationLine: 'underline', textDecorationStyle: 'solid', textDecorationColor: open ? pFields.sel : bad ? C.danger : pFields.muted }]}
      >
        {v ? breakable(v) : infoTitle(k)}
      </Text>
    );
  };
  const field = (key: string) => {
    const w = wheels.find((x) => x.key === key);
    if (!w) return null;
    const bad = shownMissing.includes(w.key);
    const open = openWheel === w.key;
    return (
      <Text
        key={w.key}
        onPress={() => {
          if (open) return closeWheel();
          setOpenWheel(w.key);
          if (w.index === w.items.length - 1) startCustom(w.key, w.key === 'price' ? (draft.priceExact ? fromEurText(num(draft.priceExact)) : '') : w.shown.replace(' %', ''));
          else setCustomFor(null);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${w.title}: ${w.shown || t('choosePrice')}`}
        style={[pen.text, { fontSize: PEN_FIELD * pen.k, color: bad ? C.danger : open ? pFields.selText : w.shown ? pFields.text : pFields.muted, textDecorationLine: 'underline', textDecorationStyle: 'solid', textDecorationColor: open ? pFields.sel : bad ? C.danger : pFields.muted }]}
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
            {Platform.OS === 'web' ? (
              <View {...({ dataSet: { naslov: '' } } as object)} style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' }}>
                <View style={{ marginBottom: 6, marginRight: 1 }}>
                  <AndersenInitial letter={tr(CATEGORIES[c], lang).charAt(0)} st={andersen} size={40} replay={cat === c ? cat : -1} pos={pos} twin={c} />
                </View>
                <H size={28}>{tr(CATEGORIES[c], lang).slice(1)}</H>
              </View>
            ) : (
              <H size={28}>{tr(CATEGORIES[c], lang)}</H>
            )}
            <T size={12} color={C.muted}>{t('filled', { n: perCat[c].done, m: perCat[c].n })}</T>
          </View>
        </Tone>
        {/* novo vino: vrsta (crno, bijelo…) se bira prva u Vidnom; odabrana piše u vrhu uz podrijetlo */}
        {c === 0 && infoEditable('type') ? (
          <Tone d={itemD(0)}>
            <View style={{ alignItems: 'center', gap: 8, width: '100%' }}>
              <H size={PEN_TITLE * pen.k} center {...penMark('naslov')} style={[pen.row, PEN_LINE]}>{t('wineType')}</H>
              <Row wrap center gap={6} style={{ rowGap: 8 }}>
                {WINE_TYPES.map((wt) => <Chip key={wt.id} small label={wt[lang]} on={(isNew ? winfo.type : wine.type) === wt.id} onPress={() => setInfoField('type', wt.id)} />)}
              </Row>
            </View>
          </Tone>
        ) : null}
        {its.map((item, idx) => (
          <ItemBlock
            key={item.key}
            item={item}
            d={itemD(idx)}
            lang={lang}
            type={type}
            chosen={values[item.key] || NO_VALUES}
            groups={item.key === 'arome' ? aromaGroups : NO_VALUES}
            last={idx === its.length - 1}
            stage={stages[item.key] || 0}
            adding={adding === item.key}
            text={adding === item.key ? text : ''}
            wordErr={adding === item.key ? wordErr : null}
            onToggle={toggle}
            onStage={stageNext}
            onAdding={startAdding}
            onText={setText}
            onAddCustom={addCustom}
          />
        ))}
        {c === 3 ? (
          <Tone d={1}>
          <View style={{ width: '100%', gap: 10, alignItems: 'center' }}>
            <H size={PEN_TITLE * pen.k} {...penMark('naslov')} style={[pen.row, PEN_LINE]}>{t('notes')}</H>
            <SmokeField r={14} line={lines.chip} style={{ width: '100%' }}>
              <TextInput
                value={draft.notes}
                onChangeText={(notes) => onChange({ notes })}
                maxLength={2000}
                placeholder={t('notesPh')}
                placeholderTextColor={FAINT_INK}
                multiline
                // polje raste s tekstom (bez unutarnjeg listanja, pa zadnji redak nikad nije prerezan). Visina sadržaja je bar
                // visina polja: dodati joj išta, a da polje nema obrub, značilo bi da raste bez kraja
                onContentSizeChange={(e) => setNotesH(Math.ceil(e.nativeEvent.contentSize.height))}
                style={[body(400), { width: '100%', minHeight: 96, height: Math.max(96, notesH), padding: 14, color: SMOKE_INK, fontSize: 16, textAlignVertical: 'top' }, BARE]}
              />
            </SmokeField>
            <Btn label={mode === 'edit' ? t('saveChanges') : t('saveReview')} onPress={save} drip={1} style={{ alignSelf: 'stretch', marginTop: 6 }} />
            {shownMissing.length ? <T size={13} color={C.danger} center>{t('missing', { list: missLabels.join(', ') })}</T> : null}
            {wordErr && !adding ? <T size={13} color={C.danger} center>{wordErr}</T> : null}
            {onDelete ? <Btn label={confirmDel ? t('confirmDelete') : t('delete')} kind="danger" cross onPress={(button) => (confirmDel ? erase(button, onDelete) : setConfirmDel(true))} style={{ alignSelf: 'stretch' }} /> : null}
          </View>
          </Tone>
        ) : null}
      </View>
    );
  };

  return (
    <DripPolicyProvider value={POLICY[draft.level]}>
    <PenCtx.Provider value={pen}>
    <Tone wine={colour} d={1}>
      {/* vrh: „Spremi analizu”; ispod fotografija etikete lijevo, a desno podaci o vinu (svaki u svom retku) */}
      <View ref={headRef} style={{ paddingHorizontal: 20, paddingTop: 12, gap: 12 }}>
        {/* gumb je iznad ukrasa Andersenova slova: vitice i listovi prolaze iza njega */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, zIndex: 4 }}>
          {backButton && onExit ? (
            <Pressable {...(mode === 'new' ? mark('natrag') : null)} onPress={onExit} accessibilityRole="button" accessibilityLabel={t('back')} style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
              <Smoke r={19} line={lines.chip} />
              <Text style={[body(700), { fontSize: 18, color: SMOKE_INK, marginTop: -2 }]}>←</Text>
            </Pressable>
          ) : null}
          <View {...mark('spremi')}>
            <Btn label={t('saveReview')} onPress={save} drip={1} style={{ alignSelf: 'flex-start', minHeight: 38, paddingHorizontal: 18 }} />
          </View>
        </View>
        <View {...mark('podaci')} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          {/* stupac slike je uvijek širok kao slika (ne sužava podatke) */}
          <View {...row} style={{ width: 104, alignItems: 'center', gap: 6 }}>
            {/* fotografija: vlastita slika etikete ili slika iz baze vina; dodir je otvara u punoj kvaliteti. Bez slike je tu
                „Skeniraj”: fotografira bocu, a što se s nje pročita upiše se u polja desno */}
            <Pressable
              {...(draft.photo || wine.img ? null : mark('etiketa'))}
              onPress={() => {
                if (fading) return;
                if (draft.photo && photoUri) setViewer({ uri: photoUri });
                else if (wine.img) setViewer({ uri: fullImage(wine.img) || wine.img, fallback: wine.img, caption: t('offCredit') });
                else shoot('library');
              }}
              accessibilityRole="button"
              accessibilityLabel={draft.photo || wine.img ? t('labelPhoto') : t('scan')}
              style={({ pressed }) => ({ width: 104, height: 140, borderRadius: 14, borderWidth: 1, borderColor: photo ? pHead.sel : wine.img ? lines.chip : 'transparent', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1, overflow: 'hidden', backgroundColor: wine.img && !photo ? '#FFFFFF' : 'transparent', ...SWAP })}
            >
              {wine.img ? null : <Smoke r={13} k={photo ? 1 : 0} line={lines.chip} inside soft />}
              {photo ? (
                <View key="slika" ref={photoRef}>
                  <PhotoThumb id={photo} width={102} height={138} radius={13} />
                </View>
              ) : wine.img ? (
                <View key="baza" ref={swapped ? fadeIn : null}>
                  <Image source={{ uri: wine.img }} style={{ width: 102, height: 138 }} resizeMode="contain" accessibilityLabel={wine.name} />
                </View>
              ) : (
                <View key="skeniraj" ref={swapped ? fadeIn : null} style={{ alignItems: 'center', gap: 6 }}>
                  <ScanIcon size={30} color={SMOKE_INK} />
                  <Text style={[body(700), { fontSize: 13, color: SMOKE_INK }]}>{t('scan')}</Text>
                </View>
              )}
            </Pressable>
            {/* uz postojeću sliku: ikona za novo skeniranje (kamera ili galerija) i križić koji sliku ukloni */}
            {hasPhoto ? (
              <View ref={photoRow} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Pressable onPress={() => shoot('library')} accessibilityRole="button" accessibilityLabel={t('scanLabel')} style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                  <Smoke r={18} line={lines.chip} />
                  <ScanIcon size={18} color={SMOKE_INK} />
                </Pressable>
                {photo ? (
                  <Pressable onPress={(e) => removePhoto(e.currentTarget)} accessibilityRole="button" accessibilityLabel={t('removePhoto')} style={({ pressed }) => ({ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.55 : 1 })}>
                    <PenCross />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
          {/* podaci o vinu: naziv, vinarija, sorta, podrijetlo · vrsta, berba · alkohol, cijena;
              upisani naziv ima Andersenovo gravirano prvo slovo, a ostatak je pisan (tiskana pisana slova) */}
          <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: 8 }}>
          {nameArt ? (
            <Pressable disabled={!nameEditable} onPress={() => openInfo('name')} accessibilityElementsHidden importantForAccessibility="no" style={{ paddingTop: 4 }}>
              <AndersenInitial letter={nameArt.first} st={andersen} size={INITIAL} big onSize={(w, h) => setInitial((p) => (p.w === w && p.h === h ? p : { w, h }))} />
            </Pressable>
          ) : null}
          <View ref={colRef} onLayout={(e) => setColW(Math.floor(e.nativeEvent.layout.width))} style={{ flex: 1, minWidth: 0, gap: 5 }}>
            {nameArt ? (
              <Text
                {...PEN_ROW}
                onPress={nameEditable ? () => openInfo('name') : undefined}
                accessibilityRole={nameEditable ? 'button' : 'header'}
                accessibilityLabel={nameArt.full}
                style={{ fontFamily: andersen.script, fontSize: nameFs, lineHeight: Math.round(nameFs * 1.2), color: pHead.text, paddingTop: nameTop(nameFs), textDecorationLine: nameEditable ? 'underline' : 'none', textDecorationColor: pFields.muted }}
              >
                {breakable(nameArt.rest)}
              </Text>
            ) : openWheel === 'name' && !infoVal('name') ? null : (
              infoField('name', true)
            )}
            {infoField('producer', true)}
            {infoField('sort', true)}
            <Text {...PEN_ROW} style={[pen.row, { fontSize: PEN_FIELD * pen.k, lineHeight: 20, color: pHead.text }]}>
              {infoField('region')}
              {infoVal('region') || infoEditable('region') ? DOT : null}
              {infoField('type')}
            </Text>
            <Text {...PEN_ROW} style={[pen.row, { fontSize: PEN_FIELD * pen.k, lineHeight: 20, color: C.muted }]}>
              {field('year')}
              {DOT}
              {field('alcohol')}
            </Text>
            <Text {...PEN_ROW} style={[pen.row, { fontSize: PEN_FIELD * pen.k, lineHeight: 20 }]}>{field('price')}</Text>
            {onChangeWine ? (
              <Pressable {...row} onPress={onChangeWine} accessibilityRole="button" style={{ minHeight: 28, justifyContent: 'center' }}>
                <T size={12} color={pHead.text} w={600} style={{ textDecorationLine: 'underline' }}>{t('changeWine')}</T>
              </Pressable>
            ) : null}
          </View>
          </View>
        </View>
      </View>
      <PhotoViewer uri={viewer ? viewer.uri : null} fallback={viewer?.fallback} caption={viewer?.caption} onClose={() => setViewer(null)} />

      <Tone d={0.9}>
      {photoMsg ? <T size={12} color={C.danger} center style={{ paddingHorizontal: 20, paddingTop: 6 }}>{photoMsg}</T> : null}
      {labelMsg ? <T size={12} color={pHead.selText} center style={{ paddingHorizontal: 20, paddingTop: 4 }}>{labelMsg}</T> : null}
      {matched && !isNew ? (
        <Pressable onPress={unlink} accessibilityRole="button" style={{ alignSelf: 'center', minHeight: 30, justifyContent: 'center', paddingHorizontal: 8 }}>
          <T size={12} w={700} color={pHead.text} style={{ textDecorationLine: 'underline' }}>{t('notThisWine')}</T>
        </Pressable>
      ) : null}
      </Tone>

      <Tone d={0.8}>
      {/* upis podatka o vinu (naziv, vinarija, sorta, podrijetlo) ili odabir vrste */}
      {infoKey ? (
        <View key={infoKey === 'type' ? 'vrsta' : 'upis'} ref={openRow} style={{ alignItems: 'center', paddingTop: infoKey === 'type' ? 10 : 2, paddingHorizontal: 20, gap: 8 }}>
          {infoKey === 'type' ? <T size={10.5} w={700} color={pFields.muted} style={{ letterSpacing: 1.6 }}>{infoTitle(infoKey).toUpperCase()}</T> : null}
          {infoKey === 'type' ? (
            <Row wrap center gap={6} style={{ rowGap: 8 }}>
              {WINE_TYPES.map((wt) => <Chip key={wt.id} small label={wt[lang]} on={(isNew ? winfo.type : wine.type) === wt.id} onPress={() => { setInfoField('type', wt.id); closeWheel(); }} />)}
            </Row>
          ) : (
            <>
              <LineField
                value={infoText}
                onChange={(v) => { setInfoText(v); setInfoErr(null); }}
                onSubmit={() => commitInfo(infoKey)}
                label={infoTitle(infoKey)}
                max={Math.min(560, width - 40)}
                from={Math.round(width / 3)}
                color={pFields.text}
                muted={pFields.muted}
                line={infoErr ? C.danger : pFields.muted}
                autoFocus={infoFocus}
                penned
              />
              {/* (kad prijedloga usred upisa bude manje, mjesto ostane – sadržaj ispod ne ide gore-dolje sa svakim slovom) */}
              {suggestions(infoKey).length || (tips.key === infoKey && tips.h) ? (
                <View key={infoKey} {...row} style={{ minHeight: tips.key === infoKey ? tips.h : 0, alignSelf: 'stretch' }}>
                  <View onLayout={(e) => { const h = Math.ceil(e.nativeEvent.layout.height); setTips((p) => (p.key === infoKey && p.h >= h ? p : { key: infoKey, h })); }}>
                    <Row wrap center gap={6} style={{ rowGap: 8 }}>
                      {suggestions(infoKey).map((g) => <Chip key={g} small label={g} onPress={() => commitInfo(infoKey, g)} />)}
                    </Row>
                  </View>
                </View>
              ) : null}
              <View {...row}>
                <Chip small on action label={t('ok')} onPress={() => commitInfo(infoKey)} />
              </View>
            </>
          )}
          {infoErr ? <View {...row}><T size={12} color={C.danger} center>{infoErr}</T></View> : null}
        </View>
      ) : null}
      {/* kotačić se pojavi tek na dodir male oznake u vrhu (Berba / Alkohol / Cijena) */}
      {openW ? (
        <View key={openW.key} ref={openRow} style={{ alignItems: 'center', paddingTop: 10, gap: 4 }}>
          {((w) => (
            <View style={{ alignItems: 'center', gap: 6 }}>
              <T size={10.5} w={700} color={pFields.muted} style={{ letterSpacing: 1.6 }}>{w.title.toUpperCase()}</T>
                {/* kotačić lijevo-desno (kao valuta): vrijednost u sredini; kad stane, nakon trena se zatvori i otvori iduće što nedostaje */}
                <HWheel
                  key={w.key}
                  items={w.items.map((it, i) => ({ value: String(i), big: it.label, small: '' }))}
                  // (dok ništa nije odabrano, kotačić stoji na početnoj vrijednosti, ali ona ne svijetli kao odabrana)
                  value={w.index >= 0 ? String(w.index) : ''}
                  start={String(w.start)}
                  onPick={(v) => {
                    const i = Number(v);
                    w.pick(i);
                    if (wheelTimer.current) clearTimeout(wheelTimer.current);
                    if (i === w.items.length - 1) return;
                    wheelTimer.current = setTimeout(() => openNext(w.key), 1300);
                  }}
                  width={Math.min(340, width - 40)}
                  itemWidth={w.key === 'price' ? 104 : 86}
                  fontSize={w.key === 'price' ? 15 : 19}
                  color={pFields.text}
                  accent={pFields.selText}
                  label={w.title}
                />
                {customFor === w.key ? (
                  // „Unesi sam” je zadnji red kotačića, pa polje za upis dolazi odmah ispod njega (preko praznih redova)
                  <View {...row} style={{ alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <SmokeField r={12} line={customErr ? C.danger : lines.chip}>
                      <TextInput
                        value={customText}
                        onChangeText={(v) => { setCustomText(v); setCustomErr(null); }}
                        maxLength={8}
                        autoFocus
                        keyboardType={w.kb}
                        returnKeyType="done"
                        placeholder={w.ph}
                        placeholderTextColor={FAINT_INK}
                        accessibilityLabel={`${w.title} (${t('ownEntry').toLowerCase()})`}
                        onSubmitEditing={() => { const err = w.commit(customText); if (err) setCustomErr(err); else openNext(w.key); }}
                        style={[body(700), { width: w.width, height: 42, color: SMOKE_INK, fontSize: 17, textAlign: 'center', padding: 0 }, BARE]}
                      />
                    </SmokeField>
                    <Chip small on action label={t('ok')} onPress={() => { const err = w.commit(customText); if (err) setCustomErr(err); else openNext(w.key); }} />
                  </View>
                ) : null}
            </View>
          ))(openW)}
          {customErr ? <T size={12} color={C.danger} center>{customErr}</T> : customFor ? null : <WheelHint on={openW.index < 0} />}
        </View>
      ) : null}
      {shownMissing.length ? <T size={12} color={C.danger} style={{ paddingHorizontal: 20, paddingTop: 6 }}>{t('missing', { list: missLabels.join(', ') })}</T> : null}
      </Tone>

      {/* razine sa značkama: na uskom zaslonu svaka dobije koliko joj treba (i manja slova), da se ne preklapaju */}
      <View {...mark('razine')} style={{ flexDirection: 'row', marginHorizontal: 12, marginTop: 14 }}>
        {LEVELS.map((lv, i) => {
          const on = draft.level === i + 1;
          return (
            <Pressable
              key={i}
              onPress={() => {
                onChange({ level: (i + 1) as 1 | 2 | 3 });
                flashCounts();
                // Početnik: uvijek kapljice; Amater: kapljice u pola slučajeva; Profesionalac: uvijek mjehurići
                if (i === 0 || (i === 1 && Math.random() < 0.5)) setLvFx((f) => f.map((n, k) => (k === i ? n + 1 : n)));
                if (i === 2) setLvFx((f) => f.map((n, k) => (k === i ? n + 1 : n)));
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{ ...(lvFit.equal ? { flex: 1 } : { flexGrow: 1, flexShrink: 0, flexBasis: 'auto' }), minHeight: 40, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5, zIndex: 2 }}
            >
              <View onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; setLvSize((sz) => (sz[i].w === w && sz[i].h === h ? sz : sz.map((x, k) => (k === i ? { w, h } : x)))); }} style={{ paddingVertical: 6, paddingHorizontal: 4, borderBottomWidth: 2, borderColor: on ? pLevels.sel : 'transparent' }}>
                <Text style={[body(600), { fontSize: lvFit.size, color: on ? pLevels.selText : pLevels.muted }]}>{tr(lv, lang)}</Text>
                <FxLayer fire={lvFx[i]} kind={i === 2 ? 'bubble' : 'drip'} w={lvSize[i].w} h={lvSize[i].h} colour={pLevels.sel} />
              </View>
              <Animated.View style={{ opacity: countsFade }}>
                {/* odabrana razina: značka s brojem je „tekuća” */}
                <LiquidView bubbly fill={on ? pLevels.deep : null} style={{ minWidth: 22 * kk, height: 20 * kk, paddingHorizontal: 5, borderRadius: 10 * kk, backgroundColor: on ? 'transparent' : C.line2, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={[body(700), { fontSize: 11, color: on ? SMOKE_INK : pLevels.text }, on ? inkShade(pLevels.shade) : null]}>{visibleItems(type, (i + 1) as 1 | 2 | 3).length}</Text>
                </LiquidView>
              </Animated.View>
            </Pressable>
          );
        })}
      </View>

      <Tone d={0.35}>
        <GlassPicker value={draft.glass} onPick={(glass) => onChange({ glass })} lang={lang} title={t('glass').toUpperCase()} placeholder={t('chooseGlass')} width={width} />
      </Tone>

      {/* vrh: četiri kategorije u kutovima, a u sredini (u pozadini) čaša ovog vina */}
      <SutonStage
        stage={stage}
        labels={CATEGORIES.map((c) => tr(c, lang))}
        active={cat}
        onPick={setCat}
        pos={pos}
        progress={perCat}
      />

      <View style={{ borderTopWidth: 1, borderColor: C.line }}>
        <Pager width={width} index={cat} onIndex={setCat} pages={[0, 1, 2, 3].map(page)} pos={pos} grab="page" />
      </View>

      <Tone wine={colour} d={1}>
        <RateWindow visible={ask} wine={colour} first={typeof draft.rating === 'number' ? draft.rating : null} onClose={() => setAsk(false)} onSave={finish} />
      </Tone>
    </Tone>
    </PenCtx.Provider>
    </DripPolicyProvider>
  );
}
