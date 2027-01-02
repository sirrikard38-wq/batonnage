import type { Lang } from '../data/form';
import { useApp } from '../store';
import { useStanje } from '../primjer/stanje';
import { ZNAK } from '../primjer/znakovi';

const S = {
  hr: {
    tabReview: 'Analiza', tabFind: 'Pronađi', tabSearch: 'Traži', tabCellar: 'Podrum',
    newReview: 'Nova analiza', chooseWine: 'Odaberi ili dodaj novo\u00A0vino.', searchWine: 'Naziv, sorta, vinarija…', searchBy: 'Traži vino', searchReset: 'Poništi tražilicu', fName: 'Naziv', fSort: 'Sorta', fType: 'Vrsta', fProducer: 'Vinarija', fYear: 'Berba', fAlc: 'Alkohol', fRating: 'Ocjena', fPrice: 'Cijena', fRatingFrom: 'Ocjena od', fPriceTo: 'Cijena do', didYouMean: 'Jesi li mislio:', andUp: 'i više', orLess: 'i manje',
    addWine: '+ Nova analiza', changeWine: 'Promijeni vino', demo: 'primjer',
    year: 'Berba', alcohol: 'Alkohol', price: 'Cijena', choosePrice: 'odaberi', glass: 'Čaša', chooseGlass: 'odaberi čašu iz koje piješ',
    public: 'Javno', private: 'Privatno', save: 'Spremi', saveReview: 'Spremi analizu', saveChanges: 'Spremi izmjene', delete: 'Obriši analizu', confirmDelete: 'Sigurno obrisati? Dodirni ponovno.',
    swipe: 'povuci ← →', filled: '{n} od {m}', required: 'obavezno', oneAnswer: 'jedan odgovor', moreAnswers: 'više odgovora',
    whatIs: 'Što je to?', ownAnswer: '+ Svoje', ownPlaceholder: 'Upiši svoj odgovor', add: 'Dodaj', notes: 'Bilješke', notesPh: 'Dojmovi, prilika, s kim si pio…',
    beginnerEmpty: 'Na razini Početnik ovdje nema stavki. Prebaci na Amater ili Profesionalac.',
    missing: 'Za spremanje nedostaje: {list}', wineType: 'Vrsta vina',
    ratePrompt: 'Kako bi ocijenio ovo vino?', rateKrilati: 'Spusti krilo: čep se diže.', rateKonobarski: 'Podigni dršku u luku.', rateDugi: 'Izvuci čep: na rubu grlića piše ocjena.', ratePet: 'Izvlači čepove jedan po jedan ili dodirni bocu.', ratePjenusac: 'Povuci čep uvis.', ratePera: 'Njiši lijevo-desno da čep izađe. Povuci dolje da se vrati.', rateSpirala: 'Provrti čep po spirali lijevo-desno.', ratingAvg: 'ocjena', 
    scanNotFound: 'Vino nije prepoznato u bazi – tražim „{v}”.', scanNothing: 'S etikete se nije moglo pročitati ime vina – upiši ga u tražilicu.', scanPending: 'Skenirana etiketa ide u novu analizu vina koje odabereš.', scanForWine: 'Skenirana etiketa ide u novu analizu ovog vina.',
    myAnalyses: 'Moje analize', sortBy: 'Sortiraj', filters: 'Filteri', clearFilters: 'Očisti filtere', noMatch: 'Nema analiza za odabrane filtere.', sDate: 'Datum', sRating: 'Ocjena', sName: 'Naziv', sVintage: 'Berba', sPrice: 'Cijena', sCountry: 'Država', sGrape: 'Sorta', sWinery: 'Vinarija', sType: 'Vrsta', r4: '4 i više', r3: '3 – 4', r0: 'ispod 3', rNone: 'bez ocjene', togglePublicHint: 'Dodirni za promjenu: javno ↔ privatno',
    sortAsc: 'uzlazno', sortDesc: 'silazno', sortNth: '{n}. po redu',
    cantOn: '„{v}” se ne može uključiti', whyNone: 'Nijedna tvoja analiza {a} nije {b}.', whyAll: 'Nijedna tvoja analiza ne zadovoljava sve ovo zajedno: {list}.',
    qt: '„{v}”', or: 'ili', nor: 'ni', and: 'i', pType: '{v} vina', pRated: 's ocjenom {v}', pUnratedA: 'bez ocjene', pUnratedB: 'neocijenjena', pPrice: 'u rasponu cijene {v}', yearFmt: '{v}.', pVintage: 'iz berbe {v}', pGrape: 'sorte {v}', pWinery: 'iz vinarije {v}', pFrom: 'iz {v}', pOrigin: 's podrijetlom {v}', pPublic: 'javna', pPrivate: 'privatna',
    appIconTitle: 'Ikona aplikacije', appIconInApp: 'u aplikaciji', appIconHome: 'na početnom zaslonu', appIconNote: 'Ikona u kartici preglednika mijenja se odmah. Ako je aplikacija već na početnom zaslonu mobitela, ukloni je i ponovno dodaj (Safari: Podijeli → Dodaj na početni zaslon) da se pojavi nova ikona.',
    tiltDenied: 'iPhone je ovoj aplikaciji zabranio nagib, pa se pozadine ne pomiču. Da te ponovno pita: ukloni ikonu Bâtonnage s početnog zaslona, dodaj je ponovno iz preglednika, otvori je, dodirni ekran i odaberi „Dopusti”.', tiltSilent: 'Nagib je dopušten, ali iPhone ne šalje podatke. Zatvori aplikaciju (povuci je gore iz popisa otvorenih) i otvori je ponovno.', tiltOk: 'U redu',
    traziBoxes: 'Tema: prozirna ili puna', theme: 'Tema', themeClear: 'Prozirna', themeFull: 'Puna', accent: 'Boja teme', outline: 'Obrub', outlineWhite: 'Bijeli', outlineBlack: 'Crni', motion: 'Pristup pokretu', yes: 'Da', no: 'Ne', motionOffTitle: 'Pozadine ne prate mobitel', motionOffText: 'Pristup pokretu služi samo tome da se pozadine pomiču kad nagneš mobitel: vino se u čaši preljeva, a podrum klizi. Aplikacija ga ne koristi ni za što drugo. Dok je isključen, vino se u čaši povremeno zavrti samo.', motionTurnOn: 'Ipak uključi', motionKeepOff: 'Ostavi isključeno',
    weekPoints: 'Tvoji trenutno skupljeni bodovi ovaj tjedan', weekPointsHint: 'Bod za svaki točan odgovor u dnevnom kvizu. Novi tjedan kreće od ponedjeljka.',
   
    quizTitle: 'Dnevni kviz', quizOpen: '5 pitanja', quizDoneShort: '{n}/5 · niz {s} d.', quizDoneToday: 'Današnji kviz riješen: {n}/5 · niz {s} d.', countriesTab: 'Države', grapesTab: 'Sorte', map: 'Karta', quizFinish: 'Gotovo', quizResult: 'Danas: {n} od {m} točno', quizStreak: 'Niz: {s} dana zaredom (najbolji {b})', quizComeBack: 'Nova pitanja stižu svaki dan u podne.', quizOf: 'Pitanje {i} od {m}',
    currency: 'Valuta',
    nameShort: 'Naziv', typeShort: 'Vrsta', labelMatched: 'Prepoznato iz baze: {v}', notThisWine: 'Nije to vino?', noneOfThese: 'Nijedno od ovih',
    newWine: 'Novo vino', wineName: 'Naziv vina', producer: 'Vinarija', sort: 'Sorta', region: 'Podrijetlo', continue: 'Dalje na analizu', cancel: 'Odustani', back: 'Natrag',
    needField: 'Upiši: {f}',
    findTitle: 'Pronađi vino', findHint: 'Upiši naziv, sortu ili vinariju i otvori vino.', notFound: 'Nema ga u bazi?', reviews: 'analiza', reviewsOne: 'analiza',
    searchTitle: 'Traži vina', templates: 'Predlošci', saveTemplate: '+ Spremi kao predložak', myTemplate: 'Moj predložak {n}',
    mustHave: 'Vino mora imati', anyOf: 'bilo koji', allOf: 'sve odabrane', addCriterion: '+ Dodaj kriterij', closeList: 'Zatvori popis', showMore: 'Prikaži još ({n})', clear: 'Očisti',
    general: 'Opće', results: '{n} vina ima sve odabrano', resultsOne: '1 vino ima sve odabrano', resultsFew: '{n} vina imaju sve odabrano', noResults: 'Nijedno vino nema sve odabrano. Makni neki kriterij ili dodaj odgovor.',
    allVintages: 'Sve berbe', medianPrice: 'medijan cijene', glassShort: 'čaša', filter: 'FILTER', items: 'stavki', fromFilter: 'iz filtera', newReviewOfWine: '+ Nova analiza ovog vina', yourReviews: 'Tvoje analize',
    noData: 'još nema podataka', cellarTitle: 'Moj podrum', cellarEmpty: 'Još nema analiza. Kreni s prvom na kartici Analiza.', startReview: 'Nova analiza',
    settings: 'Postavke', language: 'Jezik', defaultPrivacy: 'Nove analize su', resetAll: 'Obriši sve moje podatke', resetConfirm: 'Sigurno? Dodirni ponovno za brisanje.',
    saved: 'Analiza je spremljena.', edit: 'Uredi analizu', wineNotFound: 'Vino nije pronađeno.',
    typeAll: 'Vrsta vina', priceLabel: 'Cijena', glassLabel: 'Čaša',
    labelPhoto: 'Etiketa', scan: 'Skeniraj', scanLabel: 'Slikaj etiketu', retake: 'Slikaj ponovno', fromGallery: 'Iz galerije', removePhoto: 'Ukloni sliku',
    photoNotSaved: 'Slika je dodana, ali je ovaj preglednik ne može trajno spremiti.', photoFailed: 'Slika se nije mogla učitati. Pokušaj ponovno.', photoPermission: 'Aplikacija nema dopuštenje za kameru.', catalogLoading: 'Učitavam bazu vina…', scanShort: 'Skeniraj', photoArchive: 'Fotografije', galleryShort: 'Iz galerije', catalogError: 'Baza vina se nije mogla učitati (provjeri internet). Svoja vina i dalje možeš dodati.', offCredit: 'Podaci i slike vina: © Open Food Facts contributors (ODbL, slike CC BY-SA).', wineSource: 'Izvor: {list}', noReviewsYet: 'Još nema analiza ovog vina – budi prvi.', photoChecking: 'Provjeravam fotografiju…', labelReading: 'Čitam etiketu…', labelRead: 'S etikete: {v}', photoNoBottle: 'Na slici se ne vidi boca vina. Slikaj butelju tako da se vidi njen oblik ili dio i naziv.', photoNsfw: 'Ova slika nije dopuštena. Dopuštene su samo fotografije butelje vina.', photoDark: 'Slika je pretamna – slikaj butelju na boljem svjetlu.', photoBright: 'Slika je presvijetla – izbjegni bljesak i izravno svjetlo na etiketi.', photoBlurry: 'Slika je mutna – drži mobitel mirno da se vide oblik butelje i naziv.', badWords: 'Tekst sadrži nedopuštene riječi ({w}). Promijeni ga prije spremanja.',
    groupsAll: 'Odaberi grupe aroma iznad da suziš popis.', groupsOn: 'Samo arome iz odabranih grupa.',
    tabScan: 'Skeniraj', scanTitle: 'Skeniraj etiketu', scanHint: 'Slikaj etiketu pa odaberi vino s popisa ili samo upiši naziv i otvori vino.',
    whichWine: 'Koje je ovo vino?', whichWineHint: 'Odaberi ga s popisa ili dodaj novo – slika ide u novu analizu.', noTemplate: 'Bez predloška', wheelHint: 'Zavrti kotačić pa dodirni vrijednost ili pričekaj 2\u00A0s da se sama potvrdi.',
    ownEntry: 'Unesi', ok: 'U redu', badYear: 'Upiši godinu od 1900. do {max}.', badAlcohol: 'Upiši alkohol od 3 do 25 %.', badPrice: 'Upiši cijenu (broj).',
    savePrompt: 'Kako želiš spremiti ovu analizu?', privacyHint: 'Javnu analizu vide i drugi i ulazi u medijan vina. Privatnu vidiš samo ti.', continueReview: 'Nastavi analizu', continueDraft: 'Nastavi analizu: {name}', deleteDraft: 'Obriši započetu analizu: {name}', draftDeleted: 'Obrisano', undoDraft: 'Vrati analizu: {name}', undo: 'Vrati',
    planned: 'Planirano analizirati', plannedEmpty: 'Dodirni vino u Traži i dodaj ga ovamo.', allPlanned: 'Sve', newGroup: 'Nova potkategorija', editGroup: 'Potkategorija', openGroup: 'Uredi potkategoriju: {name}', groupName: 'Naziv', groupTaken: 'Takva potkategorija već postoji.', groupEmpty: 'Još nema vina.', deleteGroup: 'Obriši potkategoriju', groupWinesStay: 'Vina ostaju spremljena.', planRemove: 'Makni', planRemoveWine: 'Makni: {name}',
    backup: 'Sigurnosna kopija', restore: 'Vrati', backupWines: 'vina', backupReviews: 'analize', backupDrafts: 'započete', backupPlanned: 'planirana vina', backupPhotos: 'fotografije', backupTemplates: 'predlošci', backupWait: 'Samo trenutak…', backupReady: 'Kopija je spremna. Dodirni Spremi još jednom.', backupSaved: 'U kopiji: {v}.', backupOnly: 'U kopiji su samo postavke.', backupBack: 'Vraćeno: {v}.', backupBackOnly: 'Vraćene su postavke.', backupSame: 'Sve iz kopije već je ovdje.', backupBad: 'Ovo nije kopija iz Bâtonnagea.', backupMissing: 'Fotografije koje se nisu dale pročitati: {n}.', backupLost: 'Fotografije koje nisu stale na mobitel: {n}.', backupFailed: 'Nije uspjelo. Pokušaj ponovno.',
    schoolTitle: 'Vinska akademija', studyTime: 'Vrijeme učenja: {v}', settingsClose: 'Zatvori', studyShape: 'Akademija i kviz', textSize: 'Veličina slova', blindTasting: 'Nasumično', shape_label: 'Etiketa i ogrlica', shape_oak: 'Klada i hrastov list', shape_scroll: 'Svitak i vrpca', shape_wax: 'Vosak i boca', shape_tablet: 'Ploča i medalja', schoolTip: 'Savjet', hints: 'Savjeti', guide: 'Vodič', guideIntro: 'Korak po korak kroz aplikaciju: dodirni ono što zasvijetli.', guideAll: 'Prođi cijelu aplikaciju', guideShow: 'Pokaži mi', guideEnd: 'Završi', guideFrom: 'Vodič pokreni iz Podruma.', schoolNext: 'Dalje', schoolMore: 'Više →'
  },
  en: {
    tabReview: 'Analysis', tabFind: 'Find', tabSearch: 'Search', tabCellar: 'Cellar',
    newReview: 'New analysis', chooseWine: 'Pick a wine or add a new\u00A0one.', searchWine: 'Name, grape, winery…', searchBy: 'Find a wine', searchReset: 'Reset search', fName: 'Name', fSort: 'Grape', fType: 'Type', fProducer: 'Winery', fYear: 'Vintage', fAlc: 'Alcohol', fRating: 'Rating', fPrice: 'Price', fRatingFrom: 'Rating from', fPriceTo: 'Price up to', didYouMean: 'Did you mean:', andUp: 'and up', orLess: 'or less',
    addWine: '+ New analysis', changeWine: 'Change wine', demo: 'sample',
    year: 'Vintage', alcohol: 'Alcohol', price: 'Price', choosePrice: 'choose', glass: 'Glass', chooseGlass: 'choose the glass you drink from',
    public: 'Public', private: 'Private', save: 'Save', saveReview: 'Save analysis', saveChanges: 'Save changes', delete: 'Delete analysis', confirmDelete: 'Delete for sure? Tap again.',
    swipe: 'swipe ← →', filled: '{n} of {m}', required: 'required', oneAnswer: 'one answer', moreAnswers: 'several answers',
    whatIs: 'What is it?', ownAnswer: '+ Own', ownPlaceholder: 'Type your own answer', add: 'Add', notes: 'Notes', notesPh: 'Impressions, occasion, who you drank it with…',
    beginnerEmpty: 'Nothing here at Beginner level. Switch to Enthusiast or Professional.',
    missing: 'To save, add: {list}', wineType: 'Wine type',
    ratePrompt: 'How would you rate this wine?', rateKrilati: 'Lower a wing: the cork rises.', rateKonobarski: 'Lift the handle in an arc.', rateDugi: 'Pull the cork out: the rating is at the rim of the neck.', ratePet: 'Pull the corks out one by one, or tap a bottle.', ratePjenusac: 'Pull the cork up.', ratePera: 'Rock left and right to ease the cork out. Pull down to put it back.', rateSpirala: 'Twist the cork along the spiral, left or right.', ratingAvg: 'rating', 
    scanNotFound: 'Wine not recognised in the database – searching for “{v}”.', scanNothing: 'No wine name could be read from the label – type it into the search.', scanPending: 'The scanned label goes into the new analysis of the wine you pick.', scanForWine: 'The scanned label goes into the new analysis of this wine.',
    myAnalyses: 'My analyses', sortBy: 'Sort', filters: 'Filters', clearFilters: 'Clear filters', noMatch: 'No analyses match these filters.', sDate: 'Date', sRating: 'Rating', sName: 'Name', sVintage: 'Vintage', sPrice: 'Price', sCountry: 'Country', sGrape: 'Grape', sWinery: 'Winery', sType: 'Type', r4: '4 and above', r3: '3 – 4', r0: 'below 3', rNone: 'not rated', togglePublicHint: 'Tap to switch: public ↔ private',
    sortAsc: 'ascending', sortDesc: 'descending', sortNth: 'priority {n}',
    cantOn: '“{v}” can’t be turned on', whyNone: 'None of your analyses {a} is {b}.', whyAll: 'None of your analyses matches all of these together: {list}.',
    qt: '“{v}”', or: 'or', nor: 'or', and: 'and', pType: 'of {v} wine', pRated: 'rated {v}', pUnratedA: 'without a rating', pUnratedB: 'unrated', pPrice: 'in the price range {v}', yearFmt: '{v}', pVintage: 'from the {v} vintage', pGrape: 'of the grape {v}', pWinery: 'from the winery {v}', pFrom: 'from {v}', pOrigin: 'from {v}', pPublic: 'public', pPrivate: 'private',
    appIconTitle: 'App icon', appIconInApp: 'in the app', appIconHome: 'on the home screen', appIconNote: 'The browser tab icon changes right away. If the app is already on your home screen, remove it and add it again (Safari: Share → Add to Home Screen) to get the new icon.',
    tiltDenied: 'The iPhone blocked tilt for this app, so the backgrounds stay still. To be asked again: remove the Bâtonnage icon from the Home Screen, add it again from the browser, open it, tap the screen and choose “Allow”.', tiltSilent: 'Tilt is allowed but the iPhone sends no data. Close the app (swipe it up from the app switcher) and open it again.', tiltOk: 'OK',
    traziBoxes: 'Theme: clear or filled', theme: 'Theme', themeClear: 'Clear', themeFull: 'Filled', accent: 'Theme colour', outline: 'Outline', outlineWhite: 'White', outlineBlack: 'Black', motion: 'Motion access', yes: 'Yes', no: 'No', motionOffTitle: 'Backgrounds won’t tilt', motionOffText: 'Motion access is used only to move the backgrounds when you tilt the phone: the wine shifts in the glass and the cellar slides. The app uses it for nothing else. While it is off, the wine swirls on its own now and then.', motionTurnOn: 'Turn it back on', motionKeepOff: 'Keep it off',
    weekPoints: 'Your points collected so far this week', weekPointsHint: 'One point for every correct answer in the daily quiz. A new week starts on Monday.',
   
    quizTitle: 'Daily quiz', quizOpen: '5 questions', quizDoneShort: '{n}/5 · {s}-day streak', quizDoneToday: 'Today’s quiz done: {n}/5 · streak {s} d.', countriesTab: 'Countries', grapesTab: 'Grapes', map: 'Map', quizFinish: 'Done', quizResult: 'Today: {n} of {m} correct', quizStreak: 'Streak: {s} days in a row (best {b})', quizComeBack: 'New questions arrive every day at noon.', quizOf: 'Question {i} of {m}',
    currency: 'Currency',
    nameShort: 'Name', typeShort: 'Type', labelMatched: 'Recognised from the database: {v}', notThisWine: 'Not this wine?', noneOfThese: 'None of these',
    newWine: 'New wine', wineName: 'Wine name', producer: 'Winery', sort: 'Grape', region: 'Origin', continue: 'Continue to analysis', cancel: 'Cancel', back: 'Back',
    needField: 'Enter: {f}',
    findTitle: 'Find a wine', findHint: 'Type a name, grape or winery and open the wine.', notFound: 'Not in the database?', reviews: 'analyses', reviewsOne: 'analysis',
    searchTitle: 'Search wines', templates: 'Templates', saveTemplate: '+ Save as template', myTemplate: 'My template {n}',
    mustHave: 'Wine must have', anyOf: 'any', allOf: 'all chosen', addCriterion: '+ Add criterion', closeList: 'Close list', showMore: 'Show more ({n})', clear: 'Clear',
    general: 'General', results: '{n} wines match everything', resultsOne: '1 wine matches everything', resultsFew: '{n} wines match everything', noResults: 'No wine matches everything. Remove a criterion or add an answer.',
    allVintages: 'All vintages', medianPrice: 'median price', glassShort: 'glass', filter: 'FILTER', items: 'items', fromFilter: 'from filter', newReviewOfWine: '+ New analysis of this wine', yourReviews: 'Your analyses',
    noData: 'no data yet', cellarTitle: 'My cellar', cellarEmpty: 'No analyses yet. Start your first one on the Analysis tab.', startReview: 'New analysis',
    settings: 'Settings', language: 'Language', defaultPrivacy: 'New analyses are', resetAll: 'Delete all my data', resetConfirm: 'Sure? Tap again to delete.',
    saved: 'Analysis saved.', edit: 'Edit analysis', wineNotFound: 'Wine not found.',
    typeAll: 'Wine type', priceLabel: 'Price', glassLabel: 'Glass',
    labelPhoto: 'Label', scan: 'Scan', scanLabel: 'Photograph the label', retake: 'Retake', fromGallery: 'From gallery', removePhoto: 'Remove photo',
    photoNotSaved: 'The photo was added, but this browser cannot store it permanently.', photoFailed: 'The photo could not be loaded. Please try again.', photoPermission: 'The app has no camera permission.', catalogLoading: 'Loading the wine database…', scanShort: 'Scan', photoArchive: 'Photos', galleryShort: 'From gallery', catalogError: 'The wine database could not be loaded (check your connection). You can still add your own wines.', offCredit: 'Wine data and photos: © Open Food Facts contributors (ODbL, photos CC BY-SA).', wineSource: 'Source: {list}', noReviewsYet: 'No analyses of this wine yet – be the first.', photoChecking: 'Checking the photo…', labelReading: 'Reading the label…', labelRead: 'From the label: {v}', photoNoBottle: 'No wine bottle is visible. Photograph the bottle so its shape (or part of it) and the name are visible.', photoNsfw: 'This image is not allowed. Only photos of wine bottles are accepted.', photoDark: 'The photo is too dark – take it in better light.', photoBright: 'The photo is too bright – avoid flash and direct light on the label.', photoBlurry: 'The photo is blurry – hold the phone still so the bottle shape and name are visible.', badWords: 'The text contains words that are not allowed ({w}). Please change it before saving.',
    groupsAll: 'Pick aroma groups above to narrow the list.', groupsOn: 'Only aromas from the selected groups.',
    tabScan: 'Scan', scanTitle: 'Scan a label', scanHint: 'Photograph the label, then pick the wine from the list – or just type a name and open the wine.',
    whichWine: 'Which wine is this?', whichWineHint: 'Pick it from the list or add a new one – the photo goes into a new analysis.', noTemplate: 'No template', wheelHint: 'Spin the wheel, then tap the value or wait 2\u00A0s for it to confirm.',
    ownEntry: 'Enter', ok: 'OK', badYear: 'Enter a year from 1900 to {max}.', badAlcohol: 'Enter alcohol from 3 to 25 %.', badPrice: 'Enter the price (a number).',
    savePrompt: 'How do you want to save this analysis?', privacyHint: 'A public analysis is visible to others and counts towards the wine median. A private one is only for you.', continueReview: 'Continue analysis', continueDraft: 'Continue analysis: {name}', deleteDraft: 'Delete started analysis: {name}', draftDeleted: 'Deleted', undoDraft: 'Restore analysis: {name}', undo: 'Undo',
    planned: 'Planned for analysis', plannedEmpty: 'Tap a wine in Search and add it here.', allPlanned: 'All', newGroup: 'New subcategory', editGroup: 'Subcategory', openGroup: 'Edit subcategory: {name}', groupName: 'Name', groupTaken: 'That subcategory already exists.', groupEmpty: 'No wines yet.', deleteGroup: 'Delete subcategory', groupWinesStay: 'The wines stay saved.', planRemove: 'Remove', planRemoveWine: 'Remove: {name}',
    backup: 'Backup copy', restore: 'Restore', backupWines: 'wines', backupReviews: 'analyses', backupDrafts: 'started', backupPlanned: 'planned wines', backupPhotos: 'photos', backupTemplates: 'templates', backupWait: 'One moment…', backupReady: 'The copy is ready. Tap Save once more.', backupSaved: 'In the copy: {v}.', backupOnly: 'The copy holds only settings.', backupBack: 'Restored: {v}.', backupBackOnly: 'Settings restored.', backupSame: 'Everything in the copy is already here.', backupBad: 'This is not a copy from Bâtonnage.', backupMissing: 'Photos that could not be read: {n}.', backupLost: 'Photos that did not fit on this phone: {n}.', backupFailed: 'That did not work. Please try again.',
    schoolTitle: 'Wine Academy', studyTime: 'Study time: {v}', settingsClose: 'Close', studyShape: 'Academy and quiz', textSize: 'Text size', blindTasting: 'Random', shape_label: 'Label and collar', shape_oak: 'Oak log and leaf', shape_scroll: 'Scroll and ribbon', shape_wax: 'Wax seal and bottle', shape_tablet: 'Plaque and medal', schoolTip: 'Tip', hints: 'Tips', guide: 'Guide', guideIntro: 'Step by step through the app: tap what lights up.', guideAll: 'Tour the whole app', guideShow: 'Show me', guideEnd: 'End', guideFrom: 'Start the guide from the Cellar.', schoolNext: 'Next', schoolMore: 'More →'
  }
};

export type Key = keyof typeof S.hr;

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>, zn = false): string {
  let s: string = (zn && ZNAK[key]) || (S[lang][key] ?? S.hr[key]);
  if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}

export function useT() {
  const lang = useApp((s) => s.lang);
  // valuta mijenja oznake cijena – komponente se iscrtaju ponovno
  useApp((s) => s.currency);
  const zn = useStanje().znakovi;
  return { lang, zn, t: (key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars, zn) };
}

/** Hrvatski oblik: 1 vino, 2–4 vina, 5+ vina. */
/** „1 analiza / 2 analize / 5 analiza” (en: analysis / analyses). */
export function reviewsLabel(lang: Lang, n: number): string {
  if (lang === 'en') return `${n} ${n === 1 ? 'analysis' : 'analyses'}`;
  const a = n % 10;
  const b = n % 100;
  return `${n} ${a >= 2 && a <= 4 && !(b >= 12 && b <= 14) ? 'analize' : 'analiza'}`;
}

/** „1 vino / 2 vina / 21 vino”. */
export function winesLabel(lang: Lang, n: number): string {
  if (lang === 'en') return `${n} ${n === 1 ? 'wine' : 'wines'}`;
  return `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'vino' : 'vina'}`;
}

export function resultsLabel(lang: Lang, n: number): string {
  if (n === 1) return translate(lang, 'resultsOne');
  if (lang === 'hr' && n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) return translate(lang, 'resultsFew', { n });
  return translate(lang, 'results', { n });
}
