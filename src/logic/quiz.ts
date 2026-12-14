// Dnevni kviz Škole vina: 5 pitanja dnevno (isti za cijeli dan), iz lekcija o kušanju te iz država i sorti.
import type { L } from '../data/form';
import { COUNTRIES, GRAPES } from '../data/svijet';

export type QuizQ = { id: string; q: L; options: L[]; answer: number; why: L };

const l = (hr: string, en: string): L => ({ hr, en });

// ——— ručno pisana pitanja iz lekcija o kušanju (točan odgovor je uvijek prvi; redoslijed se miješa) ———
const TASTING: [L, L[], L][] = [
  [l('Za što se drži čaša pri kušanju?', 'How do you hold the glass when tasting?'), [l('Za stalak', 'By the stem'), l('Za tijelo čaše', 'By the bowl'), l('Za rub', 'By the rim'), l('Svejedno je', 'It does not matter')], l('Za stalak: tako ne zagrijavaš vino rukom i ne mrljaš staklo kroz koje gledaš boju.', 'By the stem: you do not warm the wine with your hand or smudge the glass you look through.')],
  [l('Koliko vina se toči u čašu za kušanje?', 'How much wine goes into a tasting glass?'), [l('Oko trećine čaše', 'About a third of the glass'), l('Do vrha', 'To the brim'), l('Pola čaše', 'Half the glass'), l('Samo par kapi', 'Just a few drops')], l('Trećina ostavlja mjesta za vrtnju i za mirise koji se skupljaju iznad vina.', 'A third leaves room for swirling and for the aromas that gather above the wine.')],
  [l('Što ističe prehladno posluženo vino?', 'What does serving wine too cold emphasise?'), [l('Tvrdoću – kiselost i tanine', 'Hardness – acidity and tannin'), l('Alkohol', 'Alcohol'), l('Slatkoću', 'Sweetness'), l('Mirise', 'Aromas')], l('Hladnoća prigušuje mirise i ističe tvrdoću; toplina ističe mekoću (alkohol, slatkoću).', 'Cold mutes aromas and stresses hardness; warmth stresses softness (alcohol, sweetness).')],
  [l('Kojim redom se kuša više vina?', 'In what order do you taste several wines?'), [l('Od laganijih prema jačima, od suhih prema slatkima', 'From lighter to fuller, dry to sweet'), l('Od najjačih prema laganima', 'From the fullest to the lightest'), l('Od slatkih prema suhima', 'From sweet to dry'), l('Nasumično', 'At random')], l('Jače i slađe vino „zamori” nepce pa se poslije njega lagana i suha vina teže ocjenjuju.', 'Fuller and sweeter wines tire the palate, making light and dry wines harder to judge afterwards.')],
  [l('Prema kojoj boji idu bijela vina kako stare?', 'Which colour do white wines move towards as they age?'), [l('Zlatnoj i jantarnoj', 'Gold and amber'), l('Zelenkastoj', 'Greenish'), l('Ljubičastoj', 'Purple'), l('Ostaju iste', 'They stay the same')], l('Bijela vina idu od zelenkastožute preko slamnate i zlatne do jantarne.', 'Whites move from greenish yellow through straw and gold to amber.')],
  [l('Što znači ljubičasti rub (refleks) crnog vina?', 'What does a purple rim on a red wine mean?'), [l('Da je vino mlado', 'That the wine is young'), l('Da je vino staro', 'That the wine is old'), l('Da je pokvareno', 'That it is faulty'), l('Da je slatko', 'That it is sweet')], l('Mlada crna vina imaju ljubičast rub; starenjem rub ide prema narančastom i ciglastom.', 'Young reds have a purple rim; with age it turns orange and brick.')],
  [l('Što znače gusti, spori lukovi (suze) na čaši?', 'What do thick, slow legs on the glass indicate?'), [l('Više alkohola ili šećera', 'More alcohol or sugar'), l('Višu kvalitetu', 'Higher quality'), l('Grešku u vinu', 'A fault'), l('Više kiseline', 'More acidity')], l('Suze pokazuju alkohol i šećer (gustoću), a ne kvalitetu vina.', 'Legs show alcohol and sugar (density), not quality.')],
  [l('Što daje miris mokrog kartona i vlažnog podruma?', 'What causes a smell of wet cardboard and damp cellar?'), [l('Miris po čepu (TCA)', 'Cork taint (TCA)'), l('Brettanomyces', 'Brettanomyces'), l('Oksidacija', 'Oxidation'), l('Bačva', 'Oak')], l('TCA se prenosi iz čepa i ne nestaje prozračivanjem – bocu treba zamijeniti.', 'TCA comes from the cork and does not go away with air – the bottle should be replaced.')],
  [l('Vino miriše na trula jaja ili šibicu. Što pomaže?', 'A wine smells of rotten eggs or struck match. What helps?'), [l('Prozračivanje u čaši ili dekanteru', 'Airing it in the glass or a decanter'), l('Hlađenje', 'Chilling'), l('Ništa, vino je propalo', 'Nothing, it is ruined'), l('Dodavanje leda', 'Adding ice')], l('Sumporni (reduktivni) mirisi često nestanu kad vino dobije zraka.', 'Sulphur (reductive) smells often disappear once the wine gets air.')],
  [l('Miris konja, štale i medicinske lužine najčešće dolazi od…', 'A smell of horse, stable and medicine usually comes from…'), [l('Kvasaca Brettanomyces', 'Brettanomyces yeast'), l('Čepa', 'The cork'), l('Previše sumpora', 'Too much sulphur'), l('Mladog vina', 'Young wine')], l('Brettanomyces su kvasci koji se razvijaju u loše opranim bačvama.', 'Brettanomyces are yeasts that thrive in poorly cleaned barrels.')],
  [l('Miris octa i ljepila znak je…', 'A smell of vinegar and glue is a sign of…'), [l('Hlapive kiselosti', 'Volatile acidity'), l('Visokog alkohola', 'High alcohol'), l('Bačve', 'Oak'), l('Starenja u boci', 'Bottle ageing')], l('Hlapivu kiselost stvaraju bakterije octene kiseline ili previše kisika.', 'Volatile acidity comes from acetic bacteria or too much oxygen.')],
  [l('Odakle dolaze primarni mirisi vina?', 'Where do a wine’s primary aromas come from?'), [l('Iz grožđa', 'From the grapes'), l('Iz vrenja', 'From fermentation'), l('Iz odležavanja', 'From ageing'), l('Iz čepa', 'From the cork')], l('Primarni iz grožđa (voće, cvijeće), sekundarni iz vrenja (kruh, maslac), tercijarni iz starenja (med, koža, gljive).', 'Primary from the grapes (fruit, flowers), secondary from fermentation (bread, butter), tertiary from ageing (honey, leather, mushrooms).')],
  [l('Note kokosa i vanilije u vinu najčešće dolaze od…', 'Coconut and vanilla notes in wine usually come from…'), [l('Hrastove bačve', 'Oak barrels'), l('Sorte grožđa', 'The grape variety'), l('Kvasaca', 'Yeast'), l('Hladnog vrenja', 'Cold fermentation')], l('Barrique (oko 225 l) s blago opaljenom unutrašnjošću daje kokos i vaniliju; jače paljenje daje dim.', 'A barrique (about 225 l) with a light toast gives coconut and vanilla; a heavier toast gives smoke.')],
  [l('Gdje se na jeziku najbolje osjeti kiselost?', 'Where on the tongue is acidity felt best?'), [l('Na bočnim rubovima – tjera slinu', 'On the sides – it makes you salivate'), l('Na vrhu jezika', 'At the tip'), l('Između zuba i desni', 'Between teeth and gums'), l('Uopće se ne osjeti', 'It is not felt at all')], l('Kiselost se osjeti na rubovima jezika i potiče slinu; slatkoća na vrhu, tanini uz desni.', 'Acidity is felt on the sides of the tongue and makes you salivate; sweetness at the tip, tannin by the gums.')],
  [l('Što daje osjećaj suhoće i hrapavosti u ustima?', 'What gives a dry, rough feeling in the mouth?'), [l('Tanini', 'Tannins'), l('Šećer', 'Sugar'), l('Alkohol', 'Alcohol'), l('Mjehurići', 'Bubbles')], l('Tanini dolaze iz kožica, sjemenki i bačve i s godinama se omekšaju.', 'Tannins come from skins, seeds and oak and soften with age.')],
  [l('Što znači „brut” na pjenušcu?', 'What does “brut” mean on a sparkling wine?'), [l('Suh pjenušac', 'A dry sparkling wine'), l('Slatki pjenušac', 'A sweet sparkling wine'), l('Pjenušac bez mjehurića', 'Sparkling wine without bubbles'), l('Crni pjenušac', 'A red sparkling wine')], l('Brut je suh; demi sec je poluslatki.', 'Brut is dry; demi sec is medium-sweet.')],
  [l('Koliko traje „dugotrajan” okus (IAT)?', 'How long is a “long” finish (IAT)?'), [l('8 sekundi i više', '8 seconds or more'), l('Oko 2 sekunde', 'About 2 seconds'), l('Oko 4 sekunde', 'About 4 seconds'), l('Pola sekunde', 'Half a second')], l('Oko 2 s je vrlo kratko, 4 s prilično trajno, 6 s trajno, 8 s i više dugotrajno – znak kvalitete.', 'About 2 s is very short, 4 s fairly long, 6 s long, 8 s or more very long – a sign of quality.')],
  [l('Na kojoj se temperaturi poslužuju pjenušci?', 'At what temperature is sparkling wine served?'), [l('6–8 °C', '6–8 °C'), l('16–18 °C', '16–18 °C'), l('12–14 °C', '12–14 °C'), l('Sobnoj temperaturi', 'Room temperature')], l('Pjenušci najhladnije (6–8 °C), puna crna najtoplije (16–18 °C).', 'Sparkling coldest (6–8 °C), full reds warmest (16–18 °C).')],
  [l('Kakvo vino ide uz laganu ribu?', 'Which wine goes with light fish?'), [l('Lagano, svježe bijelo', 'A light, fresh white'), l('Snažno crno s puno tanina', 'A powerful, tannic red'), l('Slatko desertno', 'A sweet dessert wine'), l('Odležani Porto', 'An aged Port')], l('Struktura vina prati težinu jela: lagano jelo traži lagano vino.', 'The wine’s structure follows the weight of the dish: a light dish needs a light wine.')],
  [l('Što pomaže vinu da dugo sazrijeva?', 'What helps a wine age for a long time?'), [l('Kiselost, tanini i koncentracija', 'Acidity, tannin and concentration'), l('Niska kiselost', 'Low acidity'), l('Što svjetlija boja', 'A paler colour'), l('Velik prinos po trsu', 'A high yield per vine')], l('Kiselost, tanini i koncentracija čuvaju vino; manji prinos daje koncentriranije vino.', 'Acidity, tannin and concentration preserve wine; a lower yield gives a more concentrated wine.')]
];

/** Pseudoslučajni broj iz zadanog sjemena (isti dan = ista pitanja). */
function rng(seed: number) {
  let x = seed % 2147483647;
  if (x <= 0) x += 2147483646;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}
const pick = <T,>(arr: T[], r: () => number) => arr[Math.floor(r() * arr.length)];
function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** Točan odgovor + do 3 pogrešna, izmiješano. */
function make(id: string, q: L, correct: L, wrong: L[], why: L, r: () => number): QuizQ {
  const opts = shuffle([correct, ...shuffle(wrong, r).slice(0, 3)], r);
  return { id, q, options: opts, answer: opts.indexOf(correct), why };
}
const name = (s: string): L => ({ hr: s, en: s });

/** Jedno pitanje zadane vrste. */
function generate(kind: number, r: () => number): QuizQ {
  if (kind === 0) {
    const t = pick(TASTING, r);
    return make('t:' + TASTING.indexOf(t), t[0], t[1][0], t[1].slice(1), t[2], r);
  }
  if (kind === 1) {
    // područje → država
    const c = pick(COUNTRIES, r);
    const reg = pick(c.regions, r);
    return make(`r:${c.id}:${reg.n}`, l(`U kojoj je državi vinsko područje ${reg.n}?`, `In which country is the ${reg.n} wine region?`), c.name, COUNTRIES.filter((x) => x.id !== c.id).map((x) => x.name), reg.p, r);
  }
  if (kind === 2) {
    // područje → glavna sorta
    const regs = COUNTRIES.flatMap((c) => c.regions.filter((x) => x.g).map((x) => ({ c, reg: x })));
    const { c, reg } = pick(regs, r);
    const g = GRAPES.find((x) => x.id === reg.g)!;
    const others = GRAPES.filter((x) => x.id !== g.id && x.colour === g.colour).map((x) => name(x.name));
    return make(`g:${c.id}:${reg.n}`, l(`Koja je glavna sorta područja ${reg.n} (${c.name.hr})?`, `What is the main grape of ${reg.n} (${c.name.en})?`), name(g.name), others, reg.p, r);
  }
  if (kind === 3) {
    // opis → sorta
    const g = pick(GRAPES, r);
    return make(`c:${g.id}`, l(`Koja je ovo sorta: ${g.clue.hr}`, `Which grape is this: ${g.clue.en}`), name(g.name), GRAPES.filter((x) => x.id !== g.id).map((x) => name(x.name)), g.style, r);
  }
  if (kind === 4) {
    // drugo ime sorte
    const withAlso = GRAPES.filter((x) => x.also?.length);
    const g = pick(withAlso, r);
    const a = pick(g.also!, r);
    return make(`a:${g.id}:${a.n}`, l(`„${a.n}” (${a.w.hr}) drugo je ime za koju sortu?`, `“${a.n}” (${a.w.en}) is another name for which grape?`), name(g.name), GRAPES.filter((x) => x.id !== g.id && x.colour === g.colour).map((x) => name(x.name)), l(`${g.name} – ${g.where.hr}`, `${g.name} – ${g.where.en}`), r);
  }
  if (kind === 5) {
    // stil → država
    const c = pick(COUNTRIES, r);
    return make(`s:${c.id}`, l(`Koja je ovo država: ${c.styles.hr}`, `Which country is this: ${c.styles.en}`), c.name, COUNTRIES.filter((x) => x.id !== c.id).map((x) => x.name), c.intro, r);
  }
  // boja sorte
  const g = pick(GRAPES, r);
  const white = l('Bijela sorta', 'White grape');
  const red = l('Crna sorta', 'Red (black) grape');
  return { id: `b:${g.id}`, q: l(`${g.name} je…`, `${g.name} is a…`), options: [white, red], answer: g.colour === 'b' ? 0 : 1, why: g.style };
}

/** Datum kao „2026-12-14” (lokalno vrijeme). */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function yesterday(d = new Date()): string {
  const y = new Date(d);
  y.setDate(y.getDate() - 1);
  return today(y);
}

/** Pet pitanja za zadani dan: dva iz kušanja, tri o državama i sortama (bez ponavljanja istog pitanja). */
export function dailyQuiz(day: string): QuizQ[] {
  // sjeme iz datuma (FNV-1a), pa nekoliko praznih koraka – susjedni dani dobiju sasvim različita pitanja
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const r = rng((h % 2147483646) + 1);
  for (let i = 0; i < 7; i++) r();
  const kinds = shuffle([0, 0, pick([1, 5], r), pick([2, 3], r), pick([3, 4, 6, 1], r)], r);
  const out: QuizQ[] = [];
  for (const k of kinds) {
    for (let tries = 0; tries < 20; tries++) {
      const q = generate(k, r);
      if (!out.some((x) => x.id === q.id)) {
        out.push(q);
        break;
      }
    }
  }
  return out;
}
