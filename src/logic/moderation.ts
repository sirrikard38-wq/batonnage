// Besplatna provjera teksta na uređaju: prostote i govor mržnje (hrvatski / srpski / bosanski i engleski).
// Tekst se svede na mala slova bez kvačica, „leet” zamjene (0→o, 1→i, 3→e, @→a…) i ponovljena slova,
// pa se traže zabranjeni korijeni riječi (na početku riječi, da se uhvate i padeži) i cijele fraze.
// Nije savršeno (ne razumije kontekst), ali odbija ono najočitije prije spremanja.

// korijeni: riječ koja POČINJE ovim nizom je zabranjena (npr. „jeb” → jebem, jebote, jebeni…)
const STEMS = [
  // hrvatski / srpski / bosanski – prostote
  'jeb', 'jbt', 'kurac', 'kurc', 'kurcin', 'picka', 'picku', 'picke', 'pickom', 'pickic', 'picketin', 'pizd', 'sranj', 'srat', 'serem', 'seres', 'govn', 'drolj', 'kurv', 'kurvetin',
  'supak', 'supci', 'supcin', 'muda', 'mudon', 'drkadz', 'drkat', 'drkam', 'popusi', 'pusikurac', 'pederc', 'peder', 'pedercin',
  // hrvatski / srpski / bosanski – mržnja i uvrede skupina
  'cigan', 'ciganc', 'ciganin', 'cigansk', 'ustas', 'ustask', 'cetnick', 'balij', 'balin', 'sipt', 'siptar', 'retardir',
  // engleski – prostote
  'fuck', 'fck', 'fuk', 'motherf', 'shit', 'bullshit', 'cunt', 'bitch', 'asshole', 'dickhead', 'wank', 'twat', 'whore', 'slut', 'cock', 'pussy',
  // engleski – mržnja
  'nigg', 'nigga', 'faggot', 'fagot', 'retard', 'chink', 'kike', 'tranny'
];

// cijele fraze (poslije svođenja teksta)
const PHRASES = ['za dom spremni', 'sieg heil', 'heil hitler', 'smrt srbima', 'smrt hrvatima', 'smrt muslimanima', 'srbe na vrbe', 'ubij srbina', 'ubij hrvata', 'kill all', 'white power', 'gas the'];

// iznimke: obične riječi koje počinju kao zabranjeni korijen
const ALLOW = ['cocktail', 'cockburn', 'shitake', 'shiitake', 'mudar', 'peacock', 'hancock', 'picked', 'picker', 'pickl', 'pickup'];

// zabranjeno samo kao cijela riječ (kao početak bi blokiralo npr. „naziv”)
const WORDS = ['nazi', 'nazis', 'nazist', 'fag', 'fags', 'dick', 'dicks', 'kike', 'spic', 'spics'];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[0@4$5137!|+]/g, (c) => ({ '0': 'o', '@': 'a', '4': 'a', $: 's', '5': 's', '1': 'i', '3': 'e', '7': 't', '!': 'i', '|': 'i', '+': 't' })[c] || c)
    .replace(/(.)\1{2,}/g, '$1$1'); // „jeeeebem” → „jeebem”
}

/** Vrati prvu zabranjenu riječ/frazu u tekstu (za poruku korisniku) ili null ako je tekst u redu. */
export function findBlocked(text: string): string | null {
  if (!text || !text.trim()) return null;
  const n = normalize(text);
  for (const p of PHRASES) if (n.replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').includes(p)) return p;
  // riječi; razmaci/točke između pojedinačnih slova („j e b e m”, „f.u.c.k”) se spoje
  const joined = n.replace(/\b([a-z])[\s._*-]+(?=[a-z]\b)/g, '$1');
  const words = joined.split(/[^a-z]+/).filter(Boolean);
  for (const w of words) {
    if (ALLOW.some((a) => w.startsWith(a))) continue;
    // ponovljena slova svedi na jedno samo za usporedbu („jeebem” → „jebem”)
    const once = w.replace(/(.)\1+/g, '$1');
    if (WORDS.includes(w) || WORDS.includes(once)) return w;
    for (const st of STEMS) if (w.startsWith(st) || once.startsWith(st)) return w;
  }
  return null;
}

/** Provjera više polja odjednom; vraća zabranjenu riječ iz prvog polja koje je ima. */
export function findBlockedIn(...texts: (string | undefined | null)[]): string | null {
  for (const t of texts) {
    const b = findBlocked(t || '');
    if (b) return b;
  }
  return null;
}
