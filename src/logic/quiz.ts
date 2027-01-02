// Dnevni kviz Škole vina: 5 pitanja dnevno (isti za cijeli dan), iz lekcija o kušanju te iz država i sorti.
import type { L } from '../data/form';
import { COUNTRIES, GRAPES } from '../data/svijet';
import type { Option, Spot } from './karta';
import { buildBank } from './quizBank';

/** `spot` = vinsko područje o kojem je pitanje (za kartu ispod odgovora). */
export type QuizQ = { id: string; q: L; options: Option[]; answer: number; why: L; spot?: Spot };

const l = (hr: string, en: string): L => ({ hr, en });
/** Odgovor koji je mjesto; `at` = gdje je na karti (naziv iz `data/mjesta.ts`, ako nije isti kao odgovor). */
const at = (hr: string, en = hr, key = en): Option => ({ hr, en, at: '@' + key });

// ——— ručno pisana pitanja iz lekcija o kušanju (točan odgovor je uvijek prvi; redoslijed se miješa) ———
const TASTING: [L, Option[], L, Spot?][] = [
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
  [l('Što pomaže vinu da dugo sazrijeva?', 'What helps a wine age for a long time?'), [l('Kiselost, tanini i koncentracija', 'Acidity, tannin and concentration'), l('Niska kiselost', 'Low acidity'), l('Što svjetlija boja', 'A paler colour'), l('Velik prinos po trsu', 'A high yield per vine')], l('Kiselost, tanini i koncentracija čuvaju vino; manji prinos daje koncentriranije vino.', 'Acidity, tannin and concentration preserve wine; a lower yield gives a more concentrated wine.')],
  // ——— 50 novih pitanja (prosinac 2026.) ———
  [l('Koji plin čini mjehuriće u pjenušcu?', 'Which gas makes the bubbles in sparkling wine?'), [l('Ugljikov dioksid', 'Carbon dioxide'), l('Kisik', 'Oxygen'), l('Dušik', 'Nitrogen'), l('Sumporov dioksid', 'Sulphur dioxide')], l('CO₂ nastaje vrenjem; kad vrenje teče u zatvorenoj boci ili tanku, plin ostaje u vinu.', 'CO₂ is made by fermentation; when it happens in a closed bottle or tank, the gas stays in the wine.')],
  [l('Gdje se odvija drugo vrenje kod tradicionalne (šampanjske) metode?', 'Where does the second fermentation happen in the traditional (Champagne) method?'), [l('U boci', 'In the bottle'), l('U velikom zatvorenom tanku', 'In a large closed tank'), l('U hrastovoj bačvi', 'In an oak barrel'), l('Nema drugog vrenja', 'There is no second fermentation')], l('U tradicionalnoj metodi vino drugi put vrije u boci u kojoj se i prodaje; u tankovskoj metodi u zatvorenom tanku.', 'In the traditional method the wine ferments a second time in the bottle it is sold in; in the tank method, in a closed tank.')],
  [l('Kojom se metodom najčešće radi Prosecco?', 'Which method is usually used for Prosecco?'), [l('Tankovskom (Charmat) metodom', 'The tank (Charmat) method'), l('Tradicionalnom metodom u boci', 'The traditional bottle method'), l('Dodavanjem plina iz boce', 'Adding gas from a cylinder'), l('Solera sustavom', 'The solera system')], l('Drugo vrenje u velikim zatvorenim tankovima čuva svježe, voćne mirise sorte Glera.', 'A second fermentation in large closed tanks keeps the fresh, fruity aromas of the Glera grape.')],
  [l('Što je „remuage”?', 'What is “remuage”?'), [l('Postupno okretanje boca da se talog skupi u grlu', 'Gradually turning bottles so the sediment gathers in the neck'), l('Miješanje mošta s kožicama', 'Mixing the must with the skins'), l('Dodavanje šećera prije punjenja', 'Adding sugar before bottling'), l('Pretakanje iz bačve u bačvu', 'Racking from barrel to barrel')], l('Kod tradicionalne metode boce se okreću i naginju grlom prema dolje dok talog kvasaca ne sklizne u čep.', 'In the traditional method bottles are turned and tilted neck down until the yeast sediment slides into the cap.')],
  [l('Što je „bâtonnage”?', 'What is “bâtonnage”?'), [l('Miješanje finog taloga kvasaca u vinu', 'Stirring the fine yeast lees in the wine'), l('Rezidba vinove loze', 'Pruning the vine'), l('Filtriranje vina prije punjenja', 'Filtering the wine before bottling'), l('Hlađenje mošta', 'Chilling the must')], l('Štapom (bâton) se podiže talog s dna bačve – vino postaje punije i kremastije.', 'A stick (bâton) lifts the lees from the bottom of the barrel – the wine becomes fuller and creamier.')],
  [l('Što je malolaktička fermentacija?', 'What is malolactic fermentation?'), [l('Pretvorba oštre jabučne kiseline u mekšu mliječnu', 'Turning sharp malic acid into softer lactic acid'), l('Pretvorba šećera u alkohol', 'Turning sugar into alcohol'), l('Vrenje u boci koje stvara mjehuriće', 'A bottle fermentation that makes bubbles'), l('Kvarenje vina zbog octenih bakterija', 'Spoilage by acetic bacteria')], l('Bakterije mliječne kiseline omekšaju vino i mogu mu dati note maslaca.', 'Lactic bacteria soften the wine and can give it buttery notes.')],
  [l('Kako najčešće nastaje roze vino?', 'How is rosé usually made?'), [l('Kratkim dodirom soka s kožicama crnog grožđa', 'By brief contact of the juice with red grape skins'), l('Uvijek miješanjem bijelog i crnog vina', 'Always by blending white and red wine'), l('Od posebnih ružičastih sorti', 'From special pink grape varieties'), l('Dodavanjem boje', 'By adding colour')], l('Boja dolazi iz kožica: nekoliko sati maceracije daje ružičastu boju. Miješanje je rijetko dopušteno (npr. roze šampanjac).', 'The colour comes from the skins: a few hours of maceration give a pink hue. Blending is rarely allowed (e.g. rosé Champagne).')],
  [l('Odakle crnom vinu boja?', 'Where does red wine get its colour?'), [l('Iz kožica grožđa', 'From the grape skins'), l('Iz soka grožđa', 'From the grape juice'), l('Iz hrastove bačve', 'From the oak barrel'), l('Iz sjemenki', 'From the seeds')], l('Sok gotovo svih sorti je bezbojan; boja (antocijani) izlazi iz kožica tijekom maceracije.', 'The juice of almost all varieties is colourless; the colour (anthocyanins) comes out of the skins during maceration.')],
  [l('Što je ledeno vino?', 'What is ice wine?'), [l('Vino od grožđa ubranog smrznutog na trsu', 'Wine from grapes picked frozen on the vine'), l('Vino koje se pije s ledom', 'Wine served over ice'), l('Vino odležano u hladnom podrumu', 'Wine aged in a cold cellar'), l('Pjenušac ohlađen ispod nule', 'Sparkling wine chilled below zero')], l('Voda u bobicama ostaje u ledu, pa se iscijedi samo gust, sladak i kiseo sok.', 'The water in the berries stays frozen, so only thick, sweet and tangy juice is pressed out.')],
  [l('Koja plemenita plijesan daje slatka vina poput Sauternesa i Tokaja?', 'Which noble rot gives sweet wines like Sauternes and Tokaji?'), [l('Botrytis cinerea', 'Botrytis cinerea'), l('Penicillium', 'Penicillium'), l('Brettanomyces', 'Brettanomyces'), l('Peronospora', 'Downy mildew (Peronospora)')], l('Plemenita plijesan isuši bobice i koncentrira šećer i kiseline.', 'Noble rot dries the berries and concentrates sugar and acidity.')],
  [l('Što je prošek?', 'What is prošek?'), [l('Dalmatinsko desertno vino od prosušenog grožđa', 'A Dalmatian dessert wine from dried grapes'), l('Talijanski pjenušac', 'An Italian sparkling wine'), l('Vino od nedozrelog grožđa', 'Wine from unripe grapes'), l('Rakija od komine', 'Pomace brandy')], l('Grožđe se nakon berbe suši, pa vino ostaje slatko i gusto – prošek nema veze s Proseccom.', 'The grapes are dried after harvest, so the wine stays sweet and rich – prošek has nothing to do with Prosecco.')],
  [l('Koji je strmi položaj na Pelješcu poznat po Plavcu malom?', 'Which steep slope on Pelješac is famous for Plavac mali?'), [at('Dingač'), at('Kutjevo'), at('Motovun'), at('Plešivica', 'Plešivica', 'Plešivica-Okić')], l('Dingač (i susjedni Postup) gledaju na jug prema moru; Kutjevo je u Slavoniji, Motovun u Istri, Plešivica kraj Zagreba.', 'Dingač (and neighbouring Postup) face south towards the sea; Kutjevo is in Slavonia, Motovun in Istria, Plešivica near Zagreb.')],
  [l('Koja je najraširenija bijela sorta kontinentalne Hrvatske?', 'Which is the most widely planted white grape of inland Croatia?'), [l('Graševina', 'Graševina'), l('Pošip', 'Pošip'), l('Malvazija istarska', 'Malvazija istarska'), l('Žlahtina', 'Žlahtina')], l('Graševina vlada Slavonijom i Podunavljem; Pošip je s Korčule, Malvazija iz Istre, Žlahtina s Krka.', 'Graševina rules Slavonia and the Danube region; Pošip is from Korčula, Malvazija from Istria, Žlahtina from Krk.')],
  [l('S kojeg je otoka sorta Žlahtina?', 'Which island is the Žlahtina grape from?'), [at('Krk'), at('Korčula'), at('Hvar'), at('Brač')], l('Žlahtina je bijela sorta s Krka, najpoznatija oko Vrbnika.', 'Žlahtina is a white grape from Krk, best known around Vrbnik.')],
  [l('Pošip je bijela sorta prije svega s otoka…', 'Pošip is a white grape mainly from the island of…'), [at('Korčule', 'Korčula'), at('Krka', 'Krk'), at('Paga', 'Pag'), at('Visa', 'Vis')], l('Pošip potječe s Korčule (Čara, Smokvica) i daje puna, zrela bijela vina.', 'Pošip comes from Korčula (Čara, Smokvica) and gives full, ripe whites.')],
  [l('Crna sorta Babić poznata je po kamenitim terasama oko…', 'The red Babić grape is famous for the stony terraces around…'), [at('Primoštena', 'Primošten'), at('Iloka', 'Ilok'), at('Poreča', 'Poreč'), at('Samobora', 'Samobor')], l('Babić raste u sitnim vinogradima omeđenima suhozidima oko Primoštena i Šibenika.', 'Babić grows in tiny dry-stone-walled vineyards around Primošten and Šibenik.')],
  [l('Što je dekantiranje?', 'What is decanting?'), [l('Prelijevanje vina u drugu posudu, zbog taloga i zraka', 'Pouring wine into another vessel, for sediment and air'), l('Filtriranje kroz papir', 'Filtering through paper'), l('Hlađenje vina u ledu', 'Chilling wine in ice'), l('Razrjeđivanje vina vodom', 'Diluting wine with water')], l('Talog ostaje u boci, a mlado vino uz zrak brže „otvori” mirise.', 'The sediment stays in the bottle, and young wine opens up faster with air.')],
  [l('Kako se čuvaju boce s prirodnim čepom?', 'How should bottles with natural cork be stored?'), [l('Položene, na tamnom i hladnom mjestu', 'Lying down, somewhere dark and cool'), l('Uspravno, uz prozor', 'Upright, by a window'), l('Na toplom, da brže sazriju', 'Somewhere warm, so they mature faster'), l('Godinama u hladnjaku', 'For years in the fridge')], l('Položena boca drži čep vlažnim; svjetlo i promjene temperature štete vinu.', 'A bottle lying down keeps the cork moist; light and temperature swings harm the wine.')],
  [l('Koja je dobra temperatura podruma za čuvanje vina?', 'What is a good cellar temperature for storing wine?'), [l('Oko 12–14 °C', 'About 12–14 °C'), l('Oko 20–22 °C', 'About 20–22 °C'), l('Oko 0–2 °C', 'About 0–2 °C'), l('Nije važna', 'It does not matter')], l('Stalnih 12–14 °C i oko 70 % vlage – vino polako i ravnomjerno sazrijeva.', 'A steady 12–14 °C and about 70 % humidity let wine mature slowly and evenly.')],
  [l('Što znači „sur lie” na etiketi?', 'What does “sur lie” on a label mean?'), [l('Vino je odležalo na finom talogu kvasaca', 'The wine was aged on its fine yeast lees'), l('Vino je iz jednog vinograda', 'The wine is from a single vineyard'), l('Vino je bez sumpora', 'The wine has no sulphur'), l('Vino je slatko', 'The wine is sweet')], l('Odležavanje na talogu daje punoću i note kruha (npr. Muscadet sur lie).', 'Ageing on the lees adds body and bready notes (e.g. Muscadet sur lie).')],
  [l('Što je „terroir”?', 'What is “terroir”?'), [l('Zajednički utjecaj tla, klime, položaja i ljudi na vino', 'The combined effect of soil, climate, site and people on wine'), l('Vrsta francuske bačve', 'A type of French barrel'), l('Druga riječ za sortu', 'Another word for grape variety'), l('Oznaka za slatko vino', 'A label term for sweet wine')], l('Isto grožđe s dva različita mjesta daje različita vina – to je terroir.', 'The same grape from two different places gives different wines – that is terroir.')],
  [l('Kakva su vina iz hladnije klime?', 'What are wines from cooler climates like?'), [l('Svježije kiselosti i nižeg alkohola', 'Fresher in acidity and lower in alcohol'), l('Višeg alkohola i niže kiselosti', 'Higher in alcohol and lower in acidity'), l('Uvijek tamnija i taničnija', 'Always darker and more tannic'), l('Uvijek slatka', 'Always sweet')], l('Grožđe sporije dozrijeva: zadrži više kiseline, a nakupi manje šećera.', 'Grapes ripen slowly: they keep more acidity and build up less sugar.')],
  [l('Od kojih je sorti nastao Plavac mali?', 'Which grapes are the parents of Plavac mali?'), [l('Crljenak kaštelanski i Dobričić', 'Crljenak kaštelanski and Dobričić'), l('Merlot i Teran', 'Merlot and Teran'), l('Babić i Pošip', 'Babić and Pošip'), l('Cabernet Sauvignon i Plavina', 'Cabernet Sauvignon and Plavina')], l('DNK je pokazala da je Plavac mali potomak Crljenka kaštelanskog (Zinfandela) i Dobričića.', 'DNA showed that Plavac mali is the offspring of Crljenak kaštelanski (Zinfandel) and Dobričić.')],
  [l('Koje su sorte roditelji Cabernet Sauvignona?', 'Which grapes are the parents of Cabernet Sauvignon?'), [l('Cabernet Franc i Sauvignon Blanc', 'Cabernet Franc and Sauvignon Blanc'), l('Merlot i Malbec', 'Merlot and Malbec'), l('Pinot Noir i Chardonnay', 'Pinot Noir and Chardonnay'), l('Syrah i Grenache', 'Syrah and Grenache')], l('Nastao je prirodnim križanjem u Bordeauxu, otprilike u 17. stoljeću.', 'It arose from a natural cross in Bordeaux, around the 17th century.')],
  [l('Kojoj vrsti pripada europska vinova loza?', 'Which species is the European grapevine?'), [l('Vitis vinifera', 'Vitis vinifera'), l('Vitis labrusca', 'Vitis labrusca'), l('Vitis riparia', 'Vitis riparia'), l('Vitis rupestris', 'Vitis rupestris')], l('Gotovo sva kvalitetna vina dolaze od Vitis vinifera; američke vrste služe kao podloge.', 'Almost all quality wine comes from Vitis vinifera; American species are used as rootstocks.')],
  [l('Što je filoksera?', 'What is phylloxera?'), [l('Uš koja napada korijen loze', 'An aphid-like pest that attacks vine roots'), l('Gljivična bolest lista', 'A fungal leaf disease'), l('Vrsta kvasca', 'A type of yeast'), l('Bakterija u bačvi', 'A bacterium in barrels')], l('Krajem 19. st. uništila je europske vinograde; spas je bilo cijepljenje na otporne američke podloge.', 'In the late 19th century it destroyed Europe’s vineyards; grafting onto resistant American rootstocks saved them.')],
  [l('Kako nastaje Amarone della Valpolicella?', 'How is Amarone della Valpolicella made?'), [l('Od grožđa sušenog nekoliko mjeseci nakon berbe', 'From grapes dried for a few months after harvest'), l('Od smrznutog grožđa', 'From frozen grapes'), l('Dodavanjem rakije tijekom vrenja', 'By adding spirit during fermentation'), l('Od grožđa sa sjevernih padina ubranog rano', 'From early-picked grapes on north slopes')], l('Sušenjem se koncentriraju šećer i okusi, a vino prevri do suhog, jakog i punog.', 'Drying concentrates sugar and flavour, and the wine is fermented dry, strong and full.')],
  [l('Što je pojačano (fortificirano) vino?', 'What is a fortified wine?'), [l('Vino kojem je dodan vinski destilat', 'Wine with added grape spirit'), l('Vino s dodanim šećerom', 'Wine with added sugar'), l('Vino s više tanina', 'Wine with more tannin'), l('Vino odležano dvije godine', 'Wine aged for two years')], l('Porto, Sherry, Madeira i Marsala pojačana su vina.', 'Port, Sherry, Madeira and Marsala are fortified wines.')],
  [l('Kada se Portu dodaje destilat?', 'When is spirit added to Port?'), [l('Tijekom vrenja, pa ostane prirodni šećer', 'During fermentation, so natural sugar remains'), l('Nakon punjenja u boce', 'After bottling'), l('Prije berbe', 'Before harvest'), l('Ne dodaje se', 'It is not added')], l('Alkohol zaustavi vrenje – vino ostaje slatko i jako.', 'The alcohol stops fermentation – the wine stays sweet and strong.')],
  [l('Što je „flor” kod Sherryja (Fino)?', 'What is “flor” in Sherry (Fino)?'), [l('Sloj kvasaca na površini koji vino štiti od zraka', 'A layer of yeast on the surface that protects the wine from air'), l('Cvjetni miris vina', 'A floral aroma'), l('Vrsta bačve', 'A type of barrel'), l('Talog na dnu boce', 'Sediment at the bottom of the bottle')], l('Flor Finu i Manzanilli daje oštre, slanaste note i čuva ih od oksidacije.', 'Flor gives Fino and Manzanilla sharp, salty notes and keeps them from oxidising.')],
  [l('Što je sustav „solera”?', 'What is the “solera” system?'), [l('Postupno miješanje mlađih i starijih vina kroz niz bačava', 'Gradually blending younger and older wines through rows of barrels'), l('Sušenje grožđa na suncu', 'Drying grapes in the sun'), l('Vrenje na niskoj temperaturi', 'Cool fermentation'), l('Noćna berba', 'Harvesting at night')], l('Iz najstarijeg reda toči se dio vina, a nadopunjava se iz mlađih – stil ostaje isti iz godine u godinu.', 'Some wine is drawn from the oldest row and topped up from younger ones – the style stays the same year after year.')],
  [l('Što znači „Spätlese” na njemačkoj etiketi?', 'What does “Spätlese” mean on a German label?'), [l('Kasna berba – zrelije grožđe', 'Late harvest – riper grapes'), l('Pjenušac', 'Sparkling wine'), l('Vino iz bačve', 'Barrel-aged wine'), l('Ledeno vino', 'Ice wine')], l('Ljestvica zrelosti: Kabinett, Spätlese, Auslese, Beerenauslese, Trockenbeerenauslese (i Eiswein).', 'The ripeness ladder: Kabinett, Spätlese, Auslese, Beerenauslese, Trockenbeerenauslese (and Eiswein).')],
  [l('Koja kiselina prevladava u grožđu?', 'Which acid dominates in grapes?'), [l('Vinska', 'Tartaric'), l('Limunska', 'Citric'), l('Octena', 'Acetic'), l('Klorovodična', 'Hydrochloric')], l('Vinska i jabučna glavne su kiseline grožđa; octena je u vinu greška (hlapiva kiselost).', 'Tartaric and malic are the main grape acids; acetic acid in wine is a fault (volatile acidity).')],
  [l('Zašto se vinu dodaje sumpor (SO₂)?', 'Why is sulphur (SO₂) added to wine?'), [l('Štiti ga od oksidacije i mikroba', 'It protects it from oxidation and microbes'), l('Daje mu slatkoću', 'It adds sweetness'), l('Pojačava alkohol', 'It raises the alcohol'), l('Stvara mjehuriće', 'It makes bubbles')], l('Male količine čuvaju vino svježim; previše se osjeti kao miris šibice.', 'Small amounts keep wine fresh; too much smells of struck matches.')],
  [l('Kako se prepoznaje oksidirano vino?', 'How do you recognise an oxidised wine?'), [l('Smeđe boje, miriše na nagnječenu jabuku i orah', 'Brownish, smelling of bruised apple and walnut'), l('Ima previše mjehurića', 'It has too many bubbles'), l('Miriše na vlažni karton', 'It smells of wet cardboard'), l('Jako je tanično', 'It is very tannic')], l('Bijela posmeđe, crna dobiju ciglaste tonove; u nekim stilovima (Oloroso, Madeira) to je namjerno.', 'Whites turn brown, reds brick-coloured; in some styles (Oloroso, Madeira) this is intended.')],
  [l('Koliko otprilike traje otvoreno mirno vino u hladnjaku?', 'How long does an opened still wine last in the fridge?'), [l('Obično 3–5 dana', 'Usually 3–5 days'), l('Mjesecima', 'For months'), l('Samo sat vremena', 'Only an hour'), l('Zauvijek, ako je začepljeno', 'Forever, if recorked')], l('Kisik polako gasi mirise; pojačana vina izdrže dulje.', 'Oxygen slowly dulls the aromas; fortified wines last longer.')],
  [l('Uz što klasično ide slatki Sauternes?', 'What does sweet Sauternes classically go with?'), [l('Uz plavi sir ili foie gras', 'Blue cheese or foie gras'), l('Uz kamenice', 'Oysters'), l('Uz salatu s octom', 'A vinegar-dressed salad'), l('Uz ljuti curry', 'A hot curry')], l('Slatkoća i kiselost vina sjajno se slažu sa slanim i masnim.', 'The wine’s sweetness and acidity are lovely with salty, rich food.')],
  [l('Zašto vino uz desert mora biti barem jednako slatko kao desert?', 'Why should a dessert wine be at least as sweet as the dessert?'), [l('Inače djeluje kiselo i gorko', 'Otherwise it tastes sour and bitter'), l('Da se brže ohladi', 'So it chills faster'), l('Zbog boje', 'Because of the colour'), l('Nema razloga', 'There is no reason')], l('Slatko jelo „ukrade” slatkoću vina, pa suho vino uz njega djeluje oštro.', 'A sweet dish “steals” the wine’s sweetness, so a dry wine tastes harsh with it.')],
  [l('Zašto tanično crno vino slabo ide uz ribu?', 'Why does a tannic red go poorly with fish?'), [l('Tanini i riblja ulja daju metalni okus', 'Tannin and fish oils create a metallic taste'), l('Riba izbljedi boju vina', 'The fish fades the wine’s colour'), l('Crno vino je uvijek preslatko', 'Red wine is always too sweet'), l('Nema razloga', 'There is no reason')], l('Uz masniju ribu (tuna, losos) mogu laganija crna s malo tanina, npr. Pinot Noir.', 'With oily fish (tuna, salmon) a light, low-tannin red such as Pinot Noir works.')],
  [l('Zašto široka, plitka čaša (coupe) nije najbolja za pjenušac?', 'Why is a wide, shallow coupe not ideal for sparkling wine?'), [l('Mjehurići i mirisi brzo nestanu', 'The bubbles and aromas fade quickly'), l('Previše hladi vino', 'It chills the wine too much'), l('Pjenušac se u njoj zamuti', 'The wine turns cloudy in it'), l('U nju stane premalo', 'It holds too little')], l('Velika površina pušta plin i mirise; čaša koja se sužava prema vrhu ih čuva.', 'The large surface lets gas and aromas escape; a glass that narrows at the top keeps them.')],
  [l('Što je degoržiranje?', 'What is disgorging?'), [l('Izbacivanje taloga kvasaca iz grla boce pjenušca', 'Removing the yeast sediment from the neck of a sparkling wine bottle'), l('Dodavanje šećera prije berbe', 'Adding sugar before harvest'), l('Filtriranje mošta', 'Filtering the must'), l('Zimska rezidba loze', 'Winter pruning')], l('Grlo se zamrzne, čep skine, a tlak izbaci talog; zatim se boca nadopuni i začepi.', 'The neck is frozen, the cap removed and the pressure pushes out the sediment; then the bottle is topped up and corked.')],
  [l('Što je „blanc de blancs”?', 'What is “blanc de blancs”?'), [l('Bijelo vino (pjenušac) samo od bijelog grožđa', 'White (sparkling) wine from white grapes only'), l('Bijelo vino od crnog grožđa', 'White wine from red grapes'), l('Mješavina bijelog i crnog vina', 'A blend of white and red wine'), l('Vino bez sumpora', 'Wine without sulphur')], l('U Champagni najčešće 100 % Chardonnay; „blanc de noirs” je bijeli pjenušac od crnog grožđa.', 'In Champagne usually 100 % Chardonnay; “blanc de noirs” is a white sparkling wine from red grapes.')],
  [l('Koje su tri glavne sorte Champagne?', 'Which are the three main grapes of Champagne?'), [l('Chardonnay, Pinot Noir i Pinot Meunier', 'Chardonnay, Pinot Noir and Pinot Meunier'), l('Glera, Pinot Grigio i Chardonnay', 'Glera, Pinot Grigio and Chardonnay'), l('Riesling, Silvanac i Muškat', 'Riesling, Sylvaner and Muscat'), l('Macabeo, Xarel·lo i Parellada', 'Macabeo, Xarel·lo and Parellada')], l('Macabeo, Xarel·lo i Parellada su sorte Cave, a Glera je sorta Prosecca.', 'Macabeo, Xarel·lo and Parellada are Cava grapes; Glera is the Prosecco grape.'), { key: 'Champagne', name: l('Champagne', 'Champagne'), land: 'FR' }],
  [l('Što je „narančasto” (orange) vino?', 'What is an “orange” wine?'), [l('Bijelo vino dugo macerirano s kožicama', 'White wine macerated for a long time on its skins'), l('Vino s dodatkom naranče', 'Wine flavoured with orange'), l('Mješavina roze i bijelog', 'A blend of rosé and white'), l('Vino od narančastog grožđa', 'Wine from orange grapes')], l('Kožice daju jantarnu boju i tanine; tradicija Gruzije, Brda i Collija, a i Istre.', 'The skins give an amber colour and tannin; a tradition in Georgia, Brda/Collio and Istria too.')],
  [l('Što vinu daje više alkohola?', 'What gives a wine more alcohol?'), [l('Zrelije grožđe s više šećera', 'Riper grapes with more sugar'), l('Dulje odležavanje u bačvi', 'Longer barrel ageing'), l('Hladnija klima', 'A cooler climate'), l('Ranija berba', 'An earlier harvest')], l('Kvasci pretvaraju šećer u alkohol – toplina i kasnija berba daju više šećera.', 'Yeast turns sugar into alcohol – warmth and a later harvest give more sugar.')],
  [l('Što se kod kušanja procjenjuje prvo?', 'What is assessed first when tasting?'), [l('Izgled – boja i bistrina', 'Appearance – colour and clarity'), l('Okus', 'Taste'), l('Miris', 'Smell'), l('Završnica', 'Finish')], l('Redoslijed je uvijek isti: oko, nos, usta, pa zaključak.', 'The order is always the same: eye, nose, mouth, then conclusion.')],
  [l('Što je retronazalno mirisanje?', 'What is retronasal smelling?'), [l('Mirisi koji iz usta straga dolaze do nosa', 'Aromas reaching the nose from the back of the mouth'), l('Mirisanje prije otvaranja boce', 'Smelling before opening the bottle'), l('Mirisanje čepa', 'Smelling the cork'), l('Mirisanje prazne čaše', 'Smelling the empty glass')], l('Dok je vino u ustima, udahne se malo zraka – tako se osjeti većina „okusa”.', 'With wine in the mouth you draw in a little air – that is how most “flavour” is sensed.')],
  [l('Što je mošt?', 'What is must?'), [l('Svježe iscijeđeni sok grožđa prije vrenja', 'Freshly pressed grape juice before fermentation'), l('Vino nakon vrenja', 'Wine after fermentation'), l('Talog nakon prešanja', 'Sediment after pressing'), l('Rakija od grožđa', 'Grape brandy')], l('Mošt prevrije u vino; kožice i sjemenke koje ostanu zovu se komina.', 'Must ferments into wine; the leftover skins and seeds are called pomace.')],
  [l('Zašto bijela vina obično vriju hladnije od crnih?', 'Why do white wines usually ferment cooler than reds?'), [l('Da sačuvaju svježe voćne mirise', 'To keep fresh, fruity aromas'), l('Da dobiju više tanina', 'To gain more tannin'), l('Da budu tamnija', 'To be darker'), l('Da vrenje traje kraće', 'So fermentation is shorter')], l('Bijela vriju oko 12–18 °C; crna toplije (oko 25–30 °C) da izvuku boju i tanine iz kožica.', 'Whites ferment around 12–18 °C; reds warmer (about 25–30 °C) to extract colour and tannin from the skins.')],
  [l('Što je karbonska maceracija?', 'What is carbonic maceration?'), [l('Vrenje cijelih bobica u ugljikovom dioksidu', 'Fermenting whole berries under carbon dioxide'), l('Dodavanje plina pjenušcu', 'Adding gas to sparkling wine'), l('Maceracija s drvenim ugljenom', 'Maceration with charcoal'), l('Filtriranje kroz aktivni ugljen', 'Filtering through activated carbon')], l('Daje vrlo voćna vina mirisa banane i žvakaće – tipično za Beaujolais.', 'It gives very fruity wines smelling of banana and bubblegum – typical of Beaujolais.')]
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
function make(id: string, q: L, correct: Option, wrong: Option[], why: L, r: () => number, spot?: Spot): QuizQ {
  const opts = shuffle([correct, ...shuffle(wrong, r).slice(0, 3)], r);
  return { id, q, options: opts, answer: opts.indexOf(correct), why, spot };
}
const name = (s: string): L => ({ hr: s, en: s });
type Land = (typeof COUNTRIES)[number];
/** Država kao odgovor i područje iz Škole, s oznakama za kartu. */
const country = (c: Land): Option => ({ ...c.name, at: c.id.toUpperCase() });
const region = (c: Land, n: string): Spot => ({ key: n, name: name(n), land: c.id.toUpperCase() });

const white = l('Bijela sorta', 'White grape');
const red = l('Crna sorta', 'Red (black) grape');

/**
 * Sva moguća pitanja svake vrste (1–6), složena jednom: 1 područje → država, 2 područje → glavna sorta,
 * 3 opis → sorta, 4 drugo ime → sorta, 5 stil → država, 6 boja sorte. (0 su ručno pisana pitanja o kušanju.)
 */
type Make = (r: () => number) => QuizQ;
let POOLS: Make[][] | null = null;
function pools(): Make[][] {
  if (POOLS) return POOLS;
  const k1: Make[] = COUNTRIES.flatMap((c) =>
    c.regions.map((reg) => (r: () => number) => make(`r:${c.id}:${reg.n}`, l(`U kojoj je državi vinsko područje ${reg.n}?`, `In which country is the ${reg.n} wine region?`), country(c), COUNTRIES.filter((x) => x.id !== c.id).map(country), reg.p, r, region(c, reg.n))),
  );
  const k2: Make[] = COUNTRIES.flatMap((c) =>
    c.regions
      .filter((x) => x.g && GRAPES.some((g) => g.id === x.g))
      .map((reg) => (r: () => number) => {
        const g = GRAPES.find((x) => x.id === reg.g)!;
        const others = GRAPES.filter((x) => x.id !== g.id && x.colour === g.colour).map((x) => name(x.name));
        return make(`g:${c.id}:${reg.n}`, l(`Koja je glavna sorta područja ${reg.n} (${c.name.hr})?`, `What is the main grape of ${reg.n} (${c.name.en})?`), name(g.name), others, reg.p, r, region(c, reg.n));
      }),
  );
  const k3: Make[] = GRAPES.map((g) => (r: () => number) => make(`c:${g.id}`, l(`Koja je ovo sorta: ${g.clue.hr}`, `Which grape is this: ${g.clue.en}`), name(g.name), GRAPES.filter((x) => x.id !== g.id).map((x) => name(x.name)), g.style, r));
  const k4: Make[] = GRAPES.filter((x) => x.also?.length).flatMap((g) =>
    g.also!.map((a) => (r: () => number) => make(`a:${g.id}:${a.n}`, l(`„${a.n}” (${a.w.hr}) drugo je ime za koju sortu?`, `“${a.n}” (${a.w.en}) is another name for which grape?`), name(g.name), GRAPES.filter((x) => x.id !== g.id && x.colour === g.colour).map((x) => name(x.name)), l(`${g.name} – ${g.where.hr}`, `${g.name} – ${g.where.en}`), r)),
  );
  const k5: Make[] = COUNTRIES.map((c) => (r: () => number) => make(`s:${c.id}`, l(`Koja je ovo država: ${c.styles.hr}`, `Which country is this: ${c.styles.en}`), country(c), COUNTRIES.filter((x) => x.id !== c.id).map(country), c.intro, r));
  const k6: Make[] = GRAPES.map((g) => () => ({ id: `b:${g.id}`, q: l(`${g.name} je…`, `${g.name} is a…`), options: [white, red], answer: g.colour === 'b' ? 0 : 1, why: g.style }));
  POOLS = [[], k1, k2, k3, k4, k5, k6];
  return POOLS;
}

/** Sat u kojem svaki dan dolazi novi kviz (lokalno vrijeme). */
export const QUIZ_HOUR = 12;
/**
 * Dan kviza kao „2026-12-14”: novi kviz dolazi u podne, pa do podneva još vrijedi jučerašnji
 * (dan kviza = datum prije 12 sati).
 */
export function today(d = new Date()): string {
  const q = new Date(d.getTime() - QUIZ_HOUR * 3600 * 1000);
  return `${q.getFullYear()}-${String(q.getMonth() + 1).padStart(2, '0')}-${String(q.getDate()).padStart(2, '0')}`;
}

/** Redni broj dana („2026-12-16” → dani od 1. 1. 1970.). */
function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.floor(Date.UTC(y || 1970, (m || 1) - 1, d || 1) / 86400000);
}
/** Dan kviza prije zadanog (kviz otvoren prije podneva i dovršen poslije njega i dalje nastavlja niz dana). */
export const dayBefore = (day: string) => new Date((dayNumber(day) - 1) * 86400000).toISOString().slice(0, 10);

/** Odgovor na pitanje; preskočeno je prazno mjesto, a nakon spremanja null. */
export type Answer = number | null | undefined;
export const answeredCount = (answers: readonly Answer[]) => answers.filter((x) => x != null).length;
// pitanja o kušanju idu redom kroz stalno izmiješan popis (dva na dan): isto pitanje vrati se tek kad
// prođu sva ostala – sa 70 pitanja to je pet tjedana bez ponavljanja
const TASTING_ORDER = shuffle(
  TASTING.map((_, i) => i),
  rng(20261216),
);

/** Bodovi iz dnevnog kviza ovaj tjedan (od ponedjeljka): bod za svaki točan odgovor. */
export function weekPoints(q: { day: string; score: number; daily?: Record<string, number> }, now = new Date()): number {
  const daily: Record<string, number> = { ...(q.daily || {}) };
  // zapis iz vremena prije dnevnih bodova: barem današnji rezultat
  if (q.day && q.score && daily[q.day] === undefined) daily[q.day] = q.score;
  const mon = new Date(now);
  mon.setHours(12, 0, 0, 0);
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    sum += daily[today(d)] || 0;
  }
  return sum;
}

/** Sjeme iz datuma (FNV-1a), pa nekoliko praznih koraka – susjedni dani dobiju sasvim različit raspored. */
function daySeed(day: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const r = rng((h % 2147483646) + 1);
  for (let i = 0; i < 7; i++) r();
  return r;
}
/** Koje vrste pitanja dolaze taj dan: dva o kušanju i tri o državama i sortama (vrste s malo pitanja rjeđe). */
function kindsFor(day: string): number[] {
  const r = daySeed(day, 0);
  return shuffle([0, 0, pick([1, 1, 5], r), pick([2, 2, 3], r), pick([3, 4, 6, 1, 2], r)], r);
}
/** Dan od broja dana (obrnuto od dayNumber). */
function dayOf(n: number): string {
  const d = new Date(n * 86400000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

// Svaka vrsta pitanja ide u krug kroz svoj stalno izmiješan popis: isto pitanje vrati se tek kad prođu
// sva ostala te vrste. Brojanje kreće od stalnog datuma, pa je raspored isti na svakom uređaju.
const EPOCH = dayNumber('2026-12-01');
let orders: number[][] | null = null;
const used = new Map<number, number[]>(); // dan → koliko je pitanja svake vrste bilo prije njega
function usedBefore(n: number): number[] {
  const hit = used.get(n);
  if (hit) return hit;
  // najbliži već izbrojani dan prije (ili početak)
  let from = Math.min(n, EPOCH);
  let count = [0, 0, 0, 0, 0, 0, 0];
  for (let k = n - 1; k >= EPOCH && k > n - 4000; k--) {
    const c = used.get(k);
    if (c) {
      from = k;
      count = [...c];
      break;
    }
  }
  for (let k = from; k < n; k++) {
    if (!used.has(k)) used.set(k, [...count]);
    for (const kind of kindsFor(dayOf(k))) count[kind]++;
  }
  used.set(n, [...count]);
  return count;
}

// ——— Novi raspored (od 18. 12. 2026.): sva pitanja u jednom krugu ———
// Uz pitanja iz Škole tu su i pitanja iz baze činjenica (vinska područja i sorte). Sva su složena u jedan
// stalni krug u kojem je svaka vrsta pitanja ravnomjerno raspoređena; svaki dan uzima sljedećih pet.
// Isto pitanje vrati se tek kad prođu sva ostala (s oko 1000 pitanja to je više od pola godine).
const SWITCH = dayNumber('2026-12-18');
let CYCLE: Make[] | null = null;
function cycle(): Make[] {
  if (CYCLE) return CYCLE;
  const P = pools();
  const B = buildBank(make);
  const tasting: Make[] = TASTING.map((t, idx) => (r: () => number) => make('t:' + idx, t[0], t[1][0], t[1].slice(1), t[2], r, t[3]));
  const fams: Make[][] = [tasting, P[1], P[2], P[3], P[4], P[5], P[6], B.country, B.area, B.grape, B.type, B.colour, B.origin, B.syn];
  const keyed: { m: Make; key: number; f: number }[] = [];
  fams.forEach((fam, f) => {
    // unutar vrste stalno izmiješan redoslijed; vrsta je po krugu raspoređena u jednakim razmacima
    const order = shuffle(fam.map((_, i) => i), rng(20261218 + f * 7919));
    const phase = (f * 0.6180339887) % 1;
    order.forEach((i, k) => keyed.push({ m: fam[i], key: (k + phase) / fam.length, f }));
  });
  keyed.sort((a, b) => a.key - b.key || a.f - b.f);
  CYCLE = keyed.map((x) => x.m);
  return CYCLE;
}
/** Koliko različitih pitanja kviz ima. */
export function quizSize(): number {
  return cycle().length;
}

const memo = new Map<string, QuizQ[]>();
/** Pet pitanja za zadani dan (isti cijeli dan i na svakom uređaju), bez ponavljanja dok ne prođu sva ostala. */
export function dailyQuiz(day: string): QuizQ[] {
  const hit = memo.get(day);
  if (hit) return hit;
  if (dayNumber(day) >= SWITCH) {
    const C = cycle();
    const r = daySeed(day, 1);
    const base = (dayNumber(day) - SWITCH) * 5;
    const five = [0, 1, 2, 3, 4].map((j) => C[(base + j) % C.length](r));
    memo.set(day, five);
    return five;
  }
  const P = pools();
  if (!orders) orders = P.map((pool, k) => shuffle(pool.map((_, i) => i), rng(20261216 + k * 7919)));
  const n = dayNumber(day);
  const count = [...usedBefore(n)];
  const r = daySeed(day, 1);
  const out: QuizQ[] = [];
  let slot = 0;
  for (const k of kindsFor(day)) {
    if (k === 0) {
      // kušanje: dva na dan, stalnim redom (sa 70 pitanja pet tjedana bez ponavljanja)
      const idx = TASTING_ORDER[(n * 2 + slot++) % TASTING.length];
      const t = TASTING[idx];
      out.push(make('t:' + idx, t[0], t[1][0], t[1].slice(1), t[2], r, t[3]));
      continue;
    }
    const ord = orders[k];
    if (!ord.length) continue;
    out.push(P[k][ord[count[k]++ % ord.length]](r));
  }
  memo.set(day, out);
  return out;
}
