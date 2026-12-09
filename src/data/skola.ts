// Škola vina: kratke lekcije (vlastitim riječima, prema HSK terminologiji i stručnoj literaturi).
import type { L } from './form';

export type Section = { h: L; p: L; tip?: L; widget?: 'vaga' | 'razvoj' | 'seceri' };
export type Lesson = { id: string; title: L; intro: L; sections: Section[] };

const l = (hr: string, en: string): L => ({ hr, en });

export const LESSONS: Lesson[] = [
  {
    id: 'uvod',
    title: l('Kako kušati', 'How to taste'),
    intro: l('Degustacija ide uvijek istim redom: oči, nos, usta i na kraju zaključak. Tako ništa ne preskočiš i lakše uspoređuješ vina.', 'A tasting always follows the same order: eyes, nose, mouth and finally a conclusion. That way nothing is skipped and wines are easier to compare.'),
    sections: [
      { h: l('Čaša', 'The glass'), p: l('Najbolja je tanka, prozirna čaša koja se sužava prema vrhu (npr. ISO čaša) – sužen otvor skuplja mirise. Čašu drži za stalak, nikad za tijelo, da ne zagriješ vino i ne zamrljaš staklo.', 'A thin, clear glass that narrows towards the rim (like the ISO tasting glass) works best – the narrow opening gathers the aromas. Hold it by the stem, never the bowl, so you do not warm the wine or smudge the glass.') },
      { h: l('Koliko vina', 'How much wine'), p: l('Dovoljno je trećina čaše – ostaje mjesta za vrtnju i za mirise.', 'A third of a glass is enough – it leaves room for swirling and for the aromas.') },
      { h: l('Temperatura', 'Temperature'), p: l('Prehladno vino prigušuje mirise i ističe tvrdoću (kiselost, tanine), pretoplo ističe alkohol. Pjenušci se poslužuju najhladnije, crna vina najtoplije.', 'Wine that is too cold mutes the aromas and stresses hardness (acidity, tannin); too warm stresses the alcohol. Sparkling wine is served coldest, reds warmest.') },
      { h: l('Redoslijed', 'Order'), p: l('Ako kušaš više vina: od laganijih prema jačima, od suhih prema slatkima, od bijelih prema crnima.', 'With several wines: from lighter to fuller, from dry to sweet, from white to red.') }
    ]
  },
  {
    id: 'vidno',
    title: l('Vidno', 'Sight'),
    intro: l('Oko otkriva puno prije prvog gutljaja: koliko je vino mlado, koliko je gusto i je li ispravno.', 'The eye reveals a lot before the first sip: how young the wine is, how dense, and whether it is sound.'),
    sections: [
      { h: l('Bistroća', 'Clarity'), p: l('Gleda se kroz čašu prema svjetlu. Ljestvica ide od maglićastog do sjajnog. Zamućenje može biti greška, ali i namjera vinara (npr. vino s finim talogom – sur lie). „Sjajno” se obično kaže za pjenušce, kojima mjehurići daju živost.', 'Look through the glass towards the light. The scale runs from hazy to brilliant. Haze can be a fault but also intentional (e.g. wine kept on fine lees – sur lie). “Brilliant” is usually said of sparkling wine, which the bubbles make lively.'), tip: l('Gledaj kroz čašu, ne odozgo.', 'Look through the glass, not from above.') },
      { h: l('Boja', 'Colour'), p: l('Čašu nagni oko 45° iznad bijele podloge. Bijela vina s godinama idu od zelenkastožute preko slamnate i zlatne do jantarne. Crna idu od ljubičaste preko rubinske i granatne do narančaste i ciglaste. Boja rosé vina ovisi o tome koliko je mošt bio u doticaju s kožicama.', 'Tilt the glass about 45° over a white surface. With age, whites move from greenish yellow through straw and gold to amber. Reds move from purple through ruby and garnet to orange and brick. A rosé’s colour depends on how long the juice stayed on the skins.') },
      { h: l('Refleksije', 'Rim hues'), p: l('Nijansa na samom rubu vina. Kod mladih bijelih vina rub je zelenkast, kod mladih crnih ljubičast; kako vino stari, rub ide prema zlatnom, odnosno narančastom.', 'The hue at the very rim. Young whites show a greenish rim, young reds a purple one; with age the rim turns golden or orange.'), tip: l('Bijelo – zelenkasti odsjaj, crno – ljubičasti ili crveni odsjaj.', 'White – greenish glint, red – purple or red glint.') },
      { h: l('Fluidnost i suze', 'Viscosity and legs'), p: l('Lagano zavrti vino i gledaj kako se slijeva. Gušći, sporiji lukovi i suze znače više alkohola ili šećera – nisu znak kvalitete. Pjenušac se ne vrti, pa mu se fluidnost ne ocjenjuje.', 'Swirl gently and watch how the wine runs down. Denser, slower arches and legs mean more alcohol or sugar – not a sign of quality. Sparkling wine is not swirled, so its viscosity is not judged.') },
      { h: l('Pjenušavost', 'Bubbles'), p: l('Kod pjenušaca se gledaju pjena, veličina, broj i trajnost mjehurića. Sitni, brojni mjehurići koji se dugo dižu u nizu odaju pažljivo i dugo rađen pjenušac.', 'For sparkling wine, look at the foam and at the size, number and persistence of the bubbles. Fine, numerous bubbles rising in long chains point to careful, patient winemaking.') }
    ]
  },
  {
    id: 'mirisno',
    title: l('Mirisno', 'Nose'),
    intro: l('Nos prepoznaje samo ono što pozna – zato se mirisi vježbaju: mirisi voće, cvijeće, začine i pamti ih.', 'The nose only recognises what it knows – so smell is trained: smell fruit, flowers and spices and remember them.'),
    sections: [
      { h: l('Kako mirisati', 'How to smell'), p: l('Prvo pomiriši vino mirno, bez vrtnje, i duboko udahni. Odmakni čašu da se nos ne „umori”, pa lagano zavrti vino i pomiriši ponovno – vrtnja oslobađa nove mirise. Pjenušac ne vrti.', 'First smell the wine still, without swirling, and breathe in deeply. Move the glass away so your nose does not tire, then swirl gently and smell again – swirling releases new aromas. Do not swirl sparkling wine.') },
      { h: l('Jakost, kakvoća, kompleksnost', 'Intensity, quality, complexity'), p: l('Jakost je koliko je miris snažan. Kakvoća je koliko je čist i ugodan. Kompleksnost je koliko različitih mirisa prepoznaješ – košara različitog voća kompleksnija je od jedne jabuke.', 'Intensity is how strong the smell is. Quality is how clean and pleasant it is. Complexity is how many different aromas you find – a basket of mixed fruit is more complex than a single apple.') },
      { h: l('Bouquet: odakle mirisi dolaze', 'Bouquet: where aromas come from'), p: l('Primarni mirisi dolaze iz grožđa (voće, cvijeće, bilje). Sekundarni nastaju vrenjem (kvasac, kruh, maslac). Tercijarni nastaju odležavanjem i starenjem (med, gljive, koža, suho voće, a iz bačve kokos i vanilija).', 'Primary aromas come from the grape (fruit, flowers, herbs). Secondary ones come from fermentation (yeast, bread, butter). Tertiary ones come from ageing (honey, mushroom, leather, dried fruit, and from the barrel coconut and vanilla).') },
      { h: l('Grupe aroma', 'Aroma groups'), p: l('Najprije odredi grupu (voće, cvijeće, travnato, začini, minerali, empireumatske – pržene i dimljene, životinjske), pa unutar nje traži konkretan miris. Tako je pogađanje puno lakše.', 'First pick the family (fruit, flowers, grassy, spices, minerals, empyreumatic – roasted and smoky, animal), then look for the exact smell within it. Guessing becomes much easier.') },
      { h: l('Odležavanje u drvu', 'Oak'), p: l('Barrique je mala hrastova bačva (oko 225 l) čija je unutrašnjost opaljena. Slabo paljenje daje kokos i vaniliju, jako paljenje dim i zapaljene, pržene note.', 'A barrique is a small oak barrel (about 225 l) with a toasted inside. A light toast gives coconut and vanilla, a heavy toast smoke and burnt, roasted notes.') }
    ]
  },
  {
    id: 'okusno',
    title: l('Okusno', 'Palate'),
    intro: l('U ustima se traži ravnoteža između mekoće i tvrdoće – kao na vagi.', 'In the mouth you look for balance between softness and hardness – like on a scale.'),
    sections: [
      { h: l('Kako kušati', 'How to taste'), p: l('Uzmi mali gutljaj i provuci ga po cijelom jeziku, lagano udahni kroz usta, pa progutaj i broji sekunde koliko okus ostaje (IAT).', 'Take a small sip and move it over the whole tongue, breathe in gently through the mouth, then swallow and count how many seconds the flavour lasts (length).') },
      { h: l('Mekoća i tvrdoća', 'Softness and hardness'), p: l('Mekoću daju šećeri, alkohol i viši alkoholi (glicerol) – osjeća se kao glatki „film” ili obloga u ustima. Tvrdoću daju kiselost, tanini i mineralne tvari. Vino je uravnoteženo kad nijedna strana ne prevladava.', 'Softness comes from sugar, alcohol and glycerol – it feels like a smooth film or coating in the mouth. Hardness comes from acidity, tannin and minerality. A wine is balanced when neither side dominates.'), widget: 'vaga' },
      { h: l('Šećeri', 'Sugar'), p: l('Slatkoća se osjeti na vrhu jezika. Kod pjenušaca se šećer navodi po doziranju – brut je suh pjenušac, demi sec poluslatki.', 'Sweetness is felt at the tip of the tongue. For sparkling wine sugar is given as dosage – brut is a dry sparkling wine, demi sec a medium-sweet one.'), widget: 'seceri' },
      { h: l('Kiselost (svježina)', 'Acidity (freshness)'), p: l('Osjeti se na bočnim rubovima jezika i tjera slinu. Daje vinu život i dugovječnost; s godinama se smanjuje.', 'Felt on the sides of the tongue; it makes your mouth water. It gives a wine life and longevity, and fades with age.') },
      { h: l('Tanini', 'Tannin'), p: l('Daju osjećaj suhoće i hrapavosti, najbolje se osjete između zubnog mesa i zuba. Dolaze iz kožica, sjemenki i bačve; s godinama se omekšaju.', 'They feel drying and rough, best noticed between the gums and teeth. They come from skins, seeds and oak, and soften with age.'), tip: l('Prijeđi jezikom preko zubnog mesa nakon gutljaja.', 'Run your tongue over your gums after a sip.') },
      { h: l('Tijelo i trajnost (IAT)', 'Body and length'), p: l('Tijelo je „kostur” vina – od tankog do robusnog. Trajnost se mjeri u sekundama nakon gutanja: oko 2 s je vrlo kratko, 4 s prilično trajno, 6 s trajno, 8 s i više dugotrajno. Dugotrajnost je znak kvalitete.', 'Body is the wine’s backbone – from thin to robust. Length is measured in seconds after swallowing: about 2 s is very short, 4 s fairly long, 6 s long, 8 s or more very long. Length is a sign of quality.') },
      { h: l('Temperatura i okus', 'Temperature and taste'), p: l('Hladnoća ističe tvrdoću (tanine, kiselost), toplina ističe mekoću (slatkoću, alkohol).', 'Cold stresses hardness (tannin, acidity), warmth stresses softness (sweetness, alcohol).') }
    ]
  },
  {
    id: 'zakljucno',
    title: l('Zaključno', 'Conclusion'),
    intro: l('Na kraju sve što si vidio, pomirisao i okusio spajaš u ocjenu vina.', 'Finally you bring together everything you saw, smelled and tasted into a judgement of the wine.'),
    sections: [
      { h: l('Sklad', 'Harmony'), p: l('Slažu li se vid, miris i okus – kao vertikalna vaga na kojoj su sva tri osjetila u ravnoteži.', 'Do sight, smell and taste agree – like a vertical scale with all three senses in balance.') },
      { h: l('Razvojni stupanj', 'Development'), p: l('Vino ima svoj životni put: mlado, spremno, zrelo, pa staro. Koliko traje ovisi o vrsti vina – za mnoga crna vina vrhunac je nekoliko godina nakon berbe.', 'A wine has a life path: young, ready, mature, then old. How long it lasts depends on the wine – many reds peak a few years after the vintage.'), widget: 'razvoj' },
      { h: l('Mogućnost sazrijevanja', 'Ageing potential'), p: l('Hoće li vino biti bolje za nekoliko godina ili ga treba popiti? Pomažu kiselost, tanini i koncentracija – a koncentracija ovisi i o prinosu: manji prinos po trsu daje koncentriranije vino.', 'Will the wine improve or should it be drunk now? Acidity, tannin and concentration help – and concentration depends on yield: a lower yield per vine gives a more concentrated wine.') },
      { h: l('Usklađivanje s hranom', 'Food pairing'), p: l('Struktura vina prati težinu jela, a aromatičnost vina aromatičnost jela. Lagana riba traži lagano, svježe vino; pečeno meso strukturirano crno.', 'The wine’s structure follows the weight of the dish, its aromatic intensity the dish’s aromas. Light fish asks for a light, fresh wine; roast meat for a structured red.') },
      { h: l('Temperatura posluživanja', 'Serving temperature'), p: l('Okvirno: pjenušci 6–8 °C, svježa bijela 8–10 °C, punija bijela i rosé 10–12 °C, lagana crna 14–16 °C, puna crna 16–18 °C.', 'As a guide: sparkling 6–8 °C, fresh whites 8–10 °C, fuller whites and rosé 10–12 °C, light reds 14–16 °C, full reds 16–18 °C.') }
    ]
  },
  {
    id: 'mane',
    title: l('Mane vina', 'Faults'),
    intro: l('Danas su rijetke, ali dobro ih je prepoznati – neke nestanu prozračivanjem, a neke ne.', 'Rare today, but worth recognising – some disappear with air, others do not.'),
    sections: [
      { h: l('Miris po čepu (TCA)', 'Cork taint (TCA)'), p: l('Mokri karton, vlažan podrum, mokro krzno. Ne nestaje – vino treba zamijeniti.', 'Wet cardboard, damp cellar, wet fur. It does not go away – the bottle should be replaced.') },
      { h: l('Sumporni i reduktivni mirisi', 'Sulphur and reduction'), p: l('Trula jaja, šibice, „zatvoreno”. Često nestanu kad vino prozračiš u čaši ili dekanteru.', 'Rotten eggs, struck match, a closed smell. Often gone once the wine gets air in the glass or a decanter.') },
      { h: l('Brettanomyces', 'Brettanomyces'), p: l('Konj, štala, medicinska lužina. Kvasci koji se razvijaju u loše opranim bačvama.', 'Horse, stable, medicinal. Yeasts that thrive in poorly cleaned barrels.') },
      { h: l('Ocat i ljepilo', 'Vinegar and glue'), p: l('Hlapiva kiselost – ocat, ljepilo, lak za nokte. Znak bakterija ili previše kisika.', 'Volatile acidity – vinegar, glue, nail varnish. A sign of bacteria or too much oxygen.') },
      { h: l('Oksidacija', 'Oxidation'), p: l('Prezrela, smeđa jabuka i umorna boja kod vina koje bi trebalo biti svježe.', 'Overripe, bruised apple and a tired colour in a wine that should be fresh.') }
    ]
  }
];

/** Lekcija za stavku obrasca (poveznica „Više u Školi vina”). */
export function lessonForItem(key: string, cat: number): string {
  if (key === 'mane') return 'mane';
  return ['vidno', 'mirisno', 'okusno', 'zakljucno'][cat] || 'uvod';
}
