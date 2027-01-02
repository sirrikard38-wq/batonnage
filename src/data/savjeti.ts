// Savjeti i vodič kroz aplikaciju (vlasnik, 24. 12.) – sve rečenice na jednom mjestu:
//  · TIPS: savjet pri prvom dolasku na zaslon (`first`) i savjeti nakon 20–40 s bez dodira (components/Savjeti.tsx);
//    isti se čitaju na stranici „Vodič” u Vinskoj akademiji;
//  · TOUR: koraci vodiča koji korisnika provede kroz aplikaciju (components/Vodic.tsx).
// Dio zaslona o kojem rečenica govori (`at`) označen je u aplikaciji s `mark(at)`.
import type { L } from './form';

/** Oznaka dijela zaslona koji savjet ili korak vodiča osvijetli (`own` = oznake koje element već ima). */
export const mark = (name: string, own?: object) => ({ dataSet: { ...(own as { dataSet?: object } | undefined)?.dataSet, savjet: name } }) as object;

/** Zaslon na kojem je korisnik (otvorena nova analiza je zaseban zaslon, iako je na kartici Analiza). */
export type Place = 'analiza' | 'nova' | 'trazi' | 'podrum' | 'vino' | 'skola' | 'kviz';
/** Kako se nešto radi: povlačenje se uz svjetlo i pokaže (kapljica koja klizne lijevo). */
export type How = 'povuci' | 'nagni';

export type Tip = {
  id: string;
  place: Place;
  at: string;
  text: L;
  /** savjet pri prvom dolasku na zaslon */
  first?: true;
  how?: How;
  /** vrijedi samo na zaslonu na dodir */
  touch?: true;
  /** rečenica na stranici „Vodič” (gdje se ne vidi o čemu govori); null = tamo ne treba */
  read?: L | null;
};

const l = (hr: string, en: string): L => ({ hr, en });

export const TIPS: Tip[] = [
  { id: 'a-case', place: 'analiza', at: 'nova-casa', first: true, text: l('Dodirni čaše i otvara se nova analiza.', 'Tap the glasses to start a new analysis.') },
  { id: 'a-zapoceto', place: 'analiza', at: 'zapoceto', text: l('Započeta analiza čeka te ovdje. Dodirni je i nastavi.', 'An analysis you started waits for you here. Tap it to go on.'), read: l('Započete analize čekaju te ispod čaša. Dodirni jednu i nastavi.', 'Analyses you started wait below the glasses. Tap one to go on.') },
  { id: 'a-nagib', place: 'analiza', at: 'nova-casa', how: 'nagni', text: l('Nagni mobitel i vino se prelijeva iz čaše u čašu.', 'Tilt your phone and the wine pours from glass to glass.') },
  { id: 'a-kartice', place: 'analiza', at: 'kartice', touch: true, text: l('Povuci prstom ulijevo i otvara se Traži.', 'Swipe left to open Search.') },

  { id: 'n-razine', place: 'nova', at: 'razine', first: true, text: l('Početnik ima najmanje pitanja, Profesionalac sva.', 'Beginner has the fewest questions, Professional has them all.') },
  { id: 'n-vrh', place: 'nova', at: 'vrh', how: 'povuci', text: l('Povuci prstom lijevo ili desno za sljedeću kategoriju.', 'Swipe left or right for the next category.') },
  { id: 'n-casa', place: 'nova', at: 'vrh', text: l('Svaki odgovor dolije malo vina u čašu.', 'Every answer pours a little wine into the glass.') },
  { id: 'n-grozd', place: 'nova', at: 'grozd', text: l('Svaka ispunjena bobica jedno je odgovoreno pitanje.', 'Every filled grape is one answered question.') },
  { id: 'n-naziv', place: 'nova', at: 'naziv', text: l('Dodirni naziv i otvara se objašnjenje.', 'Tap the name to open an explanation.'), read: l('Dodirni naziv pitanja i otvara se objašnjenje.', 'Tap the name of a question to open an explanation.') },
  { id: 'n-etiketa', place: 'nova', at: 'etiketa', text: l('Dodirni Skeniraj i fotografiraj bocu. Što se s nje pročita, samo se upiše.', 'Tap Scan and take a photo of the bottle. Whatever can be read from it is filled in for you.') },
  { id: 'n-natrag', place: 'nova', at: 'natrag', text: l('Stani kad god želiš. Odgovori ostaju zapamćeni.', 'Stop whenever you like. Your answers are kept.') },
  { id: 'n-spremi', place: 'nova', at: 'spremi', text: l('Kad završiš, spremi. Tada daješ i ocjenu.', 'When you are done, save. That is when you give a rating.') },
  { id: 'n-nagib', place: 'nova', at: 'vrh', how: 'nagni', text: l('Nagni mobitel i vino u čaši se zanjiše.', 'Tilt your phone and the wine swirls in the glass.') },

  { id: 't-polja', place: 'trazi', at: 'polja', first: true, text: l('Upiši što znaš o vinu: naziv, vinariju, sortu ili berbu.', 'Type what you know about the wine: name, winery, grape or vintage.') },
  { id: 't-predlosci', place: 'trazi', at: 'predlosci', text: l('Predložak je gotova pretraga u jednom dodiru.', 'A template is a ready-made search in one tap.') },
  { id: 't-sken', place: 'trazi', at: 'sken', text: l('Fotografiraj etiketu i aplikacija potraži to vino.', 'Take a photo of the label and the app looks for that wine.') },
  { id: 't-kriterij', place: 'trazi', at: 'kriterij', text: l('Traži i po aromi, strukturi ili slatkoći.', 'Search by aroma, body or sweetness too.') },
  { id: 't-vino', place: 'trazi', at: 'vino', text: l('Dodirni vino i vidiš kako ga opisuju analize.', 'Tap a wine to see how the analyses describe it.') },
  { id: 't-nagib', place: 'trazi', at: 'pozadina', how: 'nagni', text: l('Nagni mobitel i vino u pozadini se pomakne.', 'Tilt your phone and the wine in the background moves.') },

  { id: 'v-vrh', place: 'vino', at: 'vrh', how: 'povuci', text: l('Povuci prstom lijevo ili desno za sljedeću kategoriju.', 'Swipe left or right for the next category.'), read: l('I na stranici vina kategorije listaš prstom.', 'On a wine page you swipe through the categories too.') },
  { id: 'v-nova', place: 'vino', at: 'nova-ovog', text: l('Dodirni i napiši svoju analizu ovog vina.', 'Tap to write your own analysis of this wine.'), read: l('Sa stranice vina odmah pišeš svoju analizu.', 'Write your own analysis right from a wine page.') },
  { id: 'v-plan', place: 'vino', at: 'plan', text: l('Spremi vino koje planiraš analizirati. Čeka te u Podrumu.', 'Save a wine you plan to analyse. It waits for you in the Cellar.') },

  { id: 'p-postavke', place: 'podrum', at: 'postavke', first: true, text: l('Dodirni vadičep i otvaraju se postavke.', 'Tap the corkscrew to open the settings.') },
  { id: 'p-akademija', place: 'podrum', at: 'akademija', text: l('U akademiji je i vodič kroz cijelu aplikaciju.', 'The academy also has a guide through the whole app.'), read: null },
  { id: 'p-kviz', place: 'podrum', at: 'kviz', text: l('Svaki dan čeka te pet novih pitanja.', 'Five new questions wait for you every day.'), read: l('U kvizu te svaki dan čeka pet novih pitanja.', 'The quiz has five new questions for you every day.') },
  { id: 'p-bodovi', place: 'podrum', at: 'bodovi', text: l('Ovdje se zbrajaju bodovi iz kviza za ovaj tjedan.', 'Your quiz points for this week add up here.'), read: l('Bodovi iz kviza zbrajaju se cijeli tjedan.', 'Quiz points add up through the whole week.') },
  { id: 'p-planirano', place: 'podrum', at: 'planirano', text: l('Ovdje su vina koja planiraš analizirati, u tvojim potkategorijama.', 'The wines you plan to analyse are here, in your own subcategories.') },
  { id: 'p-sort', place: 'podrum', at: 'sort', text: l('Poredaj analize kako želiš, i po više stvari odjednom.', 'Sort your analyses the way you like, even by several things at once.') },
  { id: 'p-nagib', place: 'podrum', at: 'pozadina', how: 'nagni', text: l('Nagni mobitel i podrum se pomakne.', 'Tilt your phone and the cellar moves.') },

  { id: 's-lekcije', place: 'skola', at: 'lekcije', first: true, how: 'povuci', text: l('Povuci prstom lijevo ili desno za sljedeću lekciju.', 'Swipe left or right for the next lesson.') },

  // (označen je točan odgovor tek kad je odgovoreno, pa se i savjet javi tek tada)
  { id: 'k-iduce', place: 'kviz', at: 'tocan', first: true, how: 'povuci', text: l('Povuci prstom ulijevo za sljedeće pitanje.', 'Swipe left for the next question.') }
];

/** Dijelovi vodiča – svaki se može proći i zasebno; redom čine cijelu aplikaciju. */
export type PartId = 'analiza' | 'trazi' | 'podrum';
export const PARTS: { id: PartId; places: Place[] }[] = [
  { id: 'analiza', places: ['analiza', 'nova'] },
  { id: 'trazi', places: ['trazi', 'vino'] },
  { id: 'podrum', places: ['podrum'] }
];

/**
 * Što korisnik u koraku napravi: `dodir` – dodirne osvijetljeno (i time ide dalje), `povuci` – prelista kategoriju,
 * `slobodno` – smije isprobavati osvijetljeno, dalje ide gumbom, `gledaj` – samo pročita i ide dalje.
 */
export type Act = 'dodir' | 'povuci' | 'slobodno' | 'gledaj';
export type Step = {
  part: PartId;
  /** zaslon na kojem se korak događa; bez njega vrijedi na bilo kojoj kartici (npr. dodir na karticu) */
  place?: Place;
  at: string;
  act: Act;
  text: L;
  /** korak se preskače kad je ta kartica već otvorena */
  tab?: Place;
  /** prije koraka vrati tražilicu kakva je bila (predložak iz vodiča možda nema nijedno vino) */
  search?: true;
};

export const TOUR: Step[] = [
  { part: 'analiza', tab: 'analiza', at: 'kartica-index', act: 'dodir', text: l('Dodirni Analiza.', 'Tap Analysis.') },
  { part: 'analiza', place: 'analiza', at: 'nova-casa', act: 'dodir', text: l('Čaše otvaraju novu analizu. Dodirni ih.', 'The glasses start a new analysis. Tap them.') },
  { part: 'analiza', place: 'nova', at: 'podaci', act: 'gledaj', text: l('Ovdje skeniraš bocu, a podatke možeš upisati i ručno.', 'Scan the bottle here, or type the details yourself.') },
  { part: 'analiza', place: 'nova', at: 'razine', act: 'slobodno', text: l('Odaberi razinu. Početnik ima najmanje pitanja, Profesionalac sva.', 'Pick a level. Beginner has the fewest questions, Professional has them all.') },
  { part: 'analiza', place: 'nova', at: 'vrh', act: 'povuci', text: l('Povuci prstom lijevo ili desno za sljedeću kategoriju.', 'Swipe left or right for the next category.') },
  { part: 'analiza', place: 'nova', at: 'odgovori', act: 'dodir', text: l('Dodirni odgovor. Svaki dolije malo vina u čašu.', 'Tap an answer. Each one pours a little wine into the glass.') },
  { part: 'analiza', place: 'nova', at: 'naziv', act: 'dodir', text: l('Ne znaš što znači? Dodirni naziv i otvara se objašnjenje.', 'Not sure what it means? Tap the name to open an explanation.') },
  { part: 'analiza', place: 'nova', at: 'grozd', act: 'gledaj', text: l('Svaka ispunjena bobica jedno je odgovoreno pitanje.', 'Every filled grape is one answered question.') },
  { part: 'analiza', place: 'nova', at: 'spremi', act: 'gledaj', text: l('Kad završiš, ovdje spremaš analizu i daješ ocjenu.', 'When you are done, save the analysis here and give a rating.') },
  { part: 'analiza', place: 'nova', at: 'natrag', act: 'dodir', text: l('Stani kad god želiš, odgovori ostaju zapamćeni. Dodirni strelicu.', 'Stop whenever you like, your answers are kept. Tap the arrow.') },
  { part: 'analiza', place: 'analiza', at: 'zapoceto', act: 'gledaj', text: l('Započeta analiza čeka te ovdje, a križić je briše.', 'An analysis you started waits here; the cross deletes it.') },

  { part: 'trazi', tab: 'trazi', at: 'kartica-trazi', act: 'dodir', text: l('Dodirni Traži.', 'Tap Search.') },
  { part: 'trazi', place: 'trazi', at: 'polja', act: 'gledaj', text: l('Upiši što znaš o vinu: naziv, vinariju, sortu ili berbu.', 'Type what you know about the wine: name, winery, grape or vintage.') },
  { part: 'trazi', place: 'trazi', at: 'predlosci', act: 'dodir', text: l('Predložak je gotova pretraga. Dodirni jedan.', 'A template is a ready-made search. Tap one.') },
  { part: 'trazi', place: 'trazi', at: 'kriterij', act: 'gledaj', text: l('Traži i po aromi, strukturi ili slatkoći.', 'Search by aroma, body or sweetness too.') },
  { part: 'trazi', place: 'trazi', at: 'vino', act: 'dodir', search: true, text: l('Dodirni vino.', 'Tap a wine.') },
  { part: 'trazi', place: 'vino', at: 'vrh', act: 'povuci', text: l('I ovdje kategorije listaš prstom, lijevo ili desno.', 'Here too, swipe left or right through the categories.') },
  { part: 'trazi', place: 'vino', at: 'plan', act: 'gledaj', text: l('Vino koje planiraš analizirati ovdje spremiš u Podrum.', 'Save a wine you plan to analyse to your Cellar here.') },
  { part: 'trazi', place: 'vino', at: 'natrag', act: 'dodir', text: l('Strelica te vraća natrag.', 'The arrow takes you back.') },

  { part: 'podrum', tab: 'podrum', at: 'kartica-podrum', act: 'dodir', text: l('Dodirni Podrum.', 'Tap Cellar.') },
  { part: 'podrum', place: 'podrum', at: 'postavke', act: 'dodir', text: l('Dodirni vadičep i otvaraju se postavke.', 'Tap the corkscrew to open the settings.') },
  { part: 'podrum', place: 'podrum', at: 'p-boja', act: 'slobodno', text: l('Odaberi boju aplikacije, a ispod nje i nijansu.', 'Pick the colour of the app, and its shade below.') },
  { part: 'podrum', place: 'podrum', at: 'p-savjeti', act: 'gledaj', text: l('Savjete ovdje ugasiš ili opet upališ.', 'Turn the tips off or back on here.') },
  { part: 'podrum', place: 'podrum', at: 'p-kopija', act: 'gledaj', text: l('Cijeli podrum ovdje spremiš u jednu datoteku i vratiš iz nje.', 'Save your whole cellar to one file here, and restore it from there.') },
  { part: 'podrum', place: 'podrum', at: 'cep', act: 'dodir', text: l('Dodirni čep i postavke se zatvaraju.', 'Tap the cork to close the settings.') },
  { part: 'podrum', place: 'podrum', at: 'kviz', act: 'gledaj', text: l('Svaki dan čeka te pet novih pitanja.', 'Five new questions wait for you every day.') },
  { part: 'podrum', place: 'podrum', at: 'planirano', act: 'gledaj', text: l('Ovdje su vina koja planiraš analizirati. Potkategorije nazovi kako želiš.', 'The wines you plan to analyse are here. Name the subcategories as you like.') },
  { part: 'podrum', place: 'podrum', at: 'analize', act: 'gledaj', text: l('Ovdje su tvoje analize. Možeš ih poredati i filtrirati.', 'Your analyses are here. You can sort and filter them.') },
  { part: 'podrum', place: 'podrum', at: 'akademija', act: 'dodir', text: l('U akademiji je sve o kušanju vina. Dodirni je.', 'The academy has everything about tasting wine. Tap it.') },
  { part: 'podrum', place: 'skola', at: 'lekcije', act: 'gledaj', text: l('Ovdje je i ovaj vodič, kad god ti zatreba.', 'This guide is here too, whenever you need it.') }
];
