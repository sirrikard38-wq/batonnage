// Baza činjenica za dnevni kviz: vinska područja (apelacije) i sorte, u sažetom zapisu – jedan red, jedna
// činjenica. Pitanja se iz nje slažu u logic/quizBank.ts (država, šire područje, glavna sorta, vrsta vina,
// boja i podrijetlo sorte, druga imena). Samo provjerene, opće poznate činjenice; gdje stručnjaci nisu složni
// (npr. podrijetlo sorte), polje je prazno pa se to pitanje ne postavlja.

/** Države: oznaka → [hrvatski, engleski]. */
export const LAND: Record<string, [string, string]> = {
  FR: ['Francuska', 'France'], IT: ['Italija', 'Italy'], ES: ['Španjolska', 'Spain'], PT: ['Portugal', 'Portugal'],
  DE: ['Njemačka', 'Germany'], AT: ['Austrija', 'Austria'], HU: ['Mađarska', 'Hungary'], GR: ['Grčka', 'Greece'],
  HR: ['Hrvatska', 'Croatia'], SI: ['Slovenija', 'Slovenia'], CH: ['Švicarska', 'Switzerland'], GE: ['Gruzija', 'Georgia'],
  US: ['SAD', 'USA'], CA: ['Kanada', 'Canada'], AR: ['Argentina', 'Argentina'], CL: ['Čile', 'Chile'], UY: ['Urugvaj', 'Uruguay'],
  BR: ['Brazil', 'Brazil'], MX: ['Meksiko', 'Mexico'], AU: ['Australija', 'Australia'], NZ: ['Novi Zeland', 'New Zealand'],
  ZA: ['Južnoafrička Republika', 'South Africa'], RO: ['Rumunjska', 'Romania'], BG: ['Bugarska', 'Bulgaria'], RS: ['Srbija', 'Serbia'],
  MK: ['Sjeverna Makedonija', 'North Macedonia'], ME: ['Crna Gora', 'Montenegro'], BA: ['Bosna i Hercegovina', 'Bosnia and Herzegovina'],
  LB: ['Libanon', 'Lebanon'], GB: ['Engleska', 'England'], CY: ['Cipar', 'Cyprus'], TR: ['Turska', 'Turkey'], CZ: ['Češka', 'Czechia'],
  JP: ['Japan', 'Japan'], CN: ['Kina', 'China'], MD: ['Moldavija', 'Moldova'], SK: ['Slovačka', 'Slovakia'],
};

/** Šira vinska područja (pokrajine, regije, savezne države): oznaka → [hrvatski, engleski]. */
export const AREA: Record<string, [string, string]> = {
  bdx: ['Bordeaux', 'Bordeaux'], bou: ['Burgundija', 'Burgundy'], bea: ['Beaujolais', 'Beaujolais'], rho: ['Dolina Rhône', 'Rhône Valley'],
  loi: ['Dolina Loire', 'Loire Valley'], cha: ['Champagne', 'Champagne'], pro: ['Provansa', 'Provence'], lan: ['Languedoc-Roussillon', 'Languedoc-Roussillon'],
  swf: ['Jugozapadna Francuska', 'South West France'], jur: ['Jura', 'Jura'], cor: ['Korzika', 'Corsica'],
  pie: ['Pijemont', 'Piedmont'], tos: ['Toskana', 'Tuscany'], ven: ['Veneto', 'Veneto'], fvg: ['Furlanija-Julijska krajina', 'Friuli-Venezia Giulia'],
  taa: ['Trentino-Alto Adige', 'Trentino-Alto Adige'], lom: ['Lombardija', 'Lombardy'], emr: ['Emilia-Romagna', 'Emilia-Romagna'], mar: ['Marche', 'Marche'],
  umb: ['Umbrija', 'Umbria'], laz: ['Lazio', 'Lazio'], abr: ['Abruzzo', 'Abruzzo'], cam: ['Kampanija', 'Campania'], pug: ['Apulija', 'Puglia'],
  cal: ['Kalabrija', 'Calabria'], sic: ['Sicilija', 'Sicily'], sar: ['Sardinija', 'Sardinia'], lig: ['Ligurija', 'Liguria'],
  cyl: ['Kastilja i León', 'Castilla y León'], gal: ['Galicija', 'Galicia'], cat: ['Katalonija', 'Catalonia'], and: ['Andaluzija', 'Andalusia'],
  ara: ['Aragonija', 'Aragon'], mur: ['Murcia', 'Murcia'], val: ['Valencija', 'Valencia'], clm: ['Kastilja-La Mancha', 'Castilla-La Mancha'],
  mos: ['Mosel', 'Mosel'], rhg: ['Rheingau', 'Rheingau'], pfa: ['Pfalz', 'Pfalz'], rhh: ['Rheinhessen', 'Rheinhessen'], fra: ['Franken', 'Franken'],
  noe: ['Donja Austrija', 'Lower Austria'], bur: ['Gradišće (Burgenland)', 'Burgenland'], ste: ['Štajerska', 'Styria'],
  ca: ['Kalifornija', 'California'], or: ['Oregon', 'Oregon'], wa: ['Washington', 'Washington'], ny: ['New York', 'New York'],
  sa: ['Južna Australija', 'South Australia'], vic: ['Victoria', 'Victoria'], nsw: ['Novi Južni Wales', 'New South Wales'], waa: ['Zapadna Australija', 'Western Australia'],
  nth: ['Sjeverni otok', 'North Island'], sth: ['Južni otok', 'South Island'], men: ['Mendoza', 'Mendoza'],
  sla: ['Slavonija i hrvatsko Podunavlje', 'Slavonia and the Croatian Danube'], brg: ['Središnja bregovita Hrvatska', 'Croatian Uplands'],
  ist: ['Hrvatska Istra i Kvarner', 'Croatian Istria and Kvarner'], dal: ['Dalmacija', 'Dalmatia'],
  pri: ['Primorska', 'Primorska'], pod: ['Podravje', 'Podravje'], pos: ['Posavje', 'Posavje'],
};
/** Šira područja koja se zbog bliskosti ne nude kao pogrešan odgovor jedno uz drugo. */
export const AREA_NEAR: Record<string, string[]> = { bea: ['bou'], bou: ['bea'] };

/**
 * Vinska područja: naziv | država | šire područje | glavna sorta | vrsta vina po kojoj je najpoznatije | sorte
 * koje se uz glavnu ne nude kao pogrešan odgovor. Vrsta: c crno, b bijelo, r rosé, p pjenušavo, s slatko,
 * f pojačano. Zvjezdica ispred naziva: bez pitanja o državi (hrvatska vinogorja, njemačka sela).
 * Naziv „hr~en” kad se u engleskom piše drugačije.
 */
export const PODRUCJA = `
Haut-Médoc|FR|bdx|Cabernet Sauvignon|c|Merlot,Cabernet Franc
Saint-Estèphe|FR|bdx|Cabernet Sauvignon|c|Merlot,Cabernet Franc
Pauillac|FR|bdx|Cabernet Sauvignon|c|Merlot,Cabernet Franc
Saint-Julien|FR|bdx|Cabernet Sauvignon|c|Merlot,Cabernet Franc
Margaux|FR|bdx|Cabernet Sauvignon|c|Merlot,Cabernet Franc
Pessac-Léognan|FR|bdx|||
Graves|FR|bdx|||
Sauternes|FR|bdx|Sémillon|s|Sauvignon Blanc,Muscadelle
Barsac|FR|bdx|Sémillon|s|Sauvignon Blanc,Muscadelle
Saint-Émilion|FR|bdx|Merlot|c|Cabernet Franc,Cabernet Sauvignon
Pomerol|FR|bdx|Merlot|c|Cabernet Franc,Cabernet Sauvignon
Fronsac|FR|bdx|Merlot|c|Cabernet Franc,Cabernet Sauvignon
Entre-Deux-Mers|FR|bdx||b|
Chablis|FR|bou|Chardonnay|b|
Gevrey-Chambertin|FR|bou|Pinot crni|c|
Chambolle-Musigny|FR|bou|Pinot crni|c|
Vosne-Romanée|FR|bou|Pinot crni|c|
Nuits-Saint-Georges|FR|bou|Pinot crni|c|
Beaune|FR|bou|Pinot crni||Chardonnay
Pommard|FR|bou|Pinot crni|c|
Volnay|FR|bou|Pinot crni|c|
Meursault|FR|bou|Chardonnay|b|
Puligny-Montrachet|FR|bou|Chardonnay|b|
Chassagne-Montrachet|FR|bou|Chardonnay||Pinot crni
Mercurey|FR|bou|Pinot crni|c|Chardonnay
Pouilly-Fuissé|FR|bou|Chardonnay|b|
Mâcon|FR|bou|Chardonnay|b|Gamay,Pinot crni
Bouzeron|FR|bou|Aligoté|b|
Saint-Bris|FR|bou|Sauvignon Blanc|b|
Morgon|FR|bea|Gamay|c|
Fleurie|FR|bea|Gamay|c|
Moulin-à-Vent|FR|bea|Gamay|c|
Brouilly|FR|bea|Gamay|c|
Côte-Rôtie|FR|rho|Syrah|c|Viognier
Condrieu|FR|rho|Viognier|b|
Hermitage|FR|rho|Syrah|c|Marsanne,Roussanne
Crozes-Hermitage|FR|rho|Syrah|c|Marsanne,Roussanne
Cornas|FR|rho|Syrah|c|
Saint-Joseph|FR|rho|Syrah|c|Marsanne,Roussanne
Châteauneuf-du-Pape|FR|rho|Grenache|c|Syrah,Mourvèdre,Cinsault
Gigondas|FR|rho|Grenache|c|Syrah,Mourvèdre,Cinsault
Vacqueyras|FR|rho|Grenache|c|Syrah,Mourvèdre,Cinsault
Tavel|FR|rho|Grenache|r|Cinsault,Syrah,Mourvèdre
Muscadet|FR|loi|Melon de Bourgogne|b|
Savennières|FR|loi|Chenin Blanc|b|
Coteaux du Layon|FR|loi|Chenin Blanc|s|
Saumur-Champigny|FR|loi|Cabernet Franc|c|
Chinon|FR|loi|Cabernet Franc|c|Chenin Blanc
Bourgueil|FR|loi|Cabernet Franc|c|
Vouvray|FR|loi|Chenin Blanc||
Sancerre|FR|loi|Sauvignon Blanc|b|Pinot crni
Pouilly-Fumé|FR|loi|Sauvignon Blanc|b|
Côte des Blancs|FR|cha|Chardonnay|p|
Montagne de Reims|FR|cha|Pinot crni|p|Chardonnay,Pinot Meunier
Bandol|FR|pro|Mourvèdre||Grenache,Cinsault
Côtes de Provence|FR|pro||r|
Corbières|FR|lan|Carignan|c|Grenache,Syrah,Mourvèdre,Cinsault
Minervois|FR|lan||c|
Picpoul de Pinet|FR|lan|Picpoul|b|
Blanquette de Limoux|FR|lan|Mauzac|p|
Banyuls|FR|lan|Grenache|f|
Maury|FR|lan|Grenache|f|
Cahors|FR|swf|Malbec|c|Merlot,Tannat
Madiran|FR|swf|Tannat|c|Cabernet Franc,Cabernet Sauvignon
Jurançon|FR|swf|Petit Manseng||
Monbazillac|FR|swf|Sémillon|s|Sauvignon Blanc,Muscadelle
Bergerac|FR|swf|||
Arbois|FR|jur|||
Château-Chalon|FR|jur|Savagnin|b|
Patrimonio|FR|cor|Sangiovese||
Barolo|IT|pie|Nebbiolo|c|
Barbaresco|IT|pie|Nebbiolo|c|
Gattinara|IT|pie|Nebbiolo|c|
Asti|IT|pie|Muškat žuti|p|
Gavi|IT|pie|Cortese|b|
Roero|IT|pie|||
Dogliani|IT|pie|Dolcetto|c|
Chianti|IT|tos|Sangiovese|c|Canaiolo
Chianti Classico|IT|tos|Sangiovese|c|Canaiolo
Brunello di Montalcino|IT|tos|Sangiovese|c|
Vino Nobile di Montepulciano|IT|tos|Sangiovese|c|Canaiolo
Bolgheri|IT|tos|Cabernet Sauvignon|c|Merlot,Cabernet Franc,Sangiovese
Carmignano|IT|tos|Sangiovese|c|Cabernet Sauvignon,Cabernet Franc
Morellino di Scansano|IT|tos|Sangiovese|c|
Valpolicella|IT|ven|Corvina|c|Rondinella,Molinara
Amarone della Valpolicella|IT|ven|Corvina|c|Rondinella,Molinara
Soave|IT|ven|Garganega|b|Verdicchio,Chardonnay
Bardolino|IT|ven|Corvina||Rondinella,Molinara
Conegliano Valdobbiadene|IT|ven|Glera|p|
Collio|IT|fvg||b|
Ramandolo|IT|fvg|Verduzzo|s|
Alto Adige|IT|taa|||
Trento|IT|taa|Chardonnay|p|Pinot crni,Pinot bijeli,Pinot Meunier
Franciacorta|IT|lom|Chardonnay|p|Pinot crni,Pinot bijeli
Valtellina|IT|lom|Nebbiolo|c|
Lambrusco di Sorbara|IT|emr|Lambrusco||
Rosso Conero|IT|mar|Montepulciano|c|Sangiovese
Orvieto|IT|umb||b|
Montefalco Sagrantino|IT|umb|Sagrantino|c|
Frascati|IT|laz||b|
Cerasuolo d'Abruzzo|IT|abr|Montepulciano|r|
Taurasi|IT|cam|Aglianico|c|
Salice Salentino|IT|pug|Negroamaro|c|
Castel del Monte|IT|pug|Nero di Troia||Aglianico,Montepulciano
Cirò|IT|cal|Gaglioppo||
Etna|IT|sic|Nerello Mascalese||
Marsala|IT|sic|Grillo|f|Catarratto,Inzolia
Cerasuolo di Vittoria|IT|sic|Nero d'Avola|c|Frappato
Pantelleria|IT|sic|Muškat aleksandrijski|s|
Cannonau di Sardegna|IT|sar|Grenache|c|
Cinque Terre|IT|lig||b|
Ribera del Duero|ES|cyl|Tempranillo|c|
Rueda|ES|cyl|Verdejo|b|Sauvignon Blanc,Viura
Toro|ES|cyl|Tempranillo|c|Grenache
Bierzo|ES|cyl|Mencía|c|
Rías Baixas|ES|gal|Albariño|b|
Ribeiro|ES|gal|Treixadura|b|Godello,Albariño,Loureiro
Valdeorras|ES|gal|Godello|b|Mencía
Ribeira Sacra|ES|gal|Mencía|c|Godello
Priorat|ES|cat|Grenache|c|Carignan
Penedès|ES|cat|||
Montsant|ES|cat|Grenache|c|Carignan
Terra Alta|ES|cat|Grenache Blanc|b|
Cava|ES|||p|
Jerez|ES|and|Palomino|f|Pedro Ximénez
Manzanilla-Sanlúcar de Barrameda|ES|and|Palomino|f|Pedro Ximénez
Montilla-Moriles|ES|and|Pedro Ximénez||
Málaga|ES|and||s|
Navarra|ES||||
Somontano|ES|ara|||
Campo de Borja|ES|ara|Grenache|c|
Calatayud|ES|ara|Grenache|c|
Jumilla|ES|mur|Mourvèdre|c|
Yecla|ES|mur|Mourvèdre|c|
Utiel-Requena|ES|val|Bobal|c|
La Mancha|ES|clm|Airén||Tempranillo
Valdepeñas|ES|clm|Tempranillo|c|Airén
Getariako Txakolina|ES||Hondarrabi Zuri|b|
Porto|PT|||f|
Dão|PT||Touriga Nacional|c|Mencía,Tempranillo,Alfrocheiro
Bairrada|PT||Baga|c|
Bucelas|PT||Arinto|b|
Setúbal|PT||Muškat aleksandrijski|f|
Colares|PT||||
Madeira|PT|||f|
Vinho Verde|PT|||b|
Nahe|DE||Riesling|b|
Franken|DE||Silvanac zeleni|b|Müller-Thurgau
Baden|DE||Pinot crni||
Württemberg|DE|||c|
Ahr|DE||Pinot crni|c|
Mittelrhein|DE||Riesling|b|
Sachsen|DE|||b|
*Bernkastel|DE|mos|Riesling|b|
*Piesport|DE|mos|Riesling|b|
*Wehlen|DE|mos|Riesling|b|
*Rüdesheim|DE|rhg|Riesling|b|
*Johannisberg|DE|rhg|Riesling|b|
*Hochheim|DE|rhg|Riesling|b|
*Deidesheim|DE|pfa|Riesling|b|
*Forst|DE|pfa|Riesling|b|
*Nierstein|DE|rhh|Riesling|b|
*Oppenheim|DE|rhh|Riesling|b|
*Würzburg|DE|fra|Silvanac zeleni|b|Riesling,Müller-Thurgau
*Iphofen|DE|fra|Silvanac zeleni|b|Riesling,Müller-Thurgau
Wachau|AT|noe|||
Kamptal|AT|noe|Grüner Veltliner|b|Riesling
Kremstal|AT|noe|Grüner Veltliner|b|Riesling
Traisental|AT|noe|Grüner Veltliner|b|Riesling
Wagram|AT|noe|Grüner Veltliner|b|
Weinviertel|AT|noe|Grüner Veltliner|b|
Carnuntum|AT|noe|Zweigelt|c|Frankovka
Thermenregion|AT|noe|||
Neusiedlersee|AT|bur|Zweigelt||
Mittelburgenland|AT|bur|Frankovka|c|
Eisenberg|AT|bur|Frankovka|c|
Südsteiermark|AT|ste|Sauvignon Blanc|b|
Weststeiermark|AT|ste|Blauer Wildbacher|r|
Tokaj|HU|||s|
Szekszárd|HU||Kadarka|c|Frankovka
Somló|HU||Juhfark|b|Furmint,Hárslevelű,Graševina
Badacsony|HU||Kéknyelű|b|Graševina,Pinot sivi
Sopron|HU||Frankovka|c|
Mór|HU||Ezerjó|b|
Santorini|GR||Assyrtiko|b|Athiri
Naoussa|GR||Xinomavro|c|
Nemea|GR||Agiorgitiko|c|
Mantinia|GR||Moschofilero|b|
Amyndeon|GR||Xinomavro||
Samos|GR||Muškat žuti|s|
Rapsani|GR||Xinomavro|c|
Goriška Brda|SI|pri|Rebula|b|
Vipavska dolina|SI|pri|||
Kras|SI|pri|Teran|c|
Slovenska Istra|SI|pri|||
Štajerska Slovenija|SI|pod||b|
Ljutomer-Ormož|SI|pod|Furmint|b|Graševina
Dolenjska|SI|pos|Žametovka||
Bela krajina|SI|pos|||
Napa Valley|US|ca|||
Sonoma|US|ca|||
Oakville|US|ca|Cabernet Sauvignon|c|
Rutherford|US|ca|Cabernet Sauvignon|c|
Stags Leap District|US|ca|Cabernet Sauvignon|c|
Russian River Valley|US|ca|Pinot crni||Chardonnay
Alexander Valley|US|ca|Cabernet Sauvignon|c|
Dry Creek Valley|US|ca|Crljenak kaštelanski|c|
Carneros|US|ca|Pinot crni||Chardonnay
Paso Robles|US|ca||c|
Lodi|US|ca|Crljenak kaštelanski|c|
Sta. Rita Hills|US|ca|Pinot crni||Chardonnay
Willamette Valley|US|or|Pinot crni|c|
Columbia Valley|US|wa|||
Walla Walla Valley|US|wa||c|
Finger Lakes|US|ny|Riesling|b|
Niagara Peninsula|CA|||s|
Okanagan Valley|CA||||
Aconcagua|CL|||c|
Maule|CL||||
Limarí|CL||Chardonnay|b|
Leyda|CL||Sauvignon Blanc|b|
Itata|CL||País||Cinsault
Cachapoal|CL||Carménère|c|Cabernet Sauvignon,Merlot
Luján de Cuyo|AR|men|Malbec|c|
Valle de Uco|AR|men|Malbec|c|
Cafayate|AR||Torrontés|b|
San Juan|AR||Syrah||
Canelones|UY||Tannat|c|
Serra Gaúcha|BR|||p|
Valle de Guadalupe|MX|||c|
Barossa Valley|AU|sa|||
Coonawarra|AU|sa|||
Eden Valley|AU|sa|Riesling|b|
Clare Valley|AU|sa|Riesling|b|
McLaren Vale|AU|sa|Syrah|c|Grenache
Adelaide Hills|AU|sa|Sauvignon Blanc|b|Chardonnay
Yarra Valley|AU|vic|Pinot crni||Chardonnay
Mornington Peninsula|AU|vic|Pinot crni||Chardonnay
Rutherglen|AU|vic||f|
Hunter Valley|AU|nsw|Sémillon||Syrah,Chardonnay
Margaret River|AU|waa|Cabernet Sauvignon||Chardonnay
Tasmanija~Tasmania|AU||Pinot crni||Chardonnay
Marlborough|NZ|sth|||
Central Otago|NZ|sth|||
Hawke’s Bay|NZ|nth|||
Martinborough|NZ|nth|Pinot crni|c|
Gisborne|NZ|nth|Chardonnay|b|
Nelson|NZ|sth|||
Waiheke Island|NZ|nth||c|
Paarl|ZA||||
Franschhoek|ZA||||
Walker Bay|ZA||Pinot crni||Chardonnay
Hemel-en-Aarde|ZA||Pinot crni||Chardonnay
Elgin|ZA||||
Robertson|ZA||Chardonnay||
Kakheti|GE||Saperavi||Rkatsiteli
Dolina Bekaa~Bekaa Valley|LB|||c|
Sussex|GB|||p|
Dealu Mare|RO||Fetească Neagră|c|
Cotnari|RO||Grasă de Cotnari|s|
Melnik|BG||Široka melniška loza|c|
Tračka nizina~Thracian Valley|BG||Mavrud|c|
Fruška gora|RS||||
Župa|RS||Prokupac|c|
Tikveš|MK||Vranac|c|
Crmnica|ME||Vranac|c|
Mostar|BA||Žilavka|b|Blatina
Vaud|CH||Chasselas|b|
Valais|CH||||
Ticino|CH||Merlot|c|
Commandaria|CY|||s|
Kapadokija~Cappadocia|TR||Emir|b|
Moravska~Moravia|CZ|||b|
Yamanashi|JP||Koshu|b|
Ningxia|CN||Cabernet Sauvignon|c|
Codru|MD||||
*Kutjevo|HR|sla|Graševina|b|
*Ilok|HR|sla|Graševina|b|Traminac mirisavi
*Baranja|HR|sla|Graševina|b|
*Erdut|HR|sla|Graševina|b|
*Đakovo|HR|sla|Graševina|b|
*Daruvar|HR|sla|Graševina|b|
*Feričanci|HR|sla|Frankovka|c|
*Požega-Pleternica|HR|sla|||
*Slavonski Brod|HR|sla|||
*Orahovica-Slatina|HR|sla|||
*Plešivica-Okić|HR|brg|||
*Zelina|HR|brg|Kraljevina|b|
*Moslavina|HR|brg|Škrlet|b|
*Međimurje|HR|brg|Furmint|b|
*Varaždin|HR|brg|||
*Krapina|HR|brg|||
*Zlatar|HR|brg|||
*Samobor|HR|brg|||
*Krašić|HR|brg|||
*Kalnik|HR|brg|||
*Vukomeričke gorice|HR|brg|||
*Zapadna Istra|HR|ist|Malvazija istarska|b|
*Centralna Istra|HR|ist|||
*Krk|HR|ist|Žlahtina|b|
*Rab|HR|ist|||
*Cres-Lošinj|HR|ist|||
*Pag|HR|ist|Gegić|b|
*Primošten|HR|dal|Babić|c|
*Šibenik|HR|dal|||
*Pirovac-Skradin|HR|dal|||
*Benkovac-Stankovci|HR|dal|||
*Imotski|HR|dal|Kujundžuša|b|
*Vrgorac|HR|dal|Zlatarica|b|
*Kaštela-Trogir|HR|dal|Crljenak kaštelanski|c|Plavac mali,Babica
*Neretva|HR|dal|||
*Komarna|HR|dal|Plavac mali|c|
*Konavle|HR|dal|Malvasija dubrovačka|b|
*Pelješac|HR|dal|Plavac mali|c|
*Hvar|HR|dal|Plavac mali||Bogdanuša,Prč
*Brač|HR|dal|Plavac mali|c|
*Vis|HR|dal|Vugava|b|Plavac mali
*Korčula|HR|dal|Pošip|b|Grk,Plavac mali
*Šolta|HR|dal|Dobričić|c|
*Lastovo|HR|dal|Maraština|b|
`;

/**
 * Sorte: naziv | boja (b bijela, c crna) | država podrijetla (iza crtice države koje se ne nude kao pogrešan
 * odgovor jer su uz sortu jednako vezane) | druga imena „ime=država u kojoj se tako zove”.
 * Prazna država: podrijetlo nije jednoznačno, pa se ne pita.
 */
export const SORTE = `
Chardonnay|b|FR|
Sauvignon Blanc|b|FR|Fumé Blanc=US
Riesling|b|DE|
Pinot sivi|b|FR|Grauburgunder=DE;Ruländer=DE
Traminac mirisavi|b||
Chenin Blanc|b|FR|Steen=ZA;Pineau de la Loire=FR
Albariño|b|ES-PT|
Grüner Veltliner|b|AT|Veltlínské zelené=CZ
Muškat|b||
Cabernet Sauvignon|c|FR|
Merlot|c|FR|
Pinot crni|c|FR|Pinot Nero=IT;Blauburgunder=AT
Syrah|c|FR|
Grenache|c|ES-FR,IT|Cannonau=IT
Tempranillo|c|ES-PT|Tinta Roriz=PT;Aragonez=PT;Cencibel=ES;Tinta de Toro=ES;Ull de Llebre=ES
Nebbiolo|c|IT|Spanna=IT;Chiavennasca=IT
Sangiovese|c|IT|Brunello=IT;Prugnolo Gentile=IT;Morellino=IT;Nielluccio=FR
Malbec|c|FR-AR|Côt=FR
Crljenak kaštelanski|c|HR|Kratošija=ME
Graševina|b||Riesling Italico=IT
Malvazija istarska|b|HR-SI,IT|
Pošip|b|HR|
Grk|b|HR|
Žlahtina|b|HR|
Debit|b|HR|
Maraština|b||
Škrlet|b|HR|
Furmint|b|HU-HR,SI,SK|Moslavac=HR
Rebula|b||
Plavac mali|c|HR|
Teran|c||
Babić|c|HR|
Frankovka|c||Lemberger=DE;Modra frankinja=SI
Corvina|c|IT|
Cabernet Franc|c|FR-ES|Bouchet=FR;Breton=FR
Petit Verdot|c|FR|
Carménère|c|FR-CL|
Gamay|c|FR|
Mourvèdre|c|ES-FR|Monastrell=ES;Mataro=AU
Carignan|c|ES-FR,IT|Cariñena=ES;Mazuelo=ES
Cinsault|c|FR|
Tannat|c|FR-UY|
Pinot Meunier|c|FR|Schwarzriesling=DE
Sémillon|b|FR|
Muscadelle|b|FR|
Viognier|b|FR|
Marsanne|b|FR|
Roussanne|b|FR|
Melon de Bourgogne|b|FR|
Aligoté|b|FR|
Savagnin|b|FR-DE,AT,IT,CH|
Petit Manseng|b|FR|
Picpoul|b|FR|
Mauzac|b|FR|
Colombard|b|FR|
Grenache Blanc|b|ES-FR|
Pinot bijeli|b|FR-DE,IT,AT|Weissburgunder=DE;Pinot Bianco=IT
Silvanac zeleni|b||Silvaner=DE;Sylvaner=FR
Chasselas|b|CH-FR,DE|Fendant=CH;Gutedel=DE
Müller-Thurgau|b|DE-CH|Rivaner=DE
Scheurebe|b|DE|
Kerner|b|DE|
Dornfelder|c|DE|
Zweigelt|c|AT|Rotburger=AT
Blauer Wildbacher|c|AT|
Portugizac|c||Blauer Portugieser=AT
Barbera|c|IT|
Dolcetto|c|IT|Ormeasco=IT
Montepulciano|c|IT|
Aglianico|c|IT-GR|
Nero d'Avola|c|IT|Calabrese=IT
Negroamaro|c|IT|
Sagrantino|c|IT|
Lagrein|c|IT|
Teroldego|c|IT|
Nerello Mascalese|c|IT|
Frappato|c|IT|
Rondinella|c|IT|
Molinara|c|IT|
Lambrusco|c|IT|
Canaiolo|c|IT|
Gaglioppo|c|IT|
Nero di Troia|c|IT|Uva di Troia=IT
Schiava|c|IT-DE|Vernatsch=IT;Trollinger=DE
Garganega|b|IT|
Glera|b|IT-SI,HR|
Trebbiano Toscano|b|IT-FR|Ugni Blanc=FR
Verdicchio|b|IT|
Vermentino|b|IT-FR,ES|Rolle=FR;Pigato=IT
Cortese|b|IT|
Arneis|b|IT|
Fiano|b|IT|
Greco|b|IT-GR|
Falanghina|b|IT|
Friulano|b||Sauvignonasse=FR;Sauvignon Vert=CL
Pecorino|b|IT|
Grillo|b|IT|
Catarratto|b|IT|
Carricante|b|IT|
Inzolia|b|IT|Ansonica=IT
Verduzzo|b|IT|
Picolit|b|IT|
Muškat žuti|b||Moscato Bianco=IT;Muskateller=AT;Muscat de Frontignan=FR
Muškat aleksandrijski|b||Zibibbo=IT;Hanepoot=ZA
Mencía|c|ES-PT|Jaen=PT
Bobal|c|ES|
Graciano|c|ES|
Verdejo|b|ES|
Godello|b|ES-PT|Gouveio=PT
Viura|b|ES-FR|Macabeo=ES
Xarel·lo|b|ES|
Parellada|b|ES|
Palomino|b|ES|Listán Blanco=ES
Pedro Ximénez|b|ES|
Airén|b|ES|
Treixadura|b|ES-PT|
Hondarrabi Zuri|b|ES|
Touriga Nacional|c|PT|
Touriga Franca|c|PT|
Baga|c|PT|
Castelão|c|PT|Periquita=PT
Trincadeira|c|PT|Tinta Amarela=PT
Alfrocheiro|c|PT|
Arinto|b|PT|Pedernã=PT
Encruzado|b|PT|
Fernão Pires|b|PT|Maria Gomes=PT
Loureiro|b|PT-ES|
Verdelho|b|PT|
Hárslevelű|b|HU-SK|Lipovina=SK
Juhfark|b|HU|
Kéknyelű|b|HU|
Ezerjó|b|HU|
Irsai Olivér|b|HU|
Kadarka|c||Gamza=BG
Saperavi|c|GE|
Rkatsiteli|b|GE|
Fetească Neagră|c|RO-MD|
Grasă de Cotnari|b|RO|
Mavrud|c|BG|
Široka melniška loza|c|BG|
Vranac|c|ME-MK,RS|Vranec=MK
Prokupac|c|RS|
Žilavka|b|BA-HR|
Blatina|c|BA-HR|
Assyrtiko|b|GR|
Agiorgitiko|c|GR|
Xinomavro|c|GR|
Moschofilero|b|GR|
Malagousia|b|GR|
Athiri|b|GR|
Mavrodaphne|c|GR|
Emir|b|TR|
Öküzgözü|c|TR|
Žametovka|c|SI|
Zelen|b|SI|
Pinela|b|SI|
Pinotage|c|ZA|
Torrontés|b|AR|
País|c|ES-CL,AR,US|Mission=US;Listán Prieto=ES
Koshu|b|JP|
Bogdanuša|b|HR|
Vugava|b|HR|
Kujundžuša|b|HR|
Zlatarica|b|HR|
Gegić|b|HR|
Kraljevina|b|HR|
Malvasija dubrovačka|b||
Cetinka|b|HR|
Prč|b|HR|
Plavina|c|HR|
Lasina|c|HR|
Dobričić|c|HR|
Babica|c|HR|
Sansigot|c|HR|
`;
