import { priceRangeLabel } from '../logic/money';
// Definicija obrasca za opisno ocjenjivanje vina.
// Svaka stavka i svaki ponuđeni odgovor imaju stalni ID (sprema se u bazu)
// te prijevod na hrvatski i engleski.

export type Lang = 'hr' | 'en';
export type L = { hr: string; en: string };
export type WineType = 'bijelo' | 'rose' | 'crno' | 'pjenusavo' | 'desertno';
export type Level = 1 | 2 | 3;

export type Option = { id: string; groups?: string[]; sub?: string } & L;

export type Item = {
  key: string;
  cat: 0 | 1 | 2 | 3;
  level: Level;
  multi?: boolean;
  label: L;
  def: L;
  /** Ponuđeni odgovori; ako ovise o vrsti vina, funkcija. */
  options: Option[] | ((t: WineType) => Option[]);
  /** Stavka se prikazuje samo za ove vrste vina. */
  onlyFor?: WineType[];
  /** Ljestvica od slabijeg prema jačem – ima smisla medijan. */
  ordinal?: boolean;
  /** Korisnik smije dopisati svoj odgovor. */
  custom?: boolean;
};

const o = (id: string, hr: string, en: string, groups?: string[]): Option => (groups ? { id, hr, en, groups } : { id, hr, en });
/** Aroma u podskupini (grupa aroma slijedi iz podskupine). */
const ar = (sub: string, id: string, hr: string, en: string): Option => ({ id, hr, en, sub, groups: [SUB_GROUP[sub]] });

export const CATEGORIES: L[] = [
  { hr: 'Vidno', en: 'Sight' },
  { hr: 'Mirisno', en: 'Nose' },
  { hr: 'Okusno', en: 'Palate' },
  { hr: 'Zaključno', en: 'Conclusion' }
];

export const LEVELS: L[] = [
  { hr: 'Početnik', en: 'Beginner' },
  { hr: 'Amater', en: 'Enthusiast' },
  { hr: 'Profesionalac', en: 'Professional' }
];

export const WINE_TYPES: Option[] = [
  o('bijelo', 'Bijelo', 'White'),
  o('rose', 'Rosé', 'Rosé'),
  o('crno', 'Crno', 'Red'),
  o('pjenusavo', 'Pjenušavo', 'Sparkling'),
  o('desertno', 'Desertno', 'Dessert')
];

/** Rasponi cijena (u eurima); oznake se prikazuju u valuti odabranoj u postavkama. */
const price = (id: string): Option => ({
  id,
  get hr() {
    return priceRangeLabel(id, 'hr');
  },
  get en() {
    return priceRangeLabel(id, 'en');
  }
});
export const PRICES: Option[] = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5'].map(price);

const COLOURS: Record<'white' | 'rose' | 'red', Option[]> = {
  white: [
    o('zelenkastozuta', 'Zelenkastožuta', 'Greenish yellow'),
    o('slamnatozuta', 'Slamnatožuta', 'Straw yellow'),
    o('zlatnozuta', 'Zlatnožuta', 'Golden yellow'),
    o('jantarnozuta', 'Jantarnožuta', 'Amber yellow')
  ],
  rose: [
    o('svijetloruzicasta', 'Svijetloružičasta', 'Pale pink'),
    o('losos', 'Boja lososa', 'Salmon'),
    o('kozica_luka', 'Boja kožice luka', 'Onion skin'),
    o('tresnja', 'Boja trešnje', 'Cherry')
  ],
  red: [
    o('ljubicasta', 'Ljubičasta', 'Purple'),
    o('rubin', 'Rubinski crvena', 'Ruby'),
    o('granat', 'Granatno crvena', 'Garnet'),
    o('cigla', 'Ciglastocrvena', 'Brick red'),
    o('narancastocrvena', 'Narančastocrvena', 'Orange-red')
  ]
};

// refleksije po knjizi (terminologija ASPI)
const REFLEX: Record<'white' | 'rose' | 'red', Option[]> = {
  white: [
    o('zelene', 'Zelena ili sivozelena', 'Green or grey-green'),
    o('svjetloslamnate', 'Svjetloslamnata', 'Pale straw'),
    o('staro_zlato', 'Boja starog zlata / jantarna', 'Old gold / amber'),
    o('topaz', 'Topaz / zeleno-zlatna', 'Topaz / green-gold')
  ],
  rose: [
    o('blagoruzicaste', 'Blagoružičasta', 'Soft pink'),
    o('bakrene', 'Bakrena', 'Copper'),
    o('zivahnoruzicaste', 'Živahnoružičasta', 'Vivid pink'),
    o('ljubicastoruzicaste', 'Ljubičastoružičasta', 'Purple-pink')
  ],
  red: [
    o('plavoljubicaste', 'Plavoljubičasta', 'Blue-purple'),
    o('ljubicaste', 'Ljubičasta', 'Purple'),
    o('granatne', 'Granatna / narančasta', 'Garnet / orange'),
    o('ciglaste', 'Ciglasta', 'Brick')
  ]
};

const family = (t: WineType): 'white' | 'rose' | 'red' => (t === 'rose' ? 'rose' : t === 'crno' ? 'red' : 'white');


/** Sve boje (za tražilicu, koja ne zna vrstu vina unaprijed). */
export const ALL_COLOURS: Option[] = [...COLOURS.white, ...COLOURS.rose, ...COLOURS.red];
export const ALL_REFLEX: Option[] = [...REFLEX.white, ...REFLEX.rose, ...REFLEX.red];

const SUGAR_STILL: Option[] = [o('suho', 'Suho', 'Dry'), o('polusuho', 'Polusuho', 'Off-dry'), o('poluslatko', 'Poluslatko', 'Medium sweet'), o('slatko', 'Slatko', 'Sweet')];
// pjenušci po doziranju šećera
const SUGAR_SPARKLING: Option[] = [
  o('pas_dose', 'Pas dosé (nulta doza)', 'Pas dosé (zero dosage)'), o('extra_brut', 'Extra brut', 'Extra brut'), o('brut', 'Brut', 'Brut'),
  o('extra_dry', 'Extra dry', 'Extra dry'), o('sec', 'Sec (dry)', 'Sec (dry)'), o('demi_sec', 'Demi sec', 'Demi sec'), o('slatko', 'Slatko', 'Sweet')
];

const ALCOHOL_LEVEL: Option[] = [
  o('slabo', 'Slabo izražen', 'Low'),
  o('umjereno', 'Umjereno izražen', 'Moderate'),
  o('izrazen', 'Izražen', 'Pronounced'),
  o('previse', 'Previše izražen', 'Excessive')
];

// HSK grupe aroma i podskupine u prepoznavanju aroma
export const AROMA_SUBS: (L & { id: string })[] = [
  { id: 'agrumi', hr: 'Agrumi', en: 'Citrus' }, { id: 'svjeze_voce', hr: 'Svježe voće', en: 'Fresh fruit' }, { id: 'egzoticno', hr: 'Egzotično voće', en: 'Tropical fruit' },
  { id: 'bobicasto', hr: 'Bobičasto, crveno i crno šumsko voće', en: 'Berries, red and black fruit' }, { id: 'suseno', hr: 'Sušeno i prosušeno voće', en: 'Dried fruit and nuts' },
  { id: 'dzem', hr: 'Džem', en: 'Jam' }, { id: 'cvijece', hr: 'Cvijeće', en: 'Flowers' }, { id: 'travnato', hr: 'Travnato i biljno', en: 'Grassy and vegetal' },
  { id: 'bilje', hr: 'Aromatično bilje', en: 'Aromatic herbs' }, { id: 'aromaticna', hr: 'Aromatična', en: 'Resinous' }, { id: 'mirodije', hr: 'Mirodije', en: 'Spices' },
  { id: 'minerali', hr: 'Minerali', en: 'Minerals' }, { id: 'przene', hr: 'Pržene namirnice', en: 'Roasted' }, { id: 'empireumatske', hr: 'Empireumatske arome', en: 'Empyreumatic' },
  { id: 'zivotinjske', hr: 'Arome životinjskog podrijetla', en: 'Animal' }, { id: 'razne', hr: 'Razne arome', en: 'Other' }, { id: 'eterske', hr: 'Eterske arome', en: 'Ethereal' }
];
const SUB_GROUP: Record<string, string> = {
  agrumi: 'vocne', svjeze_voce: 'vocne', egzoticno: 'vocne', bobicasto: 'vocne', suseno: 'vocne', dzem: 'vocne',
  cvijece: 'cvjetne', travnato: 'biljne', bilje: 'biljne', aromaticna: 'biljne', mirodije: 'zacinske', minerali: 'minerali',
  przene: 'empireumatske', empireumatske: 'empireumatske', zivotinjske: 'zivotinjske', razne: 'ostale', eterske: 'ostale'
};

export const ITEMS: Item[] = [
  // ---------- VIDNO ----------
  {
    key: 'boja', cat: 0, level: 1, ordinal: false,
    label: { hr: 'Boja', en: 'Colour' },
    def: { hr: 'Osnovna nijansa vina promatrana na bijeloj podlozi. Može upućivati na sortu, starost i razvoj vina.', en: 'The main hue of the wine against a white background. It can hint at the grape, age and development.' },
    options: (t) => (t === 'pjenusavo' ? [...COLOURS.white, ...COLOURS.rose, ...COLOURS.red] : COLOURS[family(t)])
  },
  {
    key: 'bistroca', cat: 0, level: 2, ordinal: true,
    label: { hr: 'Bistroća', en: 'Clarity' },
    def: { hr: 'Stupanj prozirnosti i čistoće vina – ima li u njemu čestica ili zamućenja.', en: 'How transparent and clean the wine is – any particles or haze.' },
    options: [o('maglicasto', 'Maglićasto', 'Hazy'), o('prilicno_bistro', 'Prilično bistro', 'Fairly clear'), o('bistro', 'Bistro', 'Clear'), o('kristalno', 'Kristalno', 'Crystal clear'), o('sjajno', 'Sjajno', 'Brilliant')]
  },
  {
    key: 'obojenost', cat: 0, level: 2, ordinal: true,
    label: { hr: 'Obojenost', en: 'Colour intensity' },
    def: { hr: 'Intenzitet i dubina boje vina.', en: 'The depth and intensity of the colour.' },
    options: [o('slabo', 'Slabo', 'Pale'), o('srednje', 'Srednje', 'Medium'), o('izrazito', 'Izrazito', 'Pronounced'), o('duboko', 'Duboko', 'Deep'), o('vrlo_intenzivno', 'Vrlo intenzivno', 'Very intense')]
  },
  {
    key: 'refleksije', cat: 0, level: 3,
    label: { hr: 'Refleksije', en: 'Rim hues' },
    def: { hr: 'Sekundarne nijanse na rubu vina u čaši. Mogu upućivati na razvojni stupanj.', en: 'Secondary hues at the rim of the wine in the glass. They can hint at its development.' },
    options: (t) => (t === 'pjenusavo' ? [...REFLEX.white, ...REFLEX.rose, ...REFLEX.red] : REFLEX[family(t)])
  },
  {
    key: 'fluidnost', cat: 0, level: 3, ordinal: true, onlyFor: ['bijelo', 'rose', 'crno', 'desertno'],
    label: { hr: 'Fluidnost / gustoća', en: 'Viscosity' },
    def: { hr: 'Kako vino teče niz stijenke čaše nakon vrtnje. Utječu alkohol, šećeri i ekstrakt. Kod pjenušaca se ne ocjenjuje jer se pjenušac ne vrti.', en: 'How the wine flows down the glass after swirling – shaped by alcohol, sugar and extract. Not judged for sparkling wine, which is not swirled.' },
    options: [o('tanko', 'Tanko', 'Thin'), o('slabe_gustoce', 'Slabe gustoće', 'Light'), o('prilicno_gusto', 'Prilično gusto', 'Fairly dense'), o('gusto', 'Gusto', 'Dense'), o('rastezljivo', 'Rastezljivo', 'Viscous')]
  },
  {
    key: 'suze', cat: 0, level: 3, multi: true,
    label: { hr: 'Vinske suze', en: 'Tears (legs)' },
    def: { hr: 'Kapljice koje se nakon vrtnje spuštaju niz stijenke čaše. Nisu samostalan pokazatelj kvalitete.', en: 'Droplets running down the glass after swirling. Not a sign of quality on their own.' },
    options: [o('brze_tanke', 'Brze i tanke', 'Fast and thin'), o('spore_guste', 'Spore i guste', 'Slow and thick'), o('brojne', 'Brojne', 'Many'), o('rijetke', 'Rijetke', 'Few'), o('izrazene', 'Izražene i dugotrajne', 'Pronounced and lasting')]
  },
  {
    key: 'pjena', cat: 0, level: 2, onlyFor: ['pjenusavo'], ordinal: true,
    label: { hr: 'Pjena', en: 'Mousse' },
    def: { hr: 'Kako se stvara pjena kad se pjenušac natoči.', en: 'How the foam forms when the sparkling wine is poured.' },
    options: [o('nema', 'Nije prisutna', 'None'), o('kratkotrajna', 'Kratkotrajna', 'Short-lived'), o('ovratnik', 'Oblika ovratnika', 'Forms a collar'), o('obilna', 'Obilna', 'Abundant')]
  },
  {
    key: 'mj_velicina', cat: 0, level: 3, onlyFor: ['pjenusavo'], ordinal: true,
    label: { hr: 'Veličina mjehurića', en: 'Bubble size' },
    def: { hr: 'Perlanje: što su mjehurići sitniji i ujednačeniji, to je pjenušac obično pažljivije rađen.', en: 'The perlage: finer, more even bubbles usually mean a more carefully made wine.' },
    options: [o('poveliki', 'Poveliki', 'Large'), o('prilicno_sitni', 'Prilično sitni', 'Fairly fine'), o('vrlo_sitni', 'Vrlo sitni', 'Very fine'), o('najsitniji', 'Najsitniji', 'Finest')]
  },
  {
    key: 'mj_broj', cat: 0, level: 3, onlyFor: ['pjenusavo'], ordinal: true,
    label: { hr: 'Broj mjehurića', en: 'Number of bubbles' },
    def: { hr: 'Koliko se mjehurića diže kroz vino.', en: 'How many bubbles rise through the wine.' },
    options: [o('malobrojni', 'Malobrojni', 'Few'), o('prilicno_brojni', 'Prilično brojni', 'Fairly many'), o('brojni', 'Brojni', 'Many'), o('vrlo_brojni', 'Vrlo brojni', 'Very many')]
  },
  {
    key: 'mj_trajnost', cat: 0, level: 3, onlyFor: ['pjenusavo'], ordinal: true,
    label: { hr: 'Trajnost mjehurića', en: 'Bubble persistence' },
    def: { hr: 'Koliko dugo se mjehurići dižu u nizu („mali lančani vodoskok”).', en: 'How long the bubbles keep rising in fine chains.' },
    options: [o('iscezavajuca', 'Iščezavajuća', 'Fading'), o('prilicno_trajna', 'Prilično trajna', 'Fairly lasting'), o('trajna', 'Trajna', 'Lasting'), o('vrlo_trajna', 'Vrlo trajna', 'Very lasting')]
  },
  // ---------- MIRISNO ----------
  // Prvo grupe aroma – one sužavaju popis u "Prepoznavanju aroma".
  {
    key: 'grupe', cat: 1, level: 1, multi: true, custom: true,
    label: { hr: 'Grupe aroma', en: 'Aroma groups' },
    def: { hr: 'Kojim skupinama pripadaju mirisi koje osjećaš. Odabrane grupe sužavaju popis u prepoznavanju aroma.', en: 'Which families the smells belong to. The groups you pick narrow the list in Aromas.' },
    options: [
      o('vocne', 'Voće', 'Fruit'), o('cvjetne', 'Cvijeće', 'Flowers'), o('biljne', 'Travnate arome', 'Grassy / herbal'), o('zacinske', 'Mirodije / začini', 'Spices'),
      o('minerali', 'Minerali', 'Minerals'), o('empireumatske', 'Empireumatske arome', 'Empyreumatic (roasted, smoky)'), o('zivotinjske', 'Arome životinjskog podrijetla', 'Animal'),
      o('ostale', 'Razne i eterske arome', 'Other and ethereal')
    ]
  },
  {
    key: 'arome', cat: 1, level: 1, multi: true, custom: true,
    label: { hr: 'Prepoznavanje aroma', en: 'Aromas' },
    def: { hr: 'Konkretni mirisi koje prepoznaješ, složeni po podskupinama. Ako si odabrao grupe aroma, ovdje su samo arome iz tih grupa.', en: 'The specific smells you recognise, sorted into families. If you picked aroma groups, only those families are shown.' },
    options: [
      ar('agrumi', 'naranca', 'Naranča', 'Orange'), ar('agrumi', 'bergamot', 'Bergamot', 'Bergamot'), ar('agrumi', 'limeta', 'Limeta', 'Lime'), ar('agrumi', 'limun', 'Limun', 'Lemon'),
      ar('agrumi', 'mandarina', 'Mandarina', 'Tangerine'), ar('agrumi', 'grejp', 'Grejp', 'Grapefruit'), ar('agrumi', 'ruzicasti_grejp', 'Ružičasti grejp', 'Pink grapefruit'),
      ar('svjeze_voce', 'zelena_jabuka', 'Jabuka', 'Apple'), ar('svjeze_voce', 'kruska', 'Kruška', 'Pear'), ar('svjeze_voce', 'dunja', 'Dunja', 'Quince'), ar('svjeze_voce', 'breskva', 'Breskva', 'Peach'),
      ar('svjeze_voce', 'marelica', 'Marelica', 'Apricot'), ar('svjeze_voce', 'tresnja', 'Trešnja', 'Cherry'), ar('svjeze_voce', 'maraska', 'Maraska', 'Sour cherry'), ar('svjeze_voce', 'sljiva', 'Šljiva', 'Plum'),
      ar('egzoticno', 'ananas', 'Ananas', 'Pineapple'), ar('egzoticno', 'banana', 'Banana', 'Banana'), ar('egzoticno', 'marakuja', 'Marakuja', 'Passion fruit'), ar('egzoticno', 'lici', 'Liči', 'Lychee'),
      ar('egzoticno', 'mango', 'Mango', 'Mango'), ar('egzoticno', 'papaja', 'Papaja', 'Papaya'),
      ar('bobicasto', 'jagoda', 'Jagoda', 'Strawberry'), ar('bobicasto', 'sumska_jagoda', 'Šumska jagoda', 'Wild strawberry'), ar('bobicasto', 'malina', 'Malina', 'Raspberry'), ar('bobicasto', 'kupina', 'Kupina', 'Blackberry'),
      ar('bobicasto', 'borovnica', 'Borovnica', 'Blueberry'), ar('bobicasto', 'ribiz', 'Ribiz', 'Currant'), ar('bobicasto', 'ogrozd', 'Ogrozd', 'Gooseberry'),
      ar('suseno', 'suho_voce', 'Suho voće', 'Dried fruit'), ar('suseno', 'suha_smokva', 'Suha smokva', 'Dried fig'), ar('suseno', 'suha_sljiva', 'Suha šljiva', 'Prune'), ar('suseno', 'grozdice', 'Grožđice', 'Raisins'),
      ar('suseno', 'datulja', 'Datulja', 'Date'), ar('suseno', 'badem', 'Badem', 'Almond'), ar('suseno', 'orah', 'Orah', 'Walnut'), ar('suseno', 'ljesnjak', 'Lješnjak', 'Hazelnut'),
      ar('suseno', 'kikiriki', 'Kikiriki', 'Peanut'), ar('suseno', 'kesten', 'Kesten', 'Chestnut'), ar('suseno', 'rogac', 'Rogač', 'Carob'), ar('suseno', 'kokos', 'Kokos', 'Coconut'),
      ar('dzem', 'dzem_sljiva', 'Džem od šljiva', 'Plum jam'), ar('dzem', 'dzem_marelica', 'Džem od marelica', 'Apricot jam'), ar('dzem', 'dzem_tresnja', 'Džem od trešanja', 'Cherry jam'),
      ar('dzem', 'dzem_jabuka', 'Džem od jabuka', 'Apple jam'), ar('dzem', 'kuhano_voce', 'Kuhano voće', 'Cooked fruit'),
      ar('cvijece', 'bagrem', 'Akacija (bagrem)', 'Acacia'), ar('cvijece', 'glog', 'Glog', 'Hawthorn'), ar('cvijece', 'iris', 'Iris', 'Iris'), ar('cvijece', 'djurdjica', 'Đurđica', 'Lily of the valley'),
      ar('cvijece', 'cvijet_breskve', 'Cvjetovi breskve', 'Peach blossom'), ar('cvijece', 'cvijet_badema', 'Cvjetovi badema', 'Almond blossom'), ar('cvijece', 'brnistra', 'Brnistra', 'Broom'),
      ar('cvijece', 'ruza', 'Ruža', 'Rose'), ar('cvijece', 'bazga', 'Bazga', 'Elderflower'), ar('cvijece', 'lipa', 'Lipa', 'Linden'), ar('cvijece', 'ljubicica', 'Ljubičica', 'Violet'),
      ar('travnato', 'trava', 'Trava', 'Grass'), ar('travnato', 'sijeno', 'Sijeno', 'Hay'), ar('travnato', 'paprat', 'Paprat', 'Fern'), ar('travnato', 'morske_alge', 'Morske alge', 'Seaweed'),
      ar('travnato', 'list_rajcice', 'List rajčice', 'Tomato leaf'), ar('travnato', 'kopriva', 'Kopriva', 'Nettle'), ar('travnato', 'nezrelo_voce', 'Nezrelo voće', 'Unripe fruit'), ar('travnato', 'gljive', 'Gljive', 'Mushroom'),
      ar('travnato', 'tartuf', 'Tartuf', 'Truffle'), ar('travnato', 'mahovina', 'Mahovina', 'Moss'), ar('travnato', 'ljuska_oraha', 'Zelena ljuska oraha', 'Green walnut husk'), ar('travnato', 'paprika', 'Paprika', 'Bell pepper'),
      ar('travnato', 'siblje', 'Šiblje', 'Brushwood'), ar('travnato', 'povrce', 'Povrće', 'Vegetables'), ar('travnato', 'kvasac', 'Kvasac', 'Yeast'),
      ar('bilje', 'medit_bilje', 'Mediteransko bilje', 'Mediterranean herbs'), ar('bilje', 'lovor', 'Lovor', 'Bay leaf'), ar('bilje', 'kopar', 'Kopar', 'Dill'), ar('bilje', 'bosiljak', 'Bosiljak', 'Basil'),
      ar('bilje', 'koromac', 'Komorač', 'Fennel'), ar('bilje', 'list_caja', 'List čaja', 'Tea leaf'), ar('bilje', 'mazuran', 'Mažuran', 'Marjoram'), ar('bilje', 'metvica', 'Metvica', 'Mint'),
      ar('bilje', 'origano', 'Origano', 'Oregano'), ar('bilje', 'timijan', 'Timijan', 'Thyme'), ar('bilje', 'persin', 'Peršin', 'Parsley'), ar('bilje', 'ruzmarin', 'Ružmarin', 'Rosemary'), ar('bilje', 'kadulja', 'Kadulja', 'Sage'),
      ar('aromaticna', 'smreka', 'Smreka', 'Juniper'), ar('aromaticna', 'sladic', 'Sladić', 'Liquorice'), ar('aromaticna', 'bor', 'Bor', 'Pine'), ar('aromaticna', 'cedar', 'Cedar', 'Cedar'),
      ar('mirodije', 'anis', 'Anis', 'Anise'), ar('mirodije', 'zvjezdasti_anis', 'Zvjezdasti anis', 'Star anise'), ar('mirodije', 'cimet', 'Cimet', 'Cinnamon'), ar('mirodije', 'klincic', 'Klinčići', 'Clove'),
      ar('mirodije', 'muskatni', 'Muškatni oraščić', 'Nutmeg'), ar('mirodije', 'papar', 'Crni papar', 'Black pepper'), ar('mirodije', 'bijeli_papar', 'Bijeli papar', 'White pepper'), ar('mirodije', 'zeleni_papar', 'Zeleni papar', 'Green pepper'),
      ar('mirodije', 'ruzicasti_papar', 'Ružičasti papar', 'Pink pepper'), ar('mirodije', 'vanilija', 'Vanilija', 'Vanilla'), ar('mirodije', 'safran', 'Šafran', 'Saffron'), ar('mirodije', 'djumbir', 'Đumbir', 'Ginger'),
      ar('minerali', 'kremen', 'Kremen (silicij)', 'Flint'), ar('minerali', 'stijena', 'Stijena', 'Stone'), ar('minerali', 'granit', 'Granit', 'Granite'), ar('minerali', 'zeljezo', 'Željezo', 'Iron'),
      ar('minerali', 'kalcij', 'Kalcij', 'Calcium'), ar('minerali', 'magnezij', 'Magnezij', 'Magnesium'), ar('minerali', 'bakar', 'Bakar', 'Copper'),
      ar('przene', 'kakao', 'Kakao', 'Cocoa'), ar('przene', 'kava', 'Kava', 'Coffee'), ar('przene', 'kaucuk', 'Kaučuk', 'Rubber'), ar('przene', 'karamel', 'Karamela', 'Caramel'),
      ar('przene', 'przeni_bademi', 'Prženi bademi', 'Roasted almonds'), ar('przene', 'przeni_jecam', 'Prženi, dimljeni ječam', 'Roasted, smoked barley'), ar('przene', 'tost', 'Tostirani kruh', 'Toast'),
      ar('empireumatske', 'dim', 'Dimljeno', 'Smoke'), ar('empireumatske', 'dimljena_kava', 'Dimljena kava', 'Smoky coffee'), ar('empireumatske', 'cokolada', 'Čokolada za kuhanje', 'Dark chocolate'),
      ar('empireumatske', 'kruh', 'Korica kruha', 'Bread crust'), ar('empireumatske', 'brioche', 'Brioche', 'Brioche'), ar('empireumatske', 'przeni_ljesnjaci', 'Prženi lješnjaci', 'Roasted hazelnuts'), ar('empireumatske', 'duhan', 'Duhan', 'Tobacco'),
      ar('zivotinjske', 'maslac', 'Svježi maslac', 'Fresh butter'), ar('zivotinjske', 'jogurt', 'Jogurt', 'Yoghurt'), ar('zivotinjske', 'vrhnje', 'Vrhnje', 'Cream'), ar('zivotinjske', 'divljac', 'Divljač', 'Game'),
      ar('zivotinjske', 'koza', 'Koža', 'Leather'), ar('zivotinjske', 'krzno', 'Krzno', 'Fur'),
      ar('razne', 'sir', 'Sir', 'Cheese'), ar('razne', 'med', 'Med', 'Honey'), ar('razne', 'petrolej', 'Petrolej', 'Petrol'),
      ar('eterske', 'engleske_karamele', 'Engleske karamele', 'Pear drops'), ar('eterske', 'vosak', 'Vosak', 'Wax'), ar('eterske', 'sapun', 'Sapun', 'Soap'), ar('eterske', 'lak', 'Lak', 'Varnish')
    ]
  },
  {
    key: 'jakostM', cat: 1, level: 1, ordinal: true,
    label: { hr: 'Jakost mirisa', en: 'Aroma intensity' },
    def: { hr: 'Snaga mirisa koju osjetiš kad približiš nos čaši.', en: 'How strong the aroma is when you bring your nose to the glass.' },
    options: [o('neizrazen', 'Neizražen', 'Faint'), o('slabo', 'Slabo izražen', 'Light'), o('prilicno', 'Prilično izražen', 'Moderate'), o('izrazen', 'Izražen', 'Pronounced'), o('vrlo', 'Vrlo izražen', 'Very pronounced')]
  },
  {
    key: 'kakvocaM', cat: 1, level: 2, ordinal: true,
    label: { hr: 'Kakvoća mirisa', en: 'Aroma quality' },
    def: { hr: 'Čistoća, ugodnost, profinjenost i tipičnost mirisa, bez nepoželjnih nota.', en: 'How clean, pleasant, refined and typical the aroma is, with no faults.' },
    options: [o('osrednja', 'Osrednja', 'Average'), o('fina', 'Fina', 'Fine'), o('izvrsna', 'Izvrsna', 'Excellent')]
  },
  {
    key: 'kompleksnost', cat: 1, level: 2, ordinal: true,
    label: { hr: 'Kompleksnost', en: 'Complexity' },
    def: { hr: 'Širina i raznolikost aromatskog profila i njegov razvoj u čaši.', en: 'How broad and varied the aromas are and how they develop in the glass.' },
    options: [o('jednostavno', 'Jednostavno', 'Simple'), o('prilicno_kompleksno', 'Prilično kompleksno', 'Fairly complex'), o('kompleksno', 'Kompleksno', 'Complex'), o('vrlo_kompleksno', 'Vrlo kompleksno', 'Very complex')]
  },
  {
    key: 'mane', cat: 1, level: 2, multi: true, custom: true,
    label: { hr: 'Mane vina', en: 'Faults' },
    def: { hr: 'Neželjeni mirisi koji upućuju na grešku u vinu. Najpoznatiji je miris po čepu (TCA) – vino koje miriše na mokri karton ili podrum.', en: 'Unwanted smells that point to a fault. The best known is cork taint (TCA) – a smell of wet cardboard or a damp cellar.' },
    options: [
      o('bez_mana', 'Bez mana', 'No faults'), o('cep', 'Pluto (čep)', 'Cork (TCA)'), o('ocat', 'Ocat', 'Vinegar'), o('sumpor', 'Sumpor', 'Sulphur'), o('trula_jaja', 'Trula jaja', 'Rotten eggs'),
      o('konj', 'Konj (štala)', 'Horse (stable)'), o('plijesan', 'Plijesan', 'Mould'), o('mokro_drvo', 'Mokro drvo', 'Wet wood'), o('mokro', 'Mokro (vlažan podrum)', 'Damp'),
      o('zemljano', 'Zemljano', 'Earthy'), o('prezrela_jabuka', 'Prezrela jabuka', 'Overripe apple'), o('ljepilo', 'Ljepilo', 'Glue'), o('medicinska', 'Medicinska lužina', 'Medicinal'),
      o('katran', 'Katran', 'Tar'), o('plastika', 'Plastika', 'Plastic'), o('cvjetaca', 'Cvjetača', 'Cauliflower'), o('pero', 'Pero', 'Feathers'), o('vosak_mana', 'Vosak', 'Wax'),
      o('biljno_jako', 'Intenzivna biljna aroma', 'Intense vegetal')
    ]
  },
  {
    key: 'bouquet', cat: 1, level: 3, multi: true,
    label: { hr: 'Bouquet', en: 'Bouquet' },
    def: { hr: 'Podrijetlo mirisa: primarni dolaze iz grožđa, sekundarni nastaju vrenjem, a tercijarni odležavanjem i starenjem.', en: 'Where the smells come from: primary from the grape, secondary from fermentation, tertiary from ageing.' },
    options: [o('primarne', 'Primarne', 'Primary'), o('sekundarne', 'Sekundarne', 'Secondary'), o('tercijarne', 'Tercijarne', 'Tertiary')]
  },
  {
    key: 'drvo', cat: 1, level: 3, ordinal: true,
    label: { hr: 'Odležavanje u drvu', en: 'Oak' },
    def: { hr: 'Koliko se osjeti bačva (barrique). Jače paljenje bačve daje dimljene i zapaljene note, slabije kokos i vaniliju.', en: 'How much oak (barrique) shows. A heavier toast gives smoky, burnt notes; a lighter one coconut and vanilla.' },
    options: [o('bez', 'Bez drva', 'No oak'), o('slabo', 'Slabo paljenje', 'Light toast'), o('srednje', 'Srednje paljenje', 'Medium toast'), o('jako', 'Jako paljenje', 'Heavy toast')]
  },
  // ---------- OKUSNO ----------
  {
    key: 'seceri', cat: 2, level: 1, ordinal: true,
    label: { hr: 'Šećeri', en: 'Sweetness' },
    def: { hr: 'Količina neprevrelog šećera. Mirna vina: suho do 4 g/l, polusuho 4–12, poluslatko 12–50, slatko više od 50 g/l. Pjenušci: pas dosé < 3, extra brut < 6, brut < 12, extra dry 12–17, sec 17–32, demi sec 33–50, slatko > 50 g/l.', en: 'Residual sugar. Still: dry up to 4 g/l, off-dry 4–12, medium sweet 12–50, sweet over 50. Sparkling: pas dosé < 3, extra brut < 6, brut < 12, extra dry 12–17, sec 17–32, demi sec 33–50, sweet > 50 g/l.' },
    options: (t) => (t === 'pjenusavo' ? SUGAR_SPARKLING : SUGAR_STILL)
  },
  {
    key: 'svjezina', cat: 2, level: 1, ordinal: true,
    label: { hr: 'Svježina', en: 'Freshness' },
    def: { hr: 'Osjećaj živosti i osvježavajuće kiselosti u ustima.', en: 'The lively, refreshing acidity you feel in the mouth.' },
    options: [o('niska', 'Niska', 'Low'), o('umjerena', 'Umjerena', 'Moderate'), o('izrazena', 'Izražena', 'Pronounced'), o('visoka', 'Visoka', 'High')]
  },
  {
    key: 'struktura', cat: 2, level: 1, ordinal: true,
    label: { hr: 'Opća struktura', en: 'Body' },
    def: { hr: 'Ukupni osjećaj vina u ustima – tijelo i odnos sastojaka.', en: 'The overall feel of the wine in the mouth – its body and balance of components.' },
    options: [o('lagana', 'Lagana', 'Light'), o('srednje', 'Srednje puno tijelo', 'Medium-bodied'), o('puno', 'Puno tijelo', 'Full-bodied'), o('robusna', 'Robusna', 'Robust')]
  },
  {
    key: 'alkoholi', cat: 2, level: 2, ordinal: true,
    label: { hr: 'Alkoholi', en: 'Alcohol' },
    def: { hr: 'Alkohol daje vinu toplinu, punoću i osjećaj mekoće.', en: 'Alcohol gives warmth, fullness and softness.' },
    options: ALCOHOL_LEVEL
  },
  {
    key: 'tanini', cat: 2, level: 2, onlyFor: ['crno', 'rose', 'desertno'], ordinal: true,
    label: { hr: 'Tanini', en: 'Tannins' },
    def: { hr: 'Fenolni spojevi koji daju trpkost i osjećaj suhoće u ustima.', en: 'Phenolic compounds that give grip and a drying feel.' },
    options: [o('blagi', 'Blagi', 'Soft'), o('malo', 'Malo izraženi', 'Slight'), o('prilicno', 'Prilično izraženi', 'Moderate'), o('izrazeni', 'Izraženi', 'Pronounced'), o('trpki', 'Trpki', 'Astringent')]
  },
  {
    key: 'ravnoteza', cat: 2, level: 2, ordinal: true,
    label: { hr: 'Ravnoteža', en: 'Balance' },
    def: { hr: 'Sklad između alkohola, kiselina, šećera, tanina i ekstrakta.', en: 'How alcohol, acidity, sugar, tannin and extract balance each other.' },
    options: [o('slabo', 'Slabo uravnoteženo', 'Unbalanced'), o('prilicno', 'Prilično uravnoteženo', 'Fairly balanced'), o('uravnotezeno', 'Uravnoteženo', 'Balanced'), o('vrlo', 'Vrlo skladno', 'Very harmonious')]
  },
  {
    key: 'iat', cat: 2, level: 2, ordinal: true,
    label: { hr: 'Trajnost (IAT)', en: 'Finish' },
    def: { hr: 'Koliko dugo nakon gutanja ostaju okusni i aromatski dojmovi.', en: 'How long the taste and aromas last after swallowing.' },
    options: [o('kratka', 'Kratka', 'Short'), o('srednja', 'Srednja', 'Medium'), o('duga', 'Duga', 'Long'), o('vrlo_duga', 'Vrlo duga', 'Very long')]
  },
  {
    key: 'visi', cat: 2, level: 3, ordinal: true,
    label: { hr: 'Viši alkoholi', en: 'Polyols' },
    def: { hr: 'Utječu na mekoću i strukturu vina.', en: 'They add to the softness and structure of the wine.' },
    options: ALCOHOL_LEVEL
  },
  {
    key: 'mineral', cat: 2, level: 3, ordinal: true,
    label: { hr: 'Mineralne tvari', en: 'Minerality' },
    def: { hr: 'Dojmovi slanosti, kamena, kremena i sličnih mineralnih asocijacija.', en: 'Impressions of salinity, stone, flint and similar mineral notes.' },
    options: [o('slabo', 'Slabo mineralno', 'Low'), o('mineralno', 'Mineralno', 'Mineral'), o('slankasto', 'Slankasto', 'Saline'), o('izrazito', 'Izrazito mineralno', 'Very mineral')]
  },
  {
    key: 'jakostO', cat: 2, level: 3, ordinal: true,
    label: { hr: 'Jakost okusa', en: 'Flavour intensity' },
    def: { hr: 'Koliko je okus izražen i snažan na nepcu.', en: 'How pronounced and powerful the flavour is.' },
    options: [o('neizrazen', 'Neizražen', 'Faint'), o('slabo', 'Slabo izražen', 'Light'), o('prilicno', 'Prilično izražen', 'Moderate'), o('izrazen', 'Izražen', 'Pronounced'), o('jako', 'Jako izražen', 'Very pronounced')]
  },
  {
    key: 'kakvocaO', cat: 2, level: 3, ordinal: true,
    label: { hr: 'Kakvoća okusa', en: 'Flavour quality' },
    def: { hr: 'Kvaliteta ukupnog okusno-mirisnog dojma.', en: 'The quality of the overall flavour impression.' },
    options: [o('osrednja', 'Osrednja', 'Average'), o('fina', 'Fina', 'Fine'), o('izvrsna', 'Izvrsna', 'Excellent')]
  },
  // ---------- ZAKLJUČNO ----------
  {
    key: 'omjer', cat: 3, level: 1, ordinal: true,
    label: { hr: 'Omjer cijene i kvalitete', en: 'Value for money' },
    def: { hr: 'Isplati li se vino za cijenu koju si platio.', en: 'Is the wine worth what you paid for it.' },
    options: [o('neprihvatljiv', 'Neprihvatljiv', 'Poor'), o('prihvatljiv', 'Prihvatljiv', 'Acceptable'), o('uravnotezen', 'Uravnotežen', 'Fair'), o('izvrstan', 'Izvrstan', 'Excellent')]
  },
  {
    key: 'uskl', cat: 3, level: 2, multi: true, custom: true,
    label: { hr: 'Usklađivanje', en: 'Food pairing' },
    def: { hr: 'S kojom hranom vino najbolje ide.', en: 'The food the wine goes best with.' },
    options: [o('riba', 'Riba', 'Fish'), o('skoljke', 'Školjke', 'Shellfish'), o('bijelo_meso', 'Bijelo meso', 'White meat'), o('crveno_meso', 'Crveno meso', 'Red meat'), o('divljac', 'Divljač', 'Game'), o('zreli_sirevi', 'Zreli sirevi', 'Aged cheese'), o('salate', 'Salate', 'Salads'), o('deserti', 'Deserti', 'Desserts')]
  },
  {
    key: 'sklad', cat: 3, level: 3, ordinal: true,
    label: { hr: 'Sklad', en: 'Harmony' },
    def: { hr: 'Koliko su svi sastojci vina međusobno usklađeni – dominira li nešto.', en: 'How well everything fits together – does anything dominate?' },
    options: [o('neuskladeno', 'Neusklađeno', 'Disjointed'), o('prilicno', 'Prilično skladno', 'Fairly harmonious'), o('skladno', 'Skladno', 'Harmonious'), o('vrlo', 'Vrlo skladno', 'Very harmonious')]
  },
  {
    key: 'razvoj', cat: 3, level: 3, ordinal: true,
    label: { hr: 'Razvojni stupanj', en: 'Development' },
    def: { hr: 'U kojoj je fazi razvoja vino i je li spremno za pijenje.', en: 'Where the wine is in its life and whether it is ready to drink.' },
    options: [o('nezrelo', 'Nezrelo', 'Unready'), o('mlado', 'Mlado', 'Youthful'), o('spremno', 'Spremno', 'Ready'), o('zrelo', 'Zrelo', 'Mature'), o('staro', 'Staro', 'Old'), o('ostarjelo', 'Ostarjelo', 'Past its peak')]
  },
  {
    key: 'sazr', cat: 3, level: 3, ordinal: true,
    label: { hr: 'Mogućnost sazrijevanja', en: 'Ageing potential' },
    def: { hr: 'Potencijal daljnjeg čuvanja i razvoja u boci.', en: 'How much longer it can age and develop in the bottle.' },
    options: [o('nema', 'Nema potencijala', 'None'), o('uskoro', 'Piti uskoro', 'Drink soon'), o('nekoliko', 'Nekoliko godina', 'A few years'), o('dugo', 'Dugo odležavanje', 'Long ageing')]
  },
  {
    key: 'njega', cat: 3, level: 3, multi: true, custom: true,
    label: { hr: 'Njega vina', en: 'Winemaking & care' },
    def: { hr: 'Postupci čuvanja i pripreme vina.', en: 'How the wine was kept and should be prepared.' },
    options: [o('inox', 'Inox', 'Stainless steel'), o('bacva', 'Drvena bačva', 'Oak barrel'), o('boca', 'Boca', 'Bottle ageing'), o('sur_lie', 'Sur lie', 'Sur lie'), o('dekantirati', 'Dekantirati', 'Decant')]
  },
  {
    key: 'temp', cat: 3, level: 3, ordinal: true,
    label: { hr: 'Temperatura posluživanja', en: 'Serving temperature' },
    def: { hr: 'Preporučena temperatura vina u čaši.', en: 'The recommended temperature in the glass.' },
    options: [o('t6', '6–8 °C', '6–8 °C'), o('t8', '8–10 °C', '8–10 °C'), o('t10', '10–12 °C', '10–12 °C'), o('t12', '12–14 °C', '12–14 °C'), o('t15', '15–18 °C', '15–18 °C')]
  },
  {
    key: 'uskl_struktura', cat: 3, level: 3, ordinal: true,
    label: { hr: 'Usklađivanje: struktura', en: 'Pairing: structure' },
    def: { hr: 'Koliko je vino strukturirano za sljubljivanje s hranom – jača jela traže strukturiranije vino.', en: 'How structured the wine is for pairing – richer dishes need a more structured wine.' },
    options: [o('slabo', 'Slabo strukturirano', 'Lightly structured'), o('prilicno', 'Prilično strukturirano', 'Fairly structured'), o('strukturirano', 'Strukturirano', 'Structured')]
  },
  {
    key: 'uskl_aroma', cat: 3, level: 3, ordinal: true,
    label: { hr: 'Usklađivanje: aromatičnost', en: 'Pairing: aromatic intensity' },
    def: { hr: 'Koliko su arome vina izražene uz hranu – aromatičnija jela traže aromatičnije vino.', en: 'How aromatic the wine is alongside food – more aromatic dishes need a more aromatic wine.' },
    options: [o('slabo', 'Slabo izražena', 'Low'), o('prilicno', 'Prilično izražena', 'Fairly pronounced'), o('izrazena', 'Izražena', 'Pronounced')]
  }
];

export const ITEM_BY_KEY: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.key, i]));

/** Ponuđeni odgovori stavke za određenu vrstu vina (ili svi, ako vrsta nije poznata). */
export function optionsFor(item: Item, type?: WineType): Option[] {
  if (typeof item.options === 'function') {
    if (type) return item.options(type);
    // bez vrste (tražilica): sve moguće ponude, bez ponavljanja
    const fn = item.options;
    const seen = new Set<string>();
    return (['bijelo', 'rose', 'crno', 'pjenusavo', 'desertno'] as WineType[]).flatMap((t) => fn(t)).filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)));
  }
  return item.options;
}

/**
 * Odgovori koje ova vrsta vina ima u ponudi. Boja, refleksije i slatkoća svakoj su vrsti druge: odgovor koji je ostao
 * od prijašnje vrste ne vidi se, pa se ni ne broji, ne boji vino i ne sprema (opet vrijedi kad se vrsta vrati).
 */
export function answersOf(type: WineType, values: Record<string, string[]>): Record<string, string[]> {
  let out = values;
  for (const item of ITEMS) {
    const v = values[item.key];
    if (typeof item.options !== 'function' || !v || !v.length) continue;
    const ids = item.options(type).map((o) => o.id);
    if (v.some((id) => !ids.includes(id))) out = { ...out, [item.key]: v.filter((id) => ids.includes(id)) };
  }
  return out;
}

/** Arome iz odabranih grupa (bez odabranih grupa – sve); već odabrane arome uvijek ostaju. */
export function aromasForGroups(groups: string[], chosen: string[] = []): Option[] {
  const all = optionsFor(ITEM_BY_KEY.arome);
  const g = groups.filter((x) => !x.startsWith('x:'));
  if (!g.length) return all;
  return all.filter((a) => chosen.includes(a.id) || (a.groups || []).some((x) => g.includes(x)));
}

/** Stavke koje se pokazuju za vrstu vina i razinu. */
export function visibleItems(type: WineType, level: Level, cat?: number): Item[] {
  return ITEMS.filter((i) => i.level <= level && (!i.onlyFor || i.onlyFor.includes(type)) && (cat === undefined || i.cat === cat));
}

export function tr(l: L, lang: Lang): string {
  return l[lang];
}

export function optionLabel(item: Item | undefined, id: string, lang: Lang): string {
  if (!item) return id;
  const hit = optionsFor(item).find((x) => x.id === id);
  return hit ? hit[lang] : id; // vlastiti odgovor korisnika sprema se kao tekst
}
