// Fontovi za nazive u analizi koji se na primjeru mogu isprobati (prvi je onaj u aplikaciji). Svi imaju č, ć, š, ž i đ.
import { Platform } from 'react-native';
import { PERO } from '../data/pero';
import { pen } from '../theme';
import { POTEZI } from './potezi';

export type Pero = { id: string; ime: string; opis: string; css: string; kosi?: boolean; /** prema Playballu (da su mala slova jednako visoka) */ k: number };
export const PERA: Pero[] = [
  { id: 'playball', ime: 'Sadašnji', opis: 'Playball: kakav je sada u aplikaciji.', css: "'Batonnage Pero', 'Playball'", k: 1 },
  { id: 'berkshire', ime: 'Berkshire', opis: 'Debeo i kitnjast, najbliži riječima u pozadini.', css: "'Berkshire Swash'", k: 0.88 },
  { id: 'norican', ime: 'Norican', opis: 'Kao stari natpis na vinskoj etiketi.', css: "'Norican'", k: 1.04 },
  { id: 'dmserif', ime: 'Kosi serif', opis: 'Isti font kao riječi u pozadini, samo nakošen.', css: "'DM Serif Display Italic', 'DM Serif Display'", kosi: true, k: 0.93 },
  { id: 'playfair', ime: 'Playfair', opis: 'Tanak i otmjen, kao s jelovnika.', css: "'Playfair Display Italic', 'Playfair Display'", kosi: true, k: 0.92 },
  { id: 'courgette', ime: 'Courgette', opis: 'Mekan i vrlo čitljiv.', css: "'Courgette'", k: 0.9 },
  { id: 'damion', ime: 'Damion', opis: 'Brz potpis debljim perom.', css: "'Damion'", k: 1.06 },
  { id: 'stil', ime: 'Style Script', opis: 'Visok i uzak, s velikim zavojima.', css: "'Style Script'", k: 1.16 },
  { id: 'dancing', ime: 'Dancing', opis: 'Opušten rukopis koji poskakuje.', css: "'Dancing Script'", k: 1.06 },
  { id: 'parisienne', ime: 'Parisienne', opis: 'Najtanji, kao fino nalivpero.', css: "'Parisienne'", k: 1.06 },
];
/** Sve što treba preuzeti za odabir fontova. */
export const PERA_LINK = 'https://fonts.googleapis.com/css2?family=Berkshire+Swash&family=Norican&family=DM+Serif+Display:ital@1&family=Playfair+Display:ital,wght@1,400&family=Courgette&family=Damion&family=Style+Script&family=Dancing+Script&family=Parisienne&display=swap';

Object.assign(PERO, POTEZI);
const PRVI = { ...pen };
let sad = PERA[0];
/** Omjer veličine odabranog fonta prema sadašnjem. */
export const peroK = () => sad.k;
/** Preuzmi sve fontove (kad se otvori njihov izbor), da prvo ispisivanje ne čeka. */
export const ucitajPera = () => PERA.forEach((p) => void document.fonts.load(`${p.kosi ? 'italic ' : ''}20px ${p.css}`, 'Ač').catch(() => undefined));
/** Stavi font; analiza ga uzme kad se sljedeći put otvori (tada se nazivi i ispišu). */
export function staviPero(id: string) {
  sad = PERA.find((p) => p.id === id) ?? PERA[0];
  if (Platform.OS !== 'web') return;
  Object.assign(pen, PRVI, sad === PERA[0] ? { fontStyle: 'normal' } : { fontFamily: `${sad.css}, 'DM Serif Display', Georgia, serif`, fontStyle: sad.kosi ? 'italic' : 'normal' });
}
