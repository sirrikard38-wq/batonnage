// Škola vina – vinske države i sorte (vlastitim riječima, prema općepoznatoj enološkoj literaturi).
import type { L } from './form';

const l = (hr: string, en: string): L => ({ hr, en });

export type Region = { n: string; p: L; /** glavna sorta područja (za kviz) */ g?: string };
export type Country = { id: string; name: L; intro: L; styles: L; regions: Region[]; grapes: string[]; fact: L };
export type Grape = { id: string; name: string; colour: 'b' | 'c'; also?: { n: string; w: L }[]; origin: L; where: L; style: L; clue: L; fact?: L };

export const COUNTRIES: Country[] = [
  {
    id: 'fr', name: l('Francuska', 'France'),
    intro: l('Jedna od najvećih vinskih zemalja i uzor za mnoge stilove: većina „međunarodnih” sorti potječe odavde. Vina se označavaju prema mjestu (apelaciji), a ne prema sorti.', 'One of the largest wine countries and the model for many styles: most “international” grapes come from here. Wines are labelled by place (appellation), not by grape.'),
    styles: l('Elegantna, svježa vina koja jako odražavaju mjesto – od lakih bijelih do velikih crnih za odležavanje, pjenušaca i slatkih vina.', 'Elegant, fresh wines that strongly reflect their place – from light whites to big reds for ageing, sparkling and sweet wines.'),
    regions: [
      { n: 'Bordeaux', g: 'cabernet', p: l('Kupaže Cabernet Sauvignona i Merlota: na lijevoj obali (Médoc) prevladava Cabernet, na desnoj (Saint-Émilion, Pomerol) Merlot. Sauternes daje slatka vina od grožđa s plemenitom plijesni.', 'Blends of Cabernet Sauvignon and Merlot: Cabernet leads on the Left Bank (Médoc), Merlot on the Right Bank (Saint-Émilion, Pomerol). Sauternes makes sweet wines from noble-rot grapes.') },
      { n: 'Burgundija', g: 'pinotnoir', p: l('Pinot crni i Chardonnay s malih, točno omeđenih vinograda. Chablis na sjeveru daje svjež, mineralan Chardonnay, često bez bačve.', 'Pinot Noir and Chardonnay from small, precisely mapped vineyards. Chablis in the north makes fresh, mineral Chardonnay, often unoaked.') },
      { n: 'Champagne', g: 'chardonnay', p: l('Pjenušci tradicionalnom metodom (druga fermentacija u boci) od Chardonnaya, Pinota crnog i Pinota meunier.', 'Sparkling wine by the traditional method (second fermentation in bottle) from Chardonnay, Pinot Noir and Pinot Meunier.') },
      { n: 'Dolina Rhône', g: 'syrah', p: l('Na sjeveru Syrah (Hermitage, Côte-Rôtie), na jugu kupaže s Grenacheom (Châteauneuf-du-Pape).', 'Syrah in the north (Hermitage, Côte-Rôtie), Grenache-based blends in the south (Châteauneuf-du-Pape).') },
      { n: 'Loire', g: 'sauvignon', p: l('Sauvignon Blanc (Sancerre, Pouilly-Fumé), Chenin Blanc (Vouvray – od suhog do slatkog) i lagani Cabernet Franc.', 'Sauvignon Blanc (Sancerre, Pouilly-Fumé), Chenin Blanc (Vouvray – dry to sweet) and light Cabernet Franc.') },
      { n: 'Alsace', g: 'gewurz', p: l('Aromatična bijela vina: Riesling, Gewürztraminer, Pinot sivi; za razliku od Njemačke, uglavnom suha.', 'Aromatic whites: Riesling, Gewürztraminer, Pinot Gris; unlike Germany, mostly dry.') }
    ],
    grapes: ['cabernet', 'merlot', 'pinotnoir', 'chardonnay', 'sauvignon', 'syrah', 'grenache', 'chenin'],
    fact: l('Sustav zaštite podrijetla (AOC) uveden je 1935. i postao uzor zakonima o vinu u cijeloj Europi.', 'The protected-origin system (AOC) was introduced in 1935 and became the model for wine laws across Europe.')
  },
  {
    id: 'it', name: l('Italija', 'Italy'),
    intro: l('Uz Francusku i Španjolsku najveći proizvođač vina na svijetu, s nekoliko stotina domaćih sorti i vinom u svakoj regiji.', 'With France and Spain, the largest wine producer in the world, with several hundred native grapes and wine in every region.'),
    styles: l('Vina visoke kiselosti stvorena uz hranu: od laganih bijelih i Prosecca do snažnih, taninskih crnih za dugo odležavanje.', 'Wines with high acidity made for food: from light whites and Prosecco to powerful, tannic reds for long ageing.'),
    regions: [
      { n: 'Pijemont', g: 'nebbiolo', p: l('Nebbiolo daje Barolo i Barbaresco – svijetle boje, ali vrlo taninska i dugovječna. Tu su i Barbera i slatki, blago pjenušavi Moscato d’Asti.', 'Nebbiolo makes Barolo and Barbaresco – pale in colour but very tannic and long-lived. Also Barbera and sweet, lightly sparkling Moscato d’Asti.') },
      { n: 'Toskana', g: 'sangiovese', p: l('Sangiovese u Chianti Classicu i Brunellu di Montalcino; „Super Toskanci” su kupaže s Cabernetom i Merlotom.', 'Sangiovese in Chianti Classico and Brunello di Montalcino; “Super Tuscans” are blends with Cabernet and Merlot.') },
      { n: 'Veneto', g: 'corvina', p: l('Prosecco od sorte Glera, Amarone od prosušenog grožđa (Corvina) i bijeli Soave.', 'Prosecco from the Glera grape, Amarone from dried grapes (Corvina) and white Soave.') },
      { n: 'Sicilija', p: l('Nero d’Avola i vina s vulkana Etne (Nerello Mascalese), sve svježija i elegantnija.', 'Nero d’Avola and wines from the Etna volcano (Nerello Mascalese), ever fresher and more elegant.') },
      { n: 'Apulija', g: 'zinfandel', p: l('Topli jug: Primitivo (isti kao naš Crljenak kaštelanski) i Negroamaro – zrela, puna crna vina.', 'The warm south: Primitivo (the same as Croatia’s Crljenak kaštelanski) and Negroamaro – ripe, full reds.') }
    ],
    grapes: ['sangiovese', 'nebbiolo', 'pinotgris', 'zinfandel', 'muskat'],
    fact: l('Najviša oznaka kvalitete je DOCG; Barolo se zove „kraljem vina i vinom kraljeva”.', 'The top quality tier is DOCG; Barolo is called “the king of wines and the wine of kings”.')
  },
  {
    id: 'es', name: l('Španjolska', 'Spain'),
    intro: l('Zemlja s najvećom površinom vinograda na svijetu, od suhih, vrućih visoravni do kišovitog sjeverozapada.', 'The country with the largest vineyard area in the world, from dry, hot plateaus to the rainy north-west.'),
    styles: l('Crna vina dugo odležana u bačvi (Crianza, Reserva, Gran Reserva), svježa bijela s Atlantika, pjenušac Cava i Sherry.', 'Reds aged long in oak (Crianza, Reserva, Gran Reserva), fresh Atlantic whites, Cava sparkling wine and Sherry.'),
    regions: [
      { n: 'Rioja', g: 'tempranillo', p: l('Tempranillo, tradicionalno u američkom hrastu (vanilija, kokos). Gran Reserva odležava najmanje pet godina, od toga barem dvije u bačvi.', 'Tempranillo, traditionally in American oak (vanilla, coconut). Gran Reserva ages at least five years, at least two of them in barrel.') },
      { n: 'Ribera del Duero', g: 'tempranillo', p: l('Tempranillo (Tinto Fino) s visoke, hladne visoravni – tamnija i snažnija vina od Rioje.', 'Tempranillo (Tinto Fino) from a high, cool plateau – darker and more powerful wines than Rioja.') },
      { n: 'Priorat', g: 'grenache', p: l('Garnacha i Cariñena na strmim terasama tamnog škriljevca – koncentrirana, mineralna crna vina.', 'Garnacha and Cariñena on steep terraces of dark slate – concentrated, mineral reds.') },
      { n: 'Rías Baixas', g: 'albarino', p: l('Albariño na kišnoj atlantskoj obali: svježe bijelo s notom breskve i soli.', 'Albariño on the rainy Atlantic coast: fresh white with notes of peach and salt.') },
      { n: 'Jerez', p: l('Sherry – pojačano vino od sorte Palomino, od suhog Fina do slatkih stilova.', 'Sherry – fortified wine from the Palomino grape, from dry Fino to sweet styles.') },
      { n: 'Penedès', p: l('Cava – pjenušac tradicionalnom metodom, najčešće od domaćih bijelih sorti.', 'Cava – traditional-method sparkling wine, usually from native white grapes.') }
    ],
    grapes: ['tempranillo', 'grenache', 'albarino'],
    fact: l('Iako ima najviše vinograda, Španjolska po količini vina često zaostaje za Italijom i Francuskom jer su vinogradi rijetko sađeni i suhi.', 'Although it has the most vineyards, Spain often trails Italy and France in volume because its vineyards are sparsely planted and dry.')
  },
  {
    id: 'pt', name: l('Portugal', 'Portugal'),
    intro: l('Zemlja stotina domaćih sorti, poznata po pojačanim vinima Portu i Madeiri, ali sve više i po suhim vinima.', 'A country of hundreds of native grapes, famous for fortified Port and Madeira, but increasingly for dry wines too.'),
    styles: l('Od laganog, svježeg Vinho Verdea do snažnih crnih iz Doura i slatkog Porta.', 'From light, fresh Vinho Verde to powerful Douro reds and sweet Port.'),
    regions: [
      { n: 'Douro', p: l('Strme terase uz rijeku Douro: Porto (vino kojem se tijekom vrenja doda vinski destilat) i snažna suha crna vina od sorte Touriga Nacional.', 'Steep terraces along the Douro river: Port (wine fortified with grape spirit during fermentation) and powerful dry reds from Touriga Nacional.') },
      { n: 'Vinho Verde', g: 'albarino', p: l('Sjeverozapad: lagana, svježa, često blago pjenušava bijela vina (Alvarinho, Loureiro).', 'The north-west: light, fresh, often slightly spritzy whites (Alvarinho, Loureiro).') },
      { n: 'Madeira', p: l('Pojačano vino s otoka koje dugo „sazrijeva u toplini” – gotovo vječno trajno kad se otvori.', 'Fortified wine from the island that matures “in heat” – almost indestructible once opened.') },
      { n: 'Alentejo', p: l('Topli jug: zrela, mekana crna vina.', 'The warm south: ripe, soft reds.') }
    ],
    grapes: ['albarino'],
    fact: l('Douro je jedno od najstarijih omeđenih vinskih područja na svijetu (1756.).', 'The Douro is one of the oldest demarcated wine regions in the world (1756).')
  },
  {
    id: 'de', name: l('Njemačka', 'Germany'),
    intro: l('Jedna od najsjevernijih velikih vinskih zemalja; vinogradi su na strmim, suncu okrenutim obroncima uz rijeke.', 'One of the northernmost major wine countries; vineyards sit on steep, sun-facing slopes along rivers.'),
    styles: l('Riesling u svim stilovima – od suhog (trocken) do vrlo slatkog – visoke kiselosti i niskog alkohola; sve više i Pinota crnog (Spätburgunder).', 'Riesling in every style – from dry (trocken) to very sweet – with high acidity and low alcohol; increasingly Pinot Noir (Spätburgunder) too.'),
    regions: [
      { n: 'Mosel', g: 'riesling', p: l('Strmi škriljevi uz rijeku Mosel: lagani, nježni Riesling, često s malo slatkoće i samo 8–10 % alkohola.', 'Steep slate along the Mosel river: light, delicate Riesling, often with some sweetness and only 8–10 % alcohol.') },
      { n: 'Rheingau', g: 'riesling', p: l('Puniji, često suhi Riesling.', 'Fuller, often dry Riesling.') },
      { n: 'Pfalz', g: 'riesling', p: l('Toplije područje: suhi Riesling i Spätburgunder.', 'A warmer area: dry Riesling and Spätburgunder.') },
      { n: 'Rheinhessen', p: l('Najveće vinogorje Njemačke, sve više kvalitetnih suhih vina.', 'Germany’s largest wine region, with more and more quality dry wines.') }
    ],
    grapes: ['riesling', 'pinotnoir', 'gewurz'],
    fact: l('Stupnjevi zrelosti (Kabinett, Spätlese, Auslese…) govore koliko je grožđe bilo zrelo pri berbi; Eiswein se radi od grožđa smrznutog na trsu.', 'Ripeness levels (Kabinett, Spätlese, Auslese…) tell how ripe the grapes were at harvest; Eiswein is made from grapes frozen on the vine.')
  },
  {
    id: 'at', name: l('Austrija', 'Austria'),
    intro: l('Mala zemlja s vrlo kvalitetnim, uglavnom suhim vinima; glavna sorta je domaći Grüner Veltliner.', 'A small country with very high-quality, mostly dry wines; the main grape is the native Grüner Veltliner.'),
    styles: l('Svježa, čista bijela vina s notom papra, elegantna crna vina iz Burgenlanda i vrhunska slatka vina.', 'Fresh, pure whites with a peppery note, elegant reds from Burgenland and outstanding sweet wines.'),
    regions: [
      { n: 'Wachau', g: 'gruner', p: l('Terase uz Dunav: Grüner Veltliner i Riesling; najpunija vina nose oznaku Smaragd.', 'Terraces along the Danube: Grüner Veltliner and Riesling; the fullest wines are labelled Smaragd.') },
      { n: 'Kamptal i Kremstal', g: 'gruner', p: l('Grüner Veltliner i Riesling, svježi i mineralni.', 'Grüner Veltliner and Riesling, fresh and mineral.') },
      { n: 'Burgenland', g: 'frankovka', p: l('Crna vina od Blaufränkischa (naše Frankovke) i Zweigelta te slatka vina oko Neusiedlerskog jezera.', 'Reds from Blaufränkisch (Croatia’s Frankovka) and Zweigelt, and sweet wines around Lake Neusiedl.') }
    ],
    grapes: ['gruner', 'frankovka', 'riesling'],
    fact: l('Grüner Veltliner je najsađenija sorta u Austriji, a prepoznaje se po noti bijelog papra.', 'Grüner Veltliner is Austria’s most planted grape and is recognised by its white-pepper note.')
  },
  {
    id: 'hr', name: l('Hrvatska', 'Croatia'),
    intro: l('Mala zemlja s velikim brojem domaćih sorti i četiri vinske regije, od kontinentalne Slavonije do mediteranske Dalmacije.', 'A small country with many native grapes and four wine regions, from continental Slavonia to Mediterranean Dalmatia.'),
    styles: l('Na kontinentu svježa bijela (Graševina), u Istri Malvazija i Teran, u Dalmaciji snažna crna (Plavac mali) i puna bijela s otoka.', 'Fresh whites inland (Graševina), Malvazija and Teran in Istria, powerful reds (Plavac mali) and full island whites in Dalmatia.'),
    regions: [
      { n: 'Slavonija i hrvatsko Podunavlje', g: 'grasevina', p: l('Kutjevo, Ilok, Erdut, Baranja: Graševina u svim stilovima (od svježe do predikatne), Traminac (osobito iločki), Chardonnay, Frankovka.', 'Kutjevo, Ilok, Erdut, Baranja: Graševina in every style (fresh to late-harvest), Traminer (especially from Ilok), Chardonnay, Frankovka.') },
      { n: 'Središnja bregovita Hrvatska', g: 'skrlet', p: l('Plešivica (pjenušci, Rajnski rizling), Zagorje i Međimurje (Pušipel – Furmint), Moslavina (Škrlet): svježa, lagana bijela vina.', 'Plešivica (sparkling wine, Riesling), Zagorje and Međimurje (Pušipel – Furmint), Moslavina (Škrlet): fresh, light whites.') },
      { n: 'Hrvatska Istra i Kvarner', g: 'malvazija', p: l('Malvazija istarska (svježa ili macerirana), crni Teran, Muškat momjanski; na Krku Žlahtina.', 'Malvazija istarska (fresh or skin-macerated), red Teran, Muškat momjanski; Žlahtina on the island of Krk.') },
      { n: 'Dalmacija', g: 'plavac', p: l('Plavac mali (Dingač, Postup na Pelješcu; Hvar), Pošip i Grk na Korčuli, Babić oko Primoštena, Debit i Maraština.', 'Plavac mali (Dingač, Postup on Pelješac; Hvar), Pošip and Grk on Korčula, Babić around Primošten, Debit and Maraština.') }
    ],
    grapes: ['grasevina', 'malvazija', 'plavac', 'posip', 'teran', 'babic', 'grk', 'zlahtina', 'debit', 'marastina', 'skrlet', 'frankovka', 'zinfandel', 'furmint'],
    fact: l('Crljenak kaštelanski (Tribidrag) DNK je analizama potvrđen kao isti kultivar kao kalifornijski Zinfandel i talijanski Primitivo – podrijetlom iz Dalmacije.', 'DNA analysis confirmed Crljenak kaštelanski (Tribidrag) as the same variety as California’s Zinfandel and Italy’s Primitivo – originally from Dalmatia.')
  },
  {
    id: 'si', name: l('Slovenija', 'Slovenia'),
    intro: l('Susjedna zemlja s tri vinske regije i dugom tradicijom bijelih vina.', 'A neighbouring country with three wine regions and a long tradition of white wines.'),
    styles: l('Svježa aromatična bijela vina, „narančasta” vina od bijelog grožđa macerirana na kožicama i lagani crni Cviček.', 'Fresh aromatic whites, “orange” wines from white grapes macerated on their skins, and light red Cviček.'),
    regions: [
      { n: 'Primorska', g: 'rebula', p: l('Goriška Brda (Rebula, narančasta vina), Vipava, Kras (Teran).', 'Goriška Brda (Rebula, orange wines), Vipava, Karst (Teran).') },
      { n: 'Podravje', g: 'sauvignon', p: l('Štajerska i Prekmurje: Sauvignon, Šipon (Furmint), Laški rizling.', 'Styria and Prekmurje: Sauvignon, Šipon (Furmint), Welschriesling.') },
      { n: 'Posavje', p: l('Cviček – lagana, kiselkasta kupaža crnog i bijelog grožđa.', 'Cviček – a light, tart blend of red and white grapes.') }
    ],
    grapes: ['rebula', 'sauvignon', 'furmint', 'teran'],
    fact: l('U Mariboru raste najstarija loza na svijetu (Žametovka), stara više od 400 godina.', 'Maribor is home to the world’s oldest vine (Žametovka), more than 400 years old.')
  },
  {
    id: 'hu', name: l('Mađarska', 'Hungary'),
    intro: l('Zemlja s dugom vinskom poviješću i jednim od najslavnijih slatkih vina na svijetu – Tokajem.', 'A country with a long wine history and one of the world’s most famous sweet wines – Tokaji.'),
    styles: l('Slatki Tokaji Aszú, suhi Furmint, crna vina od Kékfrankosa (Frankovke) i kupaže.', 'Sweet Tokaji Aszú, dry Furmint, reds from Kékfrankos (Frankovka) and blends.'),
    regions: [
      { n: 'Tokaj', g: 'furmint', p: l('Furmint i Hárslevelű; Aszú se radi od bobica s plemenitom plijesni, a slatkoća se tradicionalno mjerila u „puttonyosima”.', 'Furmint and Hárslevelű; Aszú is made from noble-rot berries, and sweetness was traditionally measured in “puttonyos”.') },
      { n: 'Eger', g: 'frankovka', p: l('Egri Bikavér („Bikova krv”) – kupaža crnih sorti na bazi Kékfrankosa.', 'Egri Bikavér (“Bull’s Blood”) – a red blend based on Kékfrankos.') },
      { n: 'Villány', p: l('Najtopliji jug: puna crna vina od Cabernet Franca, Merlota i Kékfrankosa.', 'The warmest south: full reds from Cabernet Franc, Merlot and Kékfrankos.') }
    ],
    grapes: ['furmint', 'frankovka'],
    fact: l('Tokaj je 1737. omeđen kao jedno od prvih zaštićenih vinskih područja na svijetu.', 'Tokaj was demarcated in 1737 as one of the first protected wine regions in the world.')
  },
  {
    id: 'gr', name: l('Grčka', 'Greece'),
    intro: l('Jedna od najstarijih vinskih zemalja, s domaćim sortama koje rastu u vrlo vrućem i suhom podneblju.', 'One of the oldest wine countries, with native grapes that grow in a very hot, dry climate.'),
    styles: l('Svježa, mineralna bijela vina s otoka i strukturirana crna vina s kopna.', 'Fresh, mineral island whites and structured reds from the mainland.'),
    regions: [
      { n: 'Santorini', p: l('Assyrtiko na vulkanskom tlu, loza pletena u „košaru” zbog vjetra – vrlo svježe, slankasto bijelo.', 'Assyrtiko on volcanic soil, vines woven into a “basket” against the wind – very fresh, salty white.') },
      { n: 'Naoussa', p: l('Xinomavro – kiselo, taninsko crno, često uspoređivano s Nebbiolom.', 'Xinomavro – an acidic, tannic red often compared to Nebbiolo.') },
      { n: 'Nemea', p: l('Agiorgitiko – mekano crno s notom zrele trešnje.', 'Agiorgitiko – a soft red with ripe cherry notes.') }
    ],
    grapes: [],
    fact: l('Retsina je tradicionalno bijelo vino kojem se tijekom vrenja dodaje smola bora.', 'Retsina is a traditional white wine with pine resin added during fermentation.')
  },
  {
    id: 'us', name: l('SAD', 'USA'),
    intro: l('Četvrti proizvođač vina na svijetu; gotovo 90 % vina dolazi iz Kalifornije, a vino se ondje najčešće označava prema sorti.', 'The world’s fourth-largest wine producer; almost 90 % comes from California, and wine there is usually labelled by grape.'),
    styles: l('Zrela, voćna i puna vina, često s izraženim hrastom; sve više i svježijih stilova s hladnijih područja.', 'Ripe, fruity, full wines, often with noticeable oak; increasingly fresher styles from cooler areas.'),
    regions: [
      { n: 'Napa Valley', g: 'cabernet', p: l('Snažan, zreo Cabernet Sauvignon – najskuplja vina Amerike.', 'Powerful, ripe Cabernet Sauvignon – America’s most expensive wines.') },
      { n: 'Sonoma', g: 'pinotnoir', p: l('Hladnija obala: Pinot crni i Chardonnay, a u toplijim dolinama stari Zinfandel.', 'The cooler coast: Pinot Noir and Chardonnay, with old-vine Zinfandel in warmer valleys.') },
      { n: 'Oregon (Willamette Valley)', g: 'pinotnoir', p: l('Pinot crni u burgundskom stilu.', 'Pinot Noir in a Burgundian style.') },
      { n: 'Washington', g: 'merlot', p: l('Suha unutrašnjost: Merlot, Cabernet i Riesling.', 'The dry interior: Merlot, Cabernet and Riesling.') }
    ],
    grapes: ['cabernet', 'zinfandel', 'chardonnay', 'pinotnoir', 'merlot'],
    fact: l('Na „Pariškom kušanju” 1976. kalifornijska su vina na slijepoj degustaciji pobijedila francuska.', 'At the 1976 “Judgment of Paris”, Californian wines beat French ones in a blind tasting.')
  },
  {
    id: 'ar', name: l('Argentina', 'Argentina'),
    intro: l('Najveći južnoamerički proizvođač; vinogradi su u podnožju Anda, na velikim visinama.', 'South America’s largest producer; vineyards sit at the foot of the Andes, at high altitude.'),
    styles: l('Tamna, zrela, baršunasta crna vina (Malbec) i aromatični bijeli Torrontés.', 'Dark, ripe, velvety reds (Malbec) and aromatic white Torrontés.'),
    regions: [
      { n: 'Mendoza', g: 'malbec', p: l('Srce Malbeca: vinogradi na 700–1500 m, sunčani dani i hladne noći čuvaju svježinu.', 'The heart of Malbec: vineyards at 700–1500 m, sunny days and cold nights keep freshness.') },
      { n: 'Salta', p: l('Jedni od najviših vinograda na svijetu (preko 2000 m): cvjetni bijeli Torrontés.', 'Some of the highest vineyards in the world (over 2,000 m): floral white Torrontés.') },
      { n: 'Patagonija', g: 'pinotnoir', p: l('Hladni jug: Pinot crni i svježiji Malbec.', 'The cool south: Pinot Noir and fresher Malbec.') }
    ],
    grapes: ['malbec'],
    fact: l('Malbec potječe iz francuskog Cahorsa, ali je slavu stekao tek u Argentini.', 'Malbec comes from Cahors in France but found fame only in Argentina.')
  },
  {
    id: 'cl', name: l('Čile', 'Chile'),
    intro: l('Dugačka, uska zemlja između Anda i Pacifika; hladne struje iz oceana hlade obalne doline.', 'A long, narrow country between the Andes and the Pacific; cold ocean currents cool the coastal valleys.'),
    styles: l('Pouzdana, voćna vina dobre vrijednosti: Cabernet, Carménère, svježi Sauvignon Blanc.', 'Reliable, fruity, good-value wines: Cabernet, Carménère, fresh Sauvignon Blanc.'),
    regions: [
      { n: 'Maipo', g: 'cabernet', p: l('Klasični Cabernet Sauvignon s notom mente.', 'Classic Cabernet Sauvignon with a minty note.') },
      { n: 'Colchagua', p: l('Toplija dolina: Carménère i zrele crne kupaže.', 'A warmer valley: Carménère and ripe red blends.') },
      { n: 'Casablanca', g: 'sauvignon', p: l('Hladna dolina blizu oceana: Sauvignon Blanc i Chardonnay.', 'A cool valley near the ocean: Sauvignon Blanc and Chardonnay.') }
    ],
    grapes: ['cabernet', 'sauvignon', 'merlot'],
    fact: l('Carménère se u Čileu do 1994. smatrao Merlotom; u Bordeauxu je gotovo nestao nakon filoksere.', 'In Chile Carménère was taken for Merlot until 1994; in Bordeaux it nearly vanished after phylloxera.')
  },
  {
    id: 'au', name: l('Australija', 'Australia'),
    intro: l('Velik izvoznik s toplim, sunčanim podnebljem i nekim od najstarijih trsova na svijetu.', 'A big exporter with a warm, sunny climate and some of the oldest vines in the world.'),
    styles: l('Puni, voćni Shiraz, Cabernet, suhi Riesling i odležani Sémillon; boce su često zatvorene čepom na navoj.', 'Full, fruity Shiraz, Cabernet, dry Riesling and aged Sémillon; bottles are often sealed with screwcaps.'),
    regions: [
      { n: 'Barossa Valley', g: 'syrah', p: l('Snažan, zreo Shiraz, često od trsova starijih od 100 godina.', 'Powerful, ripe Shiraz, often from vines more than 100 years old.') },
      { n: 'Coonawarra', g: 'cabernet', p: l('Cabernet Sauvignon na crvenoj zemlji (terra rossa).', 'Cabernet Sauvignon on red soil (terra rossa).') },
      { n: 'Clare i Eden Valley', g: 'riesling', p: l('Suhi Riesling s notom limete.', 'Dry Riesling with a lime note.') },
      { n: 'Margaret River', p: l('Zapadna obala: elegantni Cabernet i Chardonnay.', 'The west coast: elegant Cabernet and Chardonnay.') }
    ],
    grapes: ['syrah', 'cabernet', 'riesling', 'chardonnay'],
    fact: l('Syrah se u Australiji zove Shiraz – isto grožđe, drugo ime i obično zreliji stil.', 'Syrah is called Shiraz in Australia – the same grape, a different name and usually a riper style.')
  },
  {
    id: 'nz', name: l('Novi Zeland', 'New Zealand'),
    intro: l('Hladni, sunčani otoci daleko na jugu; mala količina, ali vrlo prepoznatljiv stil.', 'Cool, sunny islands far to the south; small volumes but a very recognisable style.'),
    styles: l('Izrazito aromatičan Sauvignon Blanc i elegantni Pinot crni.', 'Intensely aromatic Sauvignon Blanc and elegant Pinot Noir.'),
    regions: [
      { n: 'Marlborough', g: 'sauvignon', p: l('Sauvignon Blanc s notama marakuje, ogrozda i svježe pokošene trave.', 'Sauvignon Blanc with notes of passion fruit, gooseberry and cut grass.') },
      { n: 'Central Otago', g: 'pinotnoir', p: l('Najjužnije vinogorje: Pinot crni.', 'The southernmost wine region: Pinot Noir.') },
      { n: 'Hawke’s Bay', p: l('Toplije: bordoške kupaže i Syrah.', 'Warmer: Bordeaux blends and Syrah.') }
    ],
    grapes: ['sauvignon', 'pinotnoir'],
    fact: l('Sauvignon Blanc iz Marlborougha osamdesetih je postao svjetski uzor tog stila.', 'Marlborough Sauvignon Blanc became the world’s benchmark for the style in the 1980s.')
  },
  {
    id: 'za', name: l('Južna Afrika', 'South Africa'),
    intro: l('Vinogradarstvo staro preko 350 godina na jugu kontinenta, gdje se susreću dva oceana.', 'More than 350 years of winegrowing at the tip of the continent, where two oceans meet.'),
    styles: l('Chenin Blanc (često od starih trsova), Cabernet i kupaže te domaći Pinotage.', 'Chenin Blanc (often from old vines), Cabernet and blends, and native Pinotage.'),
    regions: [
      { n: 'Stellenbosch', g: 'cabernet', p: l('Cabernet Sauvignon i bordoške kupaže.', 'Cabernet Sauvignon and Bordeaux blends.') },
      { n: 'Swartland', g: 'chenin', p: l('Stari trsovi Chenin Blanca i kupaže Rhône sorti.', 'Old-vine Chenin Blanc and Rhône-variety blends.') },
      { n: 'Constantia', p: l('Povijesno slatko vino Vin de Constance.', 'The historic sweet wine Vin de Constance.') }
    ],
    grapes: ['chenin', 'cabernet'],
    fact: l('Pinotage je stvoren 1925. križanjem Pinota crnog i Cinsaulta.', 'Pinotage was created in 1925 by crossing Pinot Noir with Cinsault.')
  }
];

export const GRAPES: Grape[] = [
  // ——— svjetske bijele ———
  { id: 'chardonnay', name: 'Chardonnay', colour: 'b', origin: l('Burgundija, Francuska', 'Burgundy, France'), where: l('Posvuda: Burgundija i Chablis, Champagne, Kalifornija, Australija; kod nas u Slavoniji i Istri.', 'Everywhere: Burgundy and Chablis, Champagne, California, Australia; in Croatia in Slavonia and Istria.'), style: l('Sama po sebi neutralna, pa jako odražava podneblje i vinara: u hladnom području zelena jabuka, limun i mineralnost (Chablis); u toplom zrelo i tropsko voće; uz bačvu vanilija, maslac i tost.', 'Neutral in itself, so it strongly reflects climate and winemaker: green apple, lemon and minerality in cool areas (Chablis); ripe and tropical fruit in warm ones; vanilla, butter and toast with oak.'), clue: l('Neutralna sorta: u Chablisu jabuka i limun, s bačvom vanilija i maslac.', 'A neutral grape: apple and lemon in Chablis, vanilla and butter with oak.'), fact: l('Jedna od tri glavne sorte Champagnea.', 'One of the three main grapes of Champagne.') },
  { id: 'sauvignon', name: 'Sauvignon Blanc', colour: 'b', also: [{ n: 'Sauvignon', w: l('Hrvatska i Slovenija', 'Croatia and Slovenia') }], origin: l('Dolina Loire i Bordeaux', 'Loire Valley and Bordeaux'), where: l('Loire (Sancerre), Bordeaux, Novi Zeland (Marlborough), Čile, Štajerska; kod nas Slavonija i Plešivica.', 'Loire (Sancerre), Bordeaux, New Zealand (Marlborough), Chile, Styria; in Croatia Slavonia and Plešivica.'), style: l('Vrlo aromatična i svježa: pokošena trava, zelena paprika, ogrozd, bazga, a u toplijim krajevima marakuja.', 'Very aromatic and fresh: cut grass, green pepper, gooseberry, elderflower, and passion fruit in warmer places.'), clue: l('Pokošena trava, ogrozd i marakuja; uzor stila je Marlborough.', 'Cut grass, gooseberry and passion fruit; Marlborough set the style.') },
  { id: 'riesling', name: 'Riesling', colour: 'b', also: [{ n: 'Rajnski rizling', w: l('Hrvatska', 'Croatia') }], origin: l('Njemačka (Rajna)', 'Germany (Rhine)'), where: l('Njemačka (Mosel), Alsace, Austrija, Australija; kod nas Plešivica i Slavonija.', 'Germany (Mosel), Alsace, Austria, Australia; in Croatia Plešivica and Slavonia.'), style: l('Vrlo visoka kiselost, limeta, breskva i cvijeće; od suhog do vrlo slatkog; starenjem razvija notu petroleja.', 'Very high acidity, lime, peach and flowers; from dry to very sweet; develops a petrol note with age.'), clue: l('Visoka kiselost, limeta i breskva, starenjem nota petroleja.', 'High acidity, lime and peach, a petrol note with age.'), fact: l('Nije u srodstvu s Graševinom (Welschriesling), unatoč imenu.', 'Despite the name, it is not related to Graševina (Welschriesling).') },
  { id: 'pinotgris', name: 'Pinot sivi', colour: 'b', also: [{ n: 'Pinot Grigio', w: l('Italija', 'Italy') }, { n: 'Pinot Gris', w: l('Francuska', 'France') }], origin: l('Burgundija (mutacija Pinota crnog)', 'Burgundy (a mutation of Pinot Noir)'), where: l('Sjeverna Italija, Alsace, Njemačka, Oregon; kod nas kontinent i Istra.', 'Northern Italy, Alsace, Germany, Oregon; in Croatia inland and Istria.'), style: l('U Italiji (Grigio) lagan i neutralan, u Alsaceu (Gris) pun, s notom kruške, meda i začina.', 'Light and neutral in Italy (Grigio), full with pear, honey and spice in Alsace (Gris).'), clue: l('Bobice su ružičasto-sive; u Italiji lagano, u Alsaceu puno vino.', 'Pinkish-grey berries; light wine in Italy, full in Alsace.') },
  { id: 'gewurz', name: 'Traminac mirisavi', colour: 'b', also: [{ n: 'Gewürztraminer', w: l('Alsace i Njemačka', 'Alsace and Germany') }], origin: l('Južni Tirol / srednja Europa', 'South Tyrol / central Europe'), where: l('Alsace, Njemačka, Austrija; kod nas Ilok i Slavonija.', 'Alsace, Germany, Austria; in Croatia Ilok and Slavonia.'), style: l('Izrazito mirisan: liči, ruža, ružičasti grejp, začini; puno tijelo, nižu kiselost, često blago slatko.', 'Intensely fragrant: lychee, rose, pink grapefruit, spice; full body, lower acidity, often off-dry.'), clue: l('Liči i ruža – najmirisnija bijela sorta.', 'Lychee and rose – the most fragrant white grape.'), fact: l('Iločki traminac je navodno služen na krunidbi kraljice Elizabete II. 1953.', 'Ilok Traminer was reportedly served at the coronation of Queen Elizabeth II in 1953.') },
  { id: 'chenin', name: 'Chenin Blanc', colour: 'b', origin: l('Dolina Loire', 'Loire Valley'), where: l('Loire (Vouvray, Savennières), Južna Afrika.', 'Loire (Vouvray, Savennières), South Africa.'), style: l('Visoka kiselost, jabuka, dunja, med; radi se suh, slatki i pjenušav.', 'High acidity, apple, quince, honey; made dry, sweet and sparkling.'), clue: l('Dunja, jabuka i med uz visoku kiselost; Vouvray i Južna Afrika.', 'Quince, apple and honey with high acidity; Vouvray and South Africa.') },
  { id: 'albarino', name: 'Albariño', colour: 'b', also: [{ n: 'Alvarinho', w: l('Portugal', 'Portugal') }], origin: l('Galicija (Španjolska) / sjeverni Portugal', 'Galicia (Spain) / northern Portugal'), where: l('Rías Baixas, Vinho Verde.', 'Rías Baixas, Vinho Verde.'), style: l('Svježe, s notom breskve, citrusa i slane morske note.', 'Fresh, with peach, citrus and a salty sea note.'), clue: l('Breskva i sol s atlantske obale Galicije.', 'Peach and salt from the Atlantic coast of Galicia.') },
  { id: 'gruner', name: 'Grüner Veltliner', colour: 'b', also: [{ n: 'Zeleni veltlinac', w: l('Hrvatska', 'Croatia') }], origin: l('Austrija', 'Austria'), where: l('Austrija (Wachau, Kamptal, Weinviertel), Češka, Slovačka.', 'Austria (Wachau, Kamptal, Weinviertel), Czechia, Slovakia.'), style: l('Svježe, zelena jabuka, citrusi i prepoznatljiva nota bijelog papra.', 'Fresh, green apple, citrus and a signature white-pepper note.'), clue: l('Nota bijelog papra; najvažnija sorta Austrije.', 'A white-pepper note; Austria’s most important grape.') },
  { id: 'muskat', name: 'Muškat', colour: 'b', also: [{ n: 'Moscato', w: l('Italija', 'Italy') }, { n: 'Muscat', w: l('Francuska', 'France') }], origin: l('Jedna od najstarijih obitelji sorti (Sredozemlje)', 'One of the oldest grape families (Mediterranean)'), where: l('Italija (Moscato d’Asti), Francuska, Grčka; kod nas Muškat momjanski (Istra) i Muškat žuti.', 'Italy (Moscato d’Asti), France, Greece; in Croatia Muškat momjanski (Istria) and Muškat žuti.'), style: l('Jedino vino koje miriši točno na svježe grožđe; uz to naranča, cvijeće; često slatko.', 'The only wine that smells exactly of fresh grapes; also orange and flowers; often sweet.'), clue: l('Miriše točno na svježe grožđe.', 'Smells exactly like fresh grapes.') },
  // ——— svjetske crne ———
  { id: 'cabernet', name: 'Cabernet Sauvignon', colour: 'c', origin: l('Bordeaux (križanac Cabernet Franca i Sauvignon Blanca)', 'Bordeaux (a cross of Cabernet Franc and Sauvignon Blanc)'), where: l('Bordeaux (lijeva obala), Napa, Čile, Australija; kod nas uglavnom u kupažama.', 'Bordeaux (Left Bank), Napa, Chile, Australia; in Croatia mostly in blends.'), style: l('Tamno, puno, visoki tanini: crni ribiz, cedar, olovka, metvica; dugo odležava.', 'Dark, full, high tannin: blackcurrant, cedar, pencil, mint; ages for a long time.'), clue: l('Crni ribiz i cedar, visoki tanini; „kralj” crnih sorti.', 'Blackcurrant and cedar, high tannin; the “king” of red grapes.') },
  { id: 'merlot', name: 'Merlot', colour: 'c', origin: l('Bordeaux', 'Bordeaux'), where: l('Bordeaux (desna obala – Pomerol, Saint-Émilion), Italija, Čile, Washington; kod nas Istra i Dalmacija.', 'Bordeaux (Right Bank – Pomerol, Saint-Émilion), Italy, Chile, Washington; in Croatia Istria and Dalmatia.'), style: l('Mekan i okrugao: šljiva, trešnja, čokolada; mekši tanini od Cabernet Sauvignona.', 'Soft and round: plum, cherry, chocolate; softer tannins than Cabernet Sauvignon.'), clue: l('Šljiva i mekani tanini; glavna sorta Pomerola.', 'Plum and soft tannins; the main grape of Pomerol.') },
  { id: 'pinotnoir', name: 'Pinot crni', colour: 'c', also: [{ n: 'Pinot Noir', w: l('Francuska', 'France') }, { n: 'Spätburgunder', w: l('Njemačka', 'Germany') }], origin: l('Burgundija', 'Burgundy'), where: l('Burgundija, Champagne, Njemačka, Oregon, Novi Zeland; kod nas Plešivica i Slavonija.', 'Burgundy, Champagne, Germany, Oregon, New Zealand; in Croatia Plešivica and Slavonia.'), style: l('Svijetle boje, lagan do srednji: crvena trešnja, jagoda, šumsko tlo; nježni tanini, visoka kiselost.', 'Pale, light to medium: red cherry, strawberry, forest floor; gentle tannins, high acidity.'), clue: l('Svijetla boja, jagoda i šumsko tlo; zahtjevna sorta tanke kožice.', 'Pale colour, strawberry and forest floor; a demanding, thin-skinned grape.') },
  { id: 'syrah', name: 'Syrah', colour: 'c', also: [{ n: 'Shiraz', w: l('Australija', 'Australia') }], origin: l('Sjeverna dolina Rhône', 'Northern Rhône'), where: l('Rhône, Australija (Barossa), Južna Afrika; kod nas u Dalmaciji i Istri.', 'Rhône, Australia (Barossa), South Africa; in Croatia in Dalmatia and Istria.'), style: l('Tamno, puno: kupina, crni papar, dimljeno meso; u Australiji zrelije i slađe voće.', 'Dark, full: blackberry, black pepper, smoked meat; riper, sweeter fruit in Australia.'), clue: l('Crni papar i kupina; u Australiji zove se drukčije.', 'Black pepper and blackberry; called something else in Australia.') },
  { id: 'grenache', name: 'Grenache', colour: 'c', also: [{ n: 'Garnacha', w: l('Španjolska', 'Spain') }], origin: l('Španjolska (Aragon)', 'Spain (Aragon)'), where: l('Južni Rhône (Châteauneuf-du-Pape), Priorat, Provansa (rosé), Sardinija.', 'Southern Rhône (Châteauneuf-du-Pape), Priorat, Provence (rosé), Sardinia.'), style: l('Crveno voće, malina, začini; visok alkohol, mekani tanini; česta u rosé vinima.', 'Red fruit, raspberry, spice; high alcohol, soft tannins; common in rosé.'), clue: l('Malina i visok alkohol; temelj Châteauneuf-du-Papea.', 'Raspberry and high alcohol; the backbone of Châteauneuf-du-Pape.') },
  { id: 'tempranillo', name: 'Tempranillo', colour: 'c', also: [{ n: 'Tinto Fino', w: l('Ribera del Duero', 'Ribera del Duero') }], origin: l('Španjolska', 'Spain'), where: l('Rioja, Ribera del Duero, Portugal (Tinta Roriz).', 'Rioja, Ribera del Duero, Portugal (Tinta Roriz).'), style: l('Trešnja, šljiva, koža i duhan; uz američki hrast vanilija i kokos.', 'Cherry, plum, leather and tobacco; vanilla and coconut with American oak.'), clue: l('Glavna sorta Rioje; uz bačvu vanilija i kokos.', 'The main grape of Rioja; vanilla and coconut from oak.') },
  { id: 'nebbiolo', name: 'Nebbiolo', colour: 'c', origin: l('Pijemont, Italija', 'Piedmont, Italy'), where: l('Barolo, Barbaresco.', 'Barolo, Barbaresco.'), style: l('Svijetle boje, ali vrlo visoki tanini i kiselost: ruža, katran, trešnja; desetljećima odležava.', 'Pale, yet very high tannin and acidity: rose, tar, cherry; ages for decades.'), clue: l('„Katran i ruže”, svijetla boja, a vrlo taninsko.', '“Tar and roses”, pale colour yet very tannic.') },
  { id: 'sangiovese', name: 'Sangiovese', colour: 'c', origin: l('Toskana, Italija', 'Tuscany, Italy'), where: l('Chianti, Brunello di Montalcino, Vino Nobile di Montepulciano.', 'Chianti, Brunello di Montalcino, Vino Nobile di Montepulciano.'), style: l('Visoka kiselost, višnja, list rajčice, sušeno bilje.', 'High acidity, sour cherry, tomato leaf, dried herbs.'), clue: l('Višnja i list rajčice; glavna sorta Chiantija.', 'Sour cherry and tomato leaf; the main grape of Chianti.') },
  { id: 'malbec', name: 'Malbec', colour: 'c', origin: l('Cahors, Francuska', 'Cahors, France'), where: l('Argentina (Mendoza), Cahors.', 'Argentina (Mendoza), Cahors.'), style: l('Vrlo tamno: kupina, šljiva, ljubičica; baršunasti tanini.', 'Very dark: blackberry, plum, violet; velvety tannins.'), clue: l('Ljubičica i šljiva; zaštitni znak Argentine.', 'Violet and plum; Argentina’s signature grape.') },
  { id: 'zinfandel', name: 'Crljenak kaštelanski', colour: 'c', also: [{ n: 'Zinfandel', w: l('Kalifornija', 'California') }, { n: 'Primitivo', w: l('Apulija, Italija', 'Apulia, Italy') }, { n: 'Tribidrag', w: l('staro hrvatsko ime', 'old Croatian name') }], origin: l('Dalmacija, Hrvatska', 'Dalmatia, Croatia'), where: l('Kalifornija, Apulija, Dalmacija (Kaštela).', 'California, Apulia, Dalmatia (Kaštela).'), style: l('Zrelo, „džemasto” crno voće, začini, visok alkohol.', 'Ripe, jammy dark fruit, spice, high alcohol.'), clue: l('U Kaliforniji Zinfandel, u Apuliji Primitivo – podrijetlom iz Kaštela.', 'Zinfandel in California, Primitivo in Apulia – originally from Kaštela.'), fact: l('Jedan od roditelja Plavca malog.', 'One of the parents of Plavac mali.') },
  // ——— hrvatske i regionalne ———
  { id: 'grasevina', name: 'Graševina', colour: 'b', also: [{ n: 'Welschriesling', w: l('Austrija', 'Austria') }, { n: 'Laški rizling', w: l('Slovenija', 'Slovenia') }, { n: 'Olaszrizling', w: l('Mađarska', 'Hungary') }], origin: l('Srednja Europa', 'Central Europe'), where: l('Slavonija i Podunavlje (Kutjevo, Ilok, Erdut), cijela kontinentalna Hrvatska; Austrija, Slovenija, Mađarska.', 'Slavonia and the Danube (Kutjevo, Ilok, Erdut), all of continental Croatia; Austria, Slovenia, Hungary.'), style: l('Svježa, zelena jabuka, cvijeće, blago gorkasti završetak; od laganog svakodnevnog do slatkih predikatnih vina.', 'Fresh, green apple, flowers, a lightly bitter finish; from light everyday wine to sweet late-harvest wines.'), clue: l('Najsađenija sorta u Hrvatskoj; zelena jabuka i gorkasti završetak.', 'Croatia’s most planted grape; green apple and a bitter finish.'), fact: l('Najraširenija je sorta u Hrvatskoj.', 'It is the most widely planted grape in Croatia.') },
  { id: 'malvazija', name: 'Malvazija istarska', colour: 'b', origin: l('Istra', 'Istria'), where: l('Istra (hrvatska, slovenska i talijanska).', 'Istria (Croatian, Slovenian and Italian).'), style: l('Svježa: bagrem, marelica, kruška, blaga gorčina badema na kraju; radi se i macerirana na kožicama i u bačvi.', 'Fresh: acacia, apricot, pear, a gentle bitter-almond finish; also made skin-macerated and in oak.'), clue: l('Bagrem i gorki badem; glavna bijela sorta Istre.', 'Acacia and bitter almond; Istria’s main white grape.') },
  { id: 'posip', name: 'Pošip', colour: 'b', origin: l('Korčula (Smokvica, Čara)', 'Korčula (Smokvica, Čara)'), where: l('Korčula, Pelješac, srednja Dalmacija.', 'Korčula, Pelješac, central Dalmatia.'), style: l('Puno, zrelo bijelo: suho voće, marelica, badem, mediteransko bilje.', 'A full, ripe white: dried fruit, apricot, almond, Mediterranean herbs.'), clue: l('Puna bijela sorta s Korčule (Čara, Smokvica).', 'A full white grape from Korčula (Čara, Smokvica).'), fact: l('Prvo hrvatsko bijelo vino sa zaštićenim podrijetlom (1967.).', 'The first Croatian white wine with protected origin (1967).') },
  { id: 'grk', name: 'Grk', colour: 'b', origin: l('Lumbarda na Korčuli', 'Lumbarda on Korčula'), where: l('Gotovo samo Lumbarda (pjeskovito tlo).', 'Almost only Lumbarda (sandy soil).'), style: l('Puno, suho, blago gorkasto, mediteransko bilje.', 'Full, dry, lightly bitter, Mediterranean herbs.'), clue: l('Iz Lumbarde; cvijet je samo ženski pa treba oprašivača.', 'From Lumbarda; its flower is only female, so it needs a pollinator.'), fact: l('Ima samo ženske cvjetove pa se sadi uz Plavac mali koji ga oprašuje.', 'It has only female flowers, so it is planted with Plavac mali for pollination.') },
  { id: 'zlahtina', name: 'Žlahtina', colour: 'b', origin: l('Otok Krk', 'Island of Krk'), where: l('Krk (Vrbnik), Kvarner.', 'Krk (Vrbnik), Kvarner.'), style: l('Lagano, svježe, blago cvjetno bijelo vino niže alkoholne jakosti.', 'A light, fresh, gently floral white with lower alcohol.'), clue: l('Lagano bijelo s otoka Krka (Vrbnik).', 'A light white from the island of Krk (Vrbnik).') },
  { id: 'debit', name: 'Debit', colour: 'b', origin: l('Sjeverna Dalmacija', 'Northern Dalmatia'), where: l('Šibensko zaleđe, Skradin, Drniš.', 'The Šibenik hinterland, Skradin, Drniš.'), style: l('Svježe, lagano, citrusno bijelo vino.', 'A fresh, light, citrusy white.'), clue: l('Svježa bijela sorta šibenskog kraja.', 'A fresh white grape from the Šibenik area.') },
  { id: 'marastina', name: 'Maraština', colour: 'b', also: [{ n: 'Rukatac', w: l('južna Dalmacija', 'southern Dalmatia') }, { n: 'Malvasia Bianca Lunga', w: l('Italija', 'Italy') }], origin: l('Dalmacija', 'Dalmatia'), where: l('Cijela Dalmacija, osobito sjeverna i otoci.', 'All of Dalmatia, especially the north and the islands.'), style: l('Puno, zrelo, cvjetno-voćno bijelo vino umjerene kiselosti.', 'A full, ripe, floral and fruity white with moderate acidity.'), clue: l('Na jugu Dalmacije zovu je Rukatac.', 'In southern Dalmatia it is called Rukatac.') },
  { id: 'skrlet', name: 'Škrlet', colour: 'b', origin: l('Moslavina', 'Moslavina'), where: l('Moslavina (Kutina, Voloder).', 'Moslavina (Kutina, Voloder).'), style: l('Lagano, svježe, nisko alkoholno bijelo s notom zelene jabuke.', 'A light, fresh, low-alcohol white with a green-apple note.'), clue: l('Lagano bijelo iz Moslavine, ime po crvenim točkicama na bobicama.', 'A light white from Moslavina, named after the red spots on its berries.') },
  { id: 'furmint', name: 'Furmint', colour: 'b', also: [{ n: 'Pušipel', w: l('Međimurje', 'Međimurje') }, { n: 'Šipon', w: l('Slovenija', 'Slovenia') }], origin: l('Tokaj, Mađarska', 'Tokaj, Hungary'), where: l('Tokaj, Slovenija, Međimurje.', 'Tokaj, Slovenia, Međimurje.'), style: l('Visoka kiselost, jabuka, dunja, dim; i suho i plemenito slatko (Tokaji Aszú).', 'High acidity, apple, quince, smoke; both dry and nobly sweet (Tokaji Aszú).'), clue: l('Glavna sorta Tokaja; u Međimurju Pušipel.', 'The main grape of Tokaj; called Pušipel in Međimurje.') },
  { id: 'rebula', name: 'Rebula', colour: 'b', also: [{ n: 'Ribolla Gialla', w: l('Italija (Friuli)', 'Italy (Friuli)') }], origin: l('Goriška Brda / Friuli', 'Goriška Brda / Friuli'), where: l('Goriška Brda, Collio.', 'Goriška Brda, Collio.'), style: l('Svježa, citrusna; često macerirana – „narančasto” vino.', 'Fresh, citrusy; often skin-macerated – “orange” wine.'), clue: l('Bijela sorta Brda, često kao narančasto vino.', 'The white grape of Brda, often made as orange wine.') },
  { id: 'plavac', name: 'Plavac mali', colour: 'c', origin: l('Dalmacija (križanac Crljenka kaštelanskog i Dobričića)', 'Dalmatia (a cross of Crljenak kaštelanski and Dobričić)'), where: l('Pelješac (Dingač, Postup), Hvar, Brač, Korčula, Makarsko primorje.', 'Pelješac (Dingač, Postup), Hvar, Brač, Korčula, the Makarska coast.'), style: l('Puno, tamno, visokog alkohola: zrela višnja, rogač, suha smokva, začini; čvrsti tanini.', 'Full, dark, high in alcohol: ripe sour cherry, carob, dried fig, spice; firm tannins.'), clue: l('Dingač i Postup; rogač i suha smokva.', 'Dingač and Postup; carob and dried fig.'), fact: l('Dingač je 1961. postao prvo zaštićeno vinogorje u Hrvatskoj.', 'Dingač became Croatia’s first protected wine site in 1961.') },
  { id: 'teran', name: 'Teran', colour: 'c', also: [{ n: 'Terrano', w: l('Italija i Slovenija', 'Italy and Slovenia') }], origin: l('Istra i Kras', 'Istria and the Karst'), where: l('Istra, Kras.', 'Istria, the Karst.'), style: l('Duboke boje, visoke kiselosti: crveno i šumsko voće, divlje bilje.', 'Deep colour, high acidity: red and forest fruit, wild herbs.'), clue: l('Istarska crna sorta vrlo visoke kiselosti.', 'Istria’s red grape with very high acidity.') },
  { id: 'babic', name: 'Babić', colour: 'c', origin: l('Primošten i šibensko područje', 'Primošten and the Šibenik area'), where: l('Primošten, Šibenik.', 'Primošten, Šibenik.'), style: l('Srednje puno, tamno voće, mediteransko bilje, mekši tanini od Plavca.', 'Medium-bodied, dark fruit, Mediterranean herbs, softer tannins than Plavac.'), clue: l('Crna sorta s kamenih terasa Primoštena.', 'A red grape from the stone terraces of Primošten.') },
  { id: 'frankovka', name: 'Frankovka', colour: 'c', also: [{ n: 'Blaufränkisch', w: l('Austrija', 'Austria') }, { n: 'Kékfrankos', w: l('Mađarska', 'Hungary') }], origin: l('Srednja Europa', 'Central Europe'), where: l('Slavonija, Podunavlje; Burgenland (Austrija), Mađarska.', 'Slavonia, the Danube; Burgenland (Austria), Hungary.'), style: l('Svježe crno: kupina, trešnja, papar; živahna kiselost.', 'A fresh red: blackberry, cherry, pepper; lively acidity.'), clue: l('U Austriji Blaufränkisch, u Mađarskoj Kékfrankos.', 'Blaufränkisch in Austria, Kékfrankos in Hungary.') },
  { id: 'corvina', name: 'Corvina', colour: 'c', origin: l('Veneto, Italija', 'Veneto, Italy'), where: l('Valpolicella i Amarone.', 'Valpolicella and Amarone.'), style: l('Višnja, badem; za Amarone se grožđe suši mjesecima pa je vino puno i jako.', 'Sour cherry, almond; for Amarone the grapes are dried for months, so the wine is full and strong.'), clue: l('Glavna sorta Amaronea, od prosušenog grožđa.', 'The main grape of Amarone, made from dried grapes.') }
];

export const GRAPE_BY_ID: Record<string, Grape> = Object.fromEntries(GRAPES.map((g) => [g.id, g]));
