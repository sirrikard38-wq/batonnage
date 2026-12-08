// Definicija obrasca za opisno ocjenjivanje vina.
// Svaka stavka i svaki ponuđeni odgovor imaju stalni ID (sprema se u bazu)
// te prijevod na hrvatski i engleski.

export type Lang = 'hr' | 'en';
export type L = { hr: string; en: string };
export type WineType = 'bijelo' | 'rose' | 'crno' | 'pjenusavo' | 'desertno';
export type Level = 1 | 2 | 3;

export type Option = { id: string } & L;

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

const o = (id: string, hr: string, en: string): Option => ({ id, hr, en });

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

export const PRICES: Option[] = [
  o('p0', 'do 10 €', 'under €10'),
  o('p1', '10–20 €', '€10–20'),
  o('p2', '20–35 €', '€20–35'),
  o('p3', '35–60 €', '€35–60'),
  o('p4', '60–100 €', '€60–100'),
  o('p5', '100 € +', '€100+')
];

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

const REFLEX: Record<'white' | 'rose' | 'red', Option[]> = {
  white: [
    o('zelenkaste', 'Zelenkaste', 'Greenish'),
    o('sivozelene', 'Sivozelene', 'Grey-green'),
    o('slamnate', 'Slamnate', 'Straw'),
    o('zlatne', 'Zlatne', 'Golden'),
    o('zelenozlatne', 'Zelenozlatne', 'Green-gold')
  ],
  rose: [
    o('bakrene', 'Bakrene', 'Copper'),
    o('blago_ruzicaste', 'Blago ružičaste', 'Soft pink'),
    o('zivahno_ruzicaste', 'Živahno ružičaste', 'Vivid pink')
  ],
  red: [
    o('ljubicaste', 'Ljubičaste', 'Purple'),
    o('plavoljubicaste', 'Plavoljubičaste', 'Blue-purple'),
    o('granatne', 'Granatne', 'Garnet'),
    o('ciglaste', 'Ciglaste', 'Brick')
  ]
};

const family = (t: WineType): 'white' | 'rose' | 'red' => (t === 'rose' ? 'rose' : t === 'crno' ? 'red' : 'white');

/** Sve boje (za tražilicu, koja ne zna vrstu vina unaprijed). */
export const ALL_COLOURS: Option[] = [...COLOURS.white, ...COLOURS.rose, ...COLOURS.red];
export const ALL_REFLEX: Option[] = [...REFLEX.white, ...REFLEX.rose, ...REFLEX.red];

const ALCOHOL_LEVEL: Option[] = [
  o('slabo', 'Slabo izražen', 'Low'),
  o('umjereno', 'Umjereno izražen', 'Moderate'),
  o('izrazen', 'Izražen', 'Pronounced'),
  o('previse', 'Previše izražen', 'Excessive')
];

export const ITEMS: Item[] = [
  // ---------- VIDNO ----------
  {
    key: 'boja', cat: 0, level: 1, ordinal: false,
    label: { hr: 'Boja', en: 'Colour' },
    def: { hr: 'Osnovna nijansa vina promatrana na bijeloj podlozi. Može upućivati na sortu, starost i razvoj vina.', en: 'The main hue of the wine against a white background. It can hint at the grape, age and development.' },
    options: (t) => COLOURS[family(t)]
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
    options: (t) => REFLEX[family(t)]
  },
  {
    key: 'fluidnost', cat: 0, level: 3, ordinal: true,
    label: { hr: 'Fluidnost / gustoća', en: 'Viscosity' },
    def: { hr: 'Kako vino teče niz stijenke čaše nakon vrtnje. Utječu alkohol, šećeri i ekstrakt.', en: 'How the wine flows down the glass after swirling – shaped by alcohol, sugar and extract.' },
    options: [o('tanko', 'Tanko', 'Thin'), o('slabe_gustoce', 'Slabe gustoće', 'Light'), o('prilicno_gusto', 'Prilično gusto', 'Fairly dense'), o('gusto', 'Gusto', 'Dense'), o('rastezljivo', 'Rastezljivo', 'Viscous')]
  },
  {
    key: 'suze', cat: 0, level: 3, multi: true,
    label: { hr: 'Vinske suze', en: 'Tears (legs)' },
    def: { hr: 'Kapljice koje se nakon vrtnje spuštaju niz stijenke čaše. Nisu samostalan pokazatelj kvalitete.', en: 'Droplets running down the glass after swirling. Not a sign of quality on their own.' },
    options: [o('brze_tanke', 'Brze i tanke', 'Fast and thin'), o('spore_guste', 'Spore i guste', 'Slow and thick'), o('brojne', 'Brojne', 'Many'), o('rijetke', 'Rijetke', 'Few'), o('izrazene', 'Izražene i dugotrajne', 'Pronounced and lasting')]
  },
  {
    key: 'pjena', cat: 0, level: 3, onlyFor: ['pjenusavo'], ordinal: true,
    label: { hr: 'Pjenušavost', en: 'Mousse' },
    def: { hr: 'Stvaranje pjene te broj, veličina i trajnost mjehurića.', en: 'How the foam forms and how many, how fine and how lasting the bubbles are.' },
    options: [o('nema', 'Nije prisutna', 'None'), o('kratkotrajna', 'Kratkotrajna', 'Short-lived'), o('ovratnik', 'U obliku ovratnika', 'Forms a collar'), o('obilna', 'Obilna', 'Abundant')]
  },
  // ---------- MIRISNO ----------
  {
    key: 'jakostM', cat: 1, level: 1, ordinal: true,
    label: { hr: 'Jakost mirisa', en: 'Aroma intensity' },
    def: { hr: 'Snaga mirisa koju osjetiš kad približiš nos čaši.', en: 'How strong the aroma is when you bring your nose to the glass.' },
    options: [o('neizrazen', 'Neizražen', 'Faint'), o('slabo', 'Slabo izražen', 'Light'), o('prilicno', 'Prilično izražen', 'Moderate'), o('izrazen', 'Izražen', 'Pronounced'), o('vrlo', 'Vrlo izražen', 'Very pronounced')]
  },
  {
    key: 'arome', cat: 1, level: 1, multi: true, custom: true,
    label: { hr: 'Prepoznavanje aroma', en: 'Aromas' },
    def: { hr: 'Konkretni mirisi koje prepoznaješ u vinu.', en: 'The specific aromas you recognise in the wine.' },
    options: [
      o('limun', 'Limun', 'Lemon'), o('zelena_jabuka', 'Zelena jabuka', 'Green apple'), o('kruska', 'Kruška', 'Pear'), o('breskva', 'Breskva', 'Peach'),
      o('marelica', 'Marelica', 'Apricot'), o('ananas', 'Ananas', 'Pineapple'), o('jagoda', 'Jagoda', 'Strawberry'), o('tresnja', 'Trešnja', 'Cherry'),
      o('kupina', 'Kupina', 'Blackberry'), o('bagrem', 'Bagrem', 'Acacia'), o('ruza', 'Ruža', 'Rose'), o('ljubicica', 'Ljubičica', 'Violet'),
      o('kopriva', 'Kopriva', 'Nettle'), o('papar', 'Papar', 'Pepper'), o('cimet', 'Cimet', 'Cinnamon'), o('vanilija', 'Vanilija', 'Vanilla'),
      o('tost', 'Tost', 'Toast'), o('duhan', 'Duhan', 'Tobacco'), o('koza', 'Koža', 'Leather'), o('gljive', 'Gljive', 'Mushroom'), o('med', 'Med', 'Honey')
    ]
  },
  {
    key: 'kakvocaM', cat: 1, level: 2, ordinal: true,
    label: { hr: 'Kakvoća mirisa', en: 'Aroma quality' },
    def: { hr: 'Čistoća, ugodnost, profinjenost i tipičnost mirisa, bez nepoželjnih nota.', en: 'How clean, pleasant, refined and typical the aroma is, with no faults.' },
    options: [o('osrednja', 'Osrednja', 'Average'), o('prilicno_fina', 'Prilično fina', 'Fairly fine'), o('fina', 'Fina', 'Fine'), o('izvrsna', 'Izvrsna', 'Excellent')]
  },
  {
    key: 'kompleksnost', cat: 1, level: 2, ordinal: true,
    label: { hr: 'Kompleksnost', en: 'Complexity' },
    def: { hr: 'Širina i raznolikost aromatskog profila i njegov razvoj u čaši.', en: 'How broad and varied the aromas are and how they develop in the glass.' },
    options: [o('jednostavno', 'Jednostavno', 'Simple'), o('kompleksno', 'Kompleksno', 'Complex'), o('vrlo_kompleksno', 'Vrlo kompleksno', 'Very complex')]
  },
  {
    key: 'grupe', cat: 1, level: 3, multi: true, custom: true,
    label: { hr: 'Grupe aroma', en: 'Aroma groups' },
    def: { hr: 'Arome grupirane prema podrijetlu (primarne, sekundarne, tercijarne) i karakteru.', en: 'Aromas grouped by origin (primary, secondary, tertiary) and character.' },
    options: [
      o('primarne', 'Primarne', 'Primary'), o('sekundarne', 'Sekundarne', 'Secondary'), o('tercijarne', 'Tercijarne', 'Tertiary'), o('vocne', 'Voćne', 'Fruity'),
      o('cvjetne', 'Cvjetne', 'Floral'), o('biljne', 'Biljne', 'Herbal'), o('zacinske', 'Začinske', 'Spicy'), o('drvenaste', 'Drvenaste', 'Woody'),
      o('zivotinjske', 'Životinjske', 'Animal'), o('przene', 'Pržene', 'Roasted')
    ]
  },
  // ---------- OKUSNO ----------
  {
    key: 'seceri', cat: 2, level: 1, ordinal: true,
    label: { hr: 'Šećeri', en: 'Sweetness' },
    def: { hr: 'Količina preostalog šećera i osjećaj slatkoće na nepcu.', en: 'Residual sugar and how sweet the wine feels.' },
    options: [o('suho', 'Suho', 'Dry'), o('polusuho', 'Polusuho', 'Off-dry'), o('poluslatko', 'Poluslatko', 'Medium sweet'), o('slatko', 'Slatko', 'Sweet')]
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
    options: [o('jednostavna', 'Jednostavna', 'Simple'), o('osrednja', 'Osrednja', 'Average'), o('prilicno_fina', 'Prilično fina', 'Fairly fine'), o('fina', 'Fina', 'Fine'), o('izvrsna', 'Izvrsna', 'Excellent')]
  },
  // ---------- ZAKLJUČNO ----------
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
  }
];

export const ITEM_BY_KEY: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.key, i]));

/** Ponuđeni odgovori stavke za određenu vrstu vina (ili svi, ako vrsta nije poznata). */
export function optionsFor(item: Item, type?: WineType): Option[] {
  if (typeof item.options === 'function') {
    if (!type) return item.key === 'boja' ? ALL_COLOURS : ALL_REFLEX;
    return item.options(type);
  }
  return item.options;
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
  const all = typeof item.options === 'function' ? [...ALL_COLOURS, ...ALL_REFLEX] : item.options;
  const hit = all.find((x) => x.id === id);
  return hit ? hit[lang] : id; // vlastiti odgovor korisnika sprema se kao tekst
}
