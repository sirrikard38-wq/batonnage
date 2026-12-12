import type { Lang } from '../data/form';
import { useApp } from '../store';

const S = {
  hr: {
    tabReview: 'Recenzija', tabFind: 'Pronađi', tabSearch: 'Traži', tabCellar: 'Podrum',
    newReview: 'Nova recenzija', chooseWine: 'Odaberi vino koje kušaš ili dodaj novo.', searchWine: 'Naziv, sorta, proizvođač…',
    addWine: '+ Nova recenzija', changeWine: 'Promijeni vino', demo: 'primjer',
    year: 'Berba', alcohol: 'Alkohol', price: 'Cijena', choosePrice: 'odaberi', glass: 'Čaša', chooseGlass: 'odaberi čašu iz koje piješ',
    public: 'Javno', private: 'Privatno', save: 'Spremi', saveReview: 'Spremi recenziju', saveChanges: 'Spremi izmjene', delete: 'Obriši recenziju', confirmDelete: 'Sigurno obrisati? Dodirni ponovno.',
    swipe: 'povuci ← →', filled: '{n} od {m}', required: 'obavezno', oneAnswer: 'jedan odgovor', moreAnswers: 'više odgovora',
    whatIs: 'Što je to?', ownAnswer: '+ Svoje', ownPlaceholder: 'Upiši svoj odgovor', add: 'Dodaj', notes: 'Bilješke', notesPh: 'Dojmovi, prilika, s kim si pio…',
    beginnerEmpty: 'Na razini Početnik ovdje nema stavki. Prebaci na Amater ili Profesionalac.',
    missing: 'Za spremanje nedostaje: {list}', wineType: 'Vrsta vina',
    newWine: 'Novo vino', wineName: 'Naziv vina', producer: 'Proizvođač', sort: 'Sorta', region: 'Podrijetlo', continue: 'Dalje na recenziju', cancel: 'Odustani', back: 'Natrag',
    needField: 'Upiši: {f}',
    findTitle: 'Pronađi vino', findHint: 'Upiši naziv, sortu ili proizvođača i otvori vino.', notFound: 'Nema ga u bazi?', reviews: 'recenzija', reviewsOne: 'recenzija',
    searchTitle: 'Traži vina', templates: 'Predlošci', saveTemplate: '+ Spremi kao predložak', myTemplate: 'Moj predložak {n}',
    searchInfo: 'Vino mora imati sve odabrane kriterije. Unutar jednog kriterija dovoljan je bilo koji odabrani odgovor.',
    mustHave: 'Vino mora imati', anyOf: 'bilo koji', allOf: 'sve odabrane', addCriterion: '+ Dodaj kriterij', closeList: 'Zatvori popis', showMore: 'Prikaži još ({n})', clear: 'Očisti',
    general: 'Opće', results: '{n} vina ima sve odabrano', resultsOne: '1 vino ima sve odabrano', resultsFew: '{n} vina imaju sve odabrano', noResults: 'Nijedno vino nema sve odabrano. Makni neki kriterij ili dodaj odgovor.',
    allVintages: 'Sve berbe', medianPrice: 'medijan cijene', glassShort: 'čaša', filter: 'FILTER', items: 'stavki', fromFilter: 'iz filtera', newReviewOfWine: '+ Nova recenzija ovog vina', yourReviews: 'Tvoje recenzije',
    noData: 'još nema podataka', cellarTitle: 'Moj podrum', cellarEmpty: 'Još nema recenzija. Kreni s prvom na kartici Recenzija.', startReview: 'Nova recenzija',
    settings: 'Postavke', language: 'Jezik', defaultPrivacy: 'Nove recenzije su', resetAll: 'Obriši sve moje podatke', resetConfirm: 'Sigurno? Dodirni ponovno za brisanje.',
    demoNote: 'Vina s oznakom „primjer” i recenzije drugih ljudi izmišljeni su primjeri, da se vidi kako rade medijan i tražilica.',
    saved: 'Recenzija je spremljena.', edit: 'Uredi recenziju', wineNotFound: 'Vino nije pronađeno.',
    typeAll: 'Vrsta vina', priceLabel: 'Cijena', glassLabel: 'Čaša',
    labelPhoto: 'Etiketa', scanLabel: 'Slikaj etiketu', retake: 'Slikaj ponovno', fromGallery: 'Iz galerije', removePhoto: 'Ukloni sliku',
    photoNotSaved: 'Slika je dodana, ali je ovaj preglednik ne može trajno spremiti.', photoFailed: 'Slika se nije mogla učitati. Pokušaj ponovno.', photoPermission: 'Aplikacija nema dopuštenje za kameru.', catalogLoading: 'Učitavam bazu vina…', scanShort: 'Skeniraj', photoArchive: 'Fotografije', galleryShort: 'Iz galerije', catalogError: 'Baza vina se nije mogla učitati (provjeri internet). Svoja vina i dalje možeš dodati.', offCredit: 'Podaci i slike vina: © Open Food Facts contributors (ODbL, slike CC BY-SA).', noReviewsYet: 'Još nema recenzija ovog vina – budi prvi.', photoChecking: 'Provjeravam fotografiju…', labelReading: 'Čitam etiketu…', labelRead: 'S etikete: {v}', photoNoBottle: 'Na slici se ne vidi boca vina. Slikaj butelju tako da se vidi njen oblik ili dio i naziv.', photoNsfw: 'Ova slika nije dopuštena. Dopuštene su samo fotografije butelje vina.', photoDark: 'Slika je pretamna – slikaj butelju na boljem svjetlu.', photoBright: 'Slika je presvijetla – izbjegni bljesak i izravno svjetlo na etiketi.', photoBlurry: 'Slika je mutna – drži mobitel mirno da se vide oblik butelje i naziv.', badWords: 'Tekst sadrži nedopuštene riječi ({w}). Promijeni ga prije spremanja.',
    groupsAll: 'Odaberi grupe aroma iznad da suziš popis.', groupsOn: 'Samo arome iz odabranih grupa.',
    tabScan: 'Skeniraj', scanTitle: 'Skeniraj etiketu', scanHint: 'Slikaj etiketu pa odaberi vino s popisa ili samo upiši naziv i otvori vino.',
    whichWine: 'Koje je ovo vino?', whichWineHint: 'Odaberi ga s popisa ili dodaj novo – slika ide u novu recenziju.', noTemplate: 'Bez predloška', wheelHint: 'Zavrti kotačić pa dodirni vrijednost ili pričekaj 2 s da se sama potvrdi.',
    ownEntry: 'Unesi', ok: 'U redu', badYear: 'Upiši godinu od 1900. do {max}.', badAlcohol: 'Upiši alkohol od 3 do 25 %.', badPrice: 'Upiši cijenu u eurima.',
    savePrompt: 'Kako želiš spremiti ovu recenziju?', privacyHint: 'Javnu recenziju vide i drugi i ulazi u medijan vina. Privatnu vidiš samo ti.', continueReview: 'Nastavi recenziju',
    schoolTitle: 'Škola vina', schoolSub: 'Kako kušati, vidno, mirisno, okusno, zaključno i mane vina – kratko i s primjerima.', schoolTip: 'Savjet', schoolNext: 'Dalje', schoolMore: 'Više u Školi vina →'
  },
  en: {
    tabReview: 'Review', tabFind: 'Find', tabSearch: 'Search', tabCellar: 'Cellar',
    newReview: 'New review', chooseWine: 'Pick the wine you are tasting or add a new one.', searchWine: 'Name, grape, producer…',
    addWine: '+ New review', changeWine: 'Change wine', demo: 'sample',
    year: 'Vintage', alcohol: 'Alcohol', price: 'Price', choosePrice: 'choose', glass: 'Glass', chooseGlass: 'choose the glass you drink from',
    public: 'Public', private: 'Private', save: 'Save', saveReview: 'Save review', saveChanges: 'Save changes', delete: 'Delete review', confirmDelete: 'Delete for sure? Tap again.',
    swipe: 'swipe ← →', filled: '{n} of {m}', required: 'required', oneAnswer: 'one answer', moreAnswers: 'several answers',
    whatIs: 'What is it?', ownAnswer: '+ Own', ownPlaceholder: 'Type your own answer', add: 'Add', notes: 'Notes', notesPh: 'Impressions, occasion, who you drank it with…',
    beginnerEmpty: 'Nothing here at Beginner level. Switch to Enthusiast or Professional.',
    missing: 'To save, add: {list}', wineType: 'Wine type',
    newWine: 'New wine', wineName: 'Wine name', producer: 'Producer', sort: 'Grape', region: 'Origin', continue: 'Continue to review', cancel: 'Cancel', back: 'Back',
    needField: 'Enter: {f}',
    findTitle: 'Find a wine', findHint: 'Type a name, grape or producer and open the wine.', notFound: 'Not in the database?', reviews: 'reviews', reviewsOne: 'review',
    searchTitle: 'Search wines', templates: 'Templates', saveTemplate: '+ Save as template', myTemplate: 'My template {n}',
    searchInfo: 'A wine must match every chosen criterion. Within one criterion, any chosen answer is enough.',
    mustHave: 'Wine must have', anyOf: 'any', allOf: 'all chosen', addCriterion: '+ Add criterion', closeList: 'Close list', showMore: 'Show more ({n})', clear: 'Clear',
    general: 'General', results: '{n} wines match everything', resultsOne: '1 wine matches everything', resultsFew: '{n} wines match everything', noResults: 'No wine matches everything. Remove a criterion or add an answer.',
    allVintages: 'All vintages', medianPrice: 'median price', glassShort: 'glass', filter: 'FILTER', items: 'items', fromFilter: 'from filter', newReviewOfWine: '+ New review of this wine', yourReviews: 'Your reviews',
    noData: 'no data yet', cellarTitle: 'My cellar', cellarEmpty: 'No reviews yet. Start your first one on the Review tab.', startReview: 'New review',
    settings: 'Settings', language: 'Language', defaultPrivacy: 'New reviews are', resetAll: 'Delete all my data', resetConfirm: 'Sure? Tap again to delete.',
    demoNote: 'Wines marked “sample” and other people’s reviews are made-up examples so you can see how the median and search work.',
    saved: 'Review saved.', edit: 'Edit review', wineNotFound: 'Wine not found.',
    typeAll: 'Wine type', priceLabel: 'Price', glassLabel: 'Glass',
    labelPhoto: 'Label', scanLabel: 'Photograph the label', retake: 'Retake', fromGallery: 'From gallery', removePhoto: 'Remove photo',
    photoNotSaved: 'The photo was added, but this browser cannot store it permanently.', photoFailed: 'The photo could not be loaded. Please try again.', photoPermission: 'The app has no camera permission.', catalogLoading: 'Loading the wine database…', scanShort: 'Scan', photoArchive: 'Photos', galleryShort: 'From gallery', catalogError: 'The wine database could not be loaded (check your connection). You can still add your own wines.', offCredit: 'Wine data and photos: © Open Food Facts contributors (ODbL, photos CC BY-SA).', noReviewsYet: 'No reviews of this wine yet – be the first.', photoChecking: 'Checking the photo…', labelReading: 'Reading the label…', labelRead: 'From the label: {v}', photoNoBottle: 'No wine bottle is visible. Photograph the bottle so its shape (or part of it) and the name are visible.', photoNsfw: 'This image is not allowed. Only photos of wine bottles are accepted.', photoDark: 'The photo is too dark – take it in better light.', photoBright: 'The photo is too bright – avoid flash and direct light on the label.', photoBlurry: 'The photo is blurry – hold the phone still so the bottle shape and name are visible.', badWords: 'The text contains words that are not allowed ({w}). Please change it before saving.',
    groupsAll: 'Pick aroma groups above to narrow the list.', groupsOn: 'Only aromas from the selected groups.',
    tabScan: 'Scan', scanTitle: 'Scan a label', scanHint: 'Photograph the label, then pick the wine from the list – or just type a name and open the wine.',
    whichWine: 'Which wine is this?', whichWineHint: 'Pick it from the list or add a new one – the photo goes into a new review.', noTemplate: 'No template', wheelHint: 'Spin the wheel, then tap the value or wait 2 s for it to confirm.',
    ownEntry: 'Enter', ok: 'OK', badYear: 'Enter a year from 1900 to {max}.', badAlcohol: 'Enter alcohol from 3 to 25 %.', badPrice: 'Enter the price in euros.',
    savePrompt: 'How do you want to save this review?', privacyHint: 'A public review is visible to others and counts towards the wine median. A private one is only for you.', continueReview: 'Continue review',
    schoolTitle: 'Wine school', schoolSub: 'How to taste, sight, nose, palate, conclusion and faults – short, with examples.', schoolTip: 'Tip', schoolNext: 'Next', schoolMore: 'More in Wine school →'
  }
};

export type Key = keyof typeof S.hr;

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s: string = S[lang][key] ?? S.hr[key];
  if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}

export function useT() {
  const lang = useApp((s) => s.lang);
  return { lang, t: (key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars) };
}

/** Hrvatski oblik: 1 vino, 2–4 vina, 5+ vina. */
export function resultsLabel(lang: Lang, n: number): string {
  if (n === 1) return translate(lang, 'resultsOne');
  if (lang === 'hr' && n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return translate(lang, 'resultsFew', { n });
  return translate(lang, 'results', { n });
}
