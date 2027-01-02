// Gdje je koje vinsko područje iz kviza, za kartu ispod odgovora (`logic/karta.ts`): naziv | zemljopisna širina i dužina.
// Nazivi su isti kao u `kvizBaza.ts` (PODRUCJA) i `svijet.ts` (područja država); područje od dva odvojena dijela ima dvije
// točke. Svaku točku provjerava `scripts/provjere/karta-podaci.js`: mora biti u svojoj državi i svojem širem području.
const RED = `
Haut-Médoc|45.05,-0.75
Saint-Estèphe|45.26,-0.77
Pauillac|45.20,-0.75
Saint-Julien|45.16,-0.74
Margaux|45.04,-0.68
Pessac-Léognan|44.76,-0.60
Graves|44.66,-0.42
Sauternes|44.53,-0.34
Barsac|44.61,-0.32
Saint-Émilion|44.89,-0.16
Pomerol|44.93,-0.20
Fronsac|44.92,-0.27
Entre-Deux-Mers|44.75,-0.20
Chablis|47.81,3.80
Gevrey-Chambertin|47.23,4.97
Chambolle-Musigny|47.18,4.95
Vosne-Romanée|47.16,4.95
Nuits-Saint-Georges|47.14,4.95
Beaune|47.03,4.84
Pommard|47.01,4.80
Volnay|47.00,4.78
Meursault|46.98,4.77
Puligny-Montrachet|46.95,4.75
Chassagne-Montrachet|46.94,4.73
Mercurey|46.83,4.72
Pouilly-Fuissé|46.29,4.74
Mâcon|46.31,4.83
Bouzeron|46.90,4.73
Saint-Bris|47.74,3.65
Morgon|46.16,4.68
Fleurie|46.19,4.70
Moulin-à-Vent|46.18,4.73
Brouilly|46.11,4.67
Côte-Rôtie|45.49,4.81
Condrieu|45.46,4.77
Hermitage|45.08,4.84
Crozes-Hermitage|45.10,4.85
Cornas|44.96,4.85
Saint-Joseph|45.05,4.82
Châteauneuf-du-Pape|44.06,4.83
Gigondas|44.16,5.00
Vacqueyras|44.14,4.98
Tavel|44.01,4.70
Muscadet|47.13,-1.36
Savennières|47.38,-0.66
Coteaux du Layon|47.28,-0.58
Saumur-Champigny|47.22,-0.05
Chinon|47.17,0.24
Bourgueil|47.28,0.17
Vouvray|47.41,0.80
Sancerre|47.33,2.84
Pouilly-Fumé|47.28,2.96
Côte des Blancs|48.96,4.00
Montagne de Reims|49.14,4.06
Bandol|43.14,5.76
Côtes de Provence|43.42,6.30
Corbières|43.08,2.68
Minervois|43.30,2.68
Picpoul de Pinet|43.41,3.51
Blanquette de Limoux|43.05,2.22
Banyuls|42.48,3.12
Maury|42.81,2.59
Cahors|44.48,1.30
Madiran|43.55,-0.06
Jurançon|43.29,-0.39
Monbazillac|44.79,0.49
Bergerac|44.85,0.48
Arbois|46.90,5.77
Château-Chalon|46.76,5.63
Patrimonio|42.70,9.36
Barolo|44.61,7.94
Barbaresco|44.72,8.08
Gattinara|45.62,8.37
Asti|44.90,8.21
Gavi|44.69,8.80
Roero|44.78,7.95
Dogliani|44.53,7.94
Chianti|43.65,11.10
Chianti Classico|43.48,11.33
Brunello di Montalcino|43.06,11.49
Vino Nobile di Montepulciano|43.10,11.78
Bolgheri|43.23,10.62
Carmignano|43.81,11.01
Morellino di Scansano|42.69,11.33
Valpolicella|45.53,10.93
Amarone della Valpolicella|45.54,10.91
Soave|45.42,11.25
Bardolino|45.55,10.73
Conegliano Valdobbiadene|45.91,12.13
Collio|45.96,13.49
Ramandolo|46.21,13.29
Alto Adige|46.47,11.28
Trento|46.07,11.12
Franciacorta|45.60,9.98
Valtellina|46.17,9.87
Lambrusco di Sorbara|44.75,11.00
Rosso Conero|43.54,13.56
Orvieto|42.72,12.11
Montefalco Sagrantino|42.89,12.65
Frascati|41.81,12.68
Cerasuolo d'Abruzzo|42.30,14.05
Taurasi|41.01,14.96
Salice Salentino|40.39,17.96
Castel del Monte|41.08,16.27
Cirò|39.38,17.07
Etna|37.80,15.05
Marsala|37.80,12.46
Cerasuolo di Vittoria|36.95,14.53
Pantelleria|36.79,11.99
Cannonau di Sardegna|40.15,9.40
Cinque Terre|44.14,9.71
Ribera del Duero|41.66,-3.85
Rueda|41.41,-4.96
Toro|41.52,-5.39
Bierzo|42.60,-6.70
Rías Baixas|42.48,-8.75
Ribeiro|42.29,-8.14
Valdeorras|42.42,-6.98
Ribeira Sacra|42.45,-7.52
Priorat|41.20,0.79
Penedès|41.35,1.70
Montsant|41.15,0.82
Terra Alta|41.05,0.44
Cava|41.43,1.79
Jerez|36.69,-6.14
Manzanilla-Sanlúcar de Barrameda|36.77,-6.34
Montilla-Moriles|37.52,-4.63
Málaga|36.80,-4.30
Navarra|42.52,-1.65
Somontano|42.05,0.12
Campo de Borja|41.82,-1.53
Calatayud|41.35,-1.64
Jumilla|38.48,-1.33
Yecla|38.61,-1.11
Utiel-Requena|39.52,-1.15
La Mancha|39.25,-3.05
Valdepeñas|38.76,-3.38
Getariako Txakolina|43.28,-2.20
Porto|41.16,-7.70
Dão|40.58,-7.86
Bairrada|40.41,-8.45
Bucelas|38.90,-9.12
Setúbal|38.55,-8.95
Colares|38.80,-9.45
Madeira|32.75,-17.00
Vinho Verde|41.65,-8.40
Nahe|49.83,7.80
Franken|49.79,9.94
Baden|48.08,7.70
Württemberg|49.10,9.20
Ahr|50.54,7.09
Mittelrhein|50.12,7.73
Sachsen|51.14,13.52
Bernkastel|49.92,7.07
Piesport|49.87,6.92
Wehlen|49.94,7.05
Rüdesheim|49.98,7.93
Johannisberg|50.00,7.98
Hochheim|50.01,8.35
Deidesheim|49.41,8.18
Forst|49.42,8.19
Nierstein|49.87,8.34
Oppenheim|49.85,8.35
Würzburg|49.79,9.93
Iphofen|49.70,10.26
Wachau|48.38,15.45
Kamptal|48.48,15.67
Kremstal|48.41,15.61
Traisental|48.32,15.73
Wagram|48.44,15.85
Weinviertel|48.60,16.35
Carnuntum|48.08,16.80
Thermenregion|47.98,16.27
Neusiedlersee|47.86,16.92
Mittelburgenland|47.56,16.55
Eisenberg|47.18,16.42
Südsteiermark|46.69,15.52
Weststeiermark|46.85,15.25
Tokaj|48.18,21.35
Szekszárd|46.35,18.70
Somló|47.14,17.37
Badacsony|46.80,17.50
Sopron|47.68,16.59
Mór|47.37,18.21
Santorini|36.37,25.46
Naoussa|40.63,22.07
Nemea|37.82,22.66
Mantinia|37.60,22.39
Amyndeon|40.69,21.68
Samos|37.75,26.82
Rapsani|39.90,22.55
Goriška Brda|46.00,13.53
Vipavska dolina|45.86,13.87
Kras|45.76,13.83
Slovenska Istra|45.51,13.74
Štajerska Slovenija|46.50,15.85
Ljutomer-Ormož|46.46,16.18
Dolenjska|45.85,15.20
Bela krajina|45.60,15.26
Napa Valley|38.43,-122.38
Sonoma|38.45,-122.72
Oakville|38.44,-122.40
Rutherford|38.46,-122.42
Stags Leap District|38.40,-122.32
Russian River Valley|38.49,-122.89
Alexander Valley|38.69,-122.87
Dry Creek Valley|38.68,-122.97
Carneros|38.24,-122.37
Paso Robles|35.63,-120.69
Lodi|38.13,-121.27
Sta. Rita Hills|34.65,-120.30
Willamette Valley|45.20,-123.10
Columbia Valley|46.35,-119.50
Walla Walla Valley|46.06,-118.34
Finger Lakes|42.60,-76.90
Niagara Peninsula|43.17,-79.40
Okanagan Valley|49.50,-119.58
Aconcagua|-32.78,-70.80
Maule|-35.45,-71.60
Limarí|-30.60,-71.25
Leyda|-33.61,-71.43
Itata|-36.58,-72.55
Cachapoal|-34.30,-70.95
Luján de Cuyo|-33.04,-68.88
Valle de Uco|-33.58,-69.08
Cafayate|-26.07,-65.98
San Juan|-31.54,-68.53
Canelones|-34.52,-56.28
Serra Gaúcha|-29.17,-51.52
Valle de Guadalupe|32.09,-116.57
Barossa Valley|-34.53,138.95
Coonawarra|-37.29,140.83
Eden Valley|-34.64,139.10
Clare Valley|-33.83,138.61
McLaren Vale|-35.22,138.54
Adelaide Hills|-34.99,138.83
Yarra Valley|-37.66,145.46
Mornington Peninsula|-38.37,145.01
Rutherglen|-36.05,146.46
Hunter Valley|-32.79,151.29
Margaret River|-33.94,115.07
Tasmanija|-42.05,146.75
Marlborough|-41.51,173.86
Central Otago|-45.03,169.20
Hawke’s Bay|-39.63,176.80
Martinborough|-41.22,175.46
Gisborne|-38.64,177.98
Nelson|-41.33,173.15
Waiheke Island|-36.80,175.10
Paarl|-33.73,18.96
Franschhoek|-33.91,19.12
Walker Bay|-34.40,19.27
Hemel-en-Aarde|-34.37,19.26
Elgin|-34.15,19.04
Robertson|-33.80,19.88
Kakheti|41.80,45.70
Dolina Bekaa|33.84,35.90
Sussex|50.92,-0.10
Dealu Mare|45.03,26.32
Cotnari|47.35,26.94
Melnik|41.52,23.39
Tračka nizina|42.10,24.90
Fruška gora|45.15,19.75
Župa|43.47,21.03
Tikveš|41.43,22.01
Crmnica|42.21,19.05
Mostar|43.34,17.81
Vaud|46.54,6.60
Valais|46.23,7.36
Ticino|46.17,8.97
Commandaria|34.82,32.94
Kapadokija|38.64,34.84
Moravska|48.90,16.72
Yamanashi|35.66,138.60
Ningxia|38.47,106.10
Codru|47.10,28.60
Kutjevo|45.43,17.88
Ilok|45.22,19.37
Baranja|45.77,18.70
Erdut|45.52,19.05
Đakovo|45.31,18.41
Daruvar|45.59,17.22
Feričanci|45.53,17.98
Požega-Pleternica|45.31,17.74
Slavonski Brod|45.17,17.98
Orahovica-Slatina|45.61,17.80
Plešivica-Okić|45.73,15.67
Zelina|45.96,16.24
Moslavina|45.55,16.72
Međimurje|46.44,16.38
Varaždin|46.28,16.30
Krapina|46.16,15.88
Zlatar|46.09,16.07
Samobor|45.80,15.71
Krašić|45.65,15.52
Kalnik|46.13,16.46
Vukomeričke gorice|45.61,15.99
Zapadna Istra|45.28,13.66
Centralna Istra|45.25,13.93
Krk|45.07,14.61
Rab|44.77,14.76
Cres-Lošinj|44.85,14.39
Pag|44.46,15.02
Primošten|43.60,15.95
Šibenik|43.74,15.91
Pirovac-Skradin|43.83,15.80
Benkovac-Stankovci|43.97,15.66
Imotski|43.45,17.22
Vrgorac|43.20,17.37
Kaštela-Trogir|43.56,16.33
Neretva|43.03,17.58
Komarna|42.96,17.55
Konavle|42.54,18.33
Pelješac|42.93,17.43
Hvar|43.16,16.65
Brač|43.33,16.65
Vis|43.04,16.15
Korčula|42.95,16.88
Šolta|43.38,16.30
Lastovo|42.76,16.88
Bordeaux|44.84,-0.58
Burgundija|47.02,4.84
Champagne|49.03,3.98
Dolina Rhône|44.70,4.85
Loire|47.36,0.55
Alsace|48.20,7.36
Pijemont|44.72,8.02
Toskana|43.35,11.32
Veneto|45.50,11.30
Sicilija|37.55,14.10
Apulija|40.80,17.05
Rioja|42.44,-2.55
Douro|41.17,-7.55
Alentejo|38.57,-7.85
Mosel|49.95,7.05
Rheingau|50.02,8.05
Pfalz|49.33,8.14
Rheinhessen|49.80,8.13
Kamptal i Kremstal|48.45,15.64
Burgenland|47.82,16.58
Slavonija i hrvatsko Podunavlje|45.45,18.10
Središnja bregovita Hrvatska|45.95,16.20
Hrvatska Istra i Kvarner|45.25,13.95
Dalmacija|43.62,16.40
Primorska|45.86,13.80
Podravje|46.50,15.95
Posavje|45.92,15.42
Eger|47.90,20.37
Villány|45.87,18.45
Oregon (Willamette Valley)|45.20,-123.10
Washington|46.35,-119.50
Mendoza|-33.20,-68.90
Salta|-25.75,-66.05
Patagonija|-39.03,-67.58
Maipo|-33.68,-70.72
Colchagua|-34.64,-71.37
Casablanca|-33.32,-71.41
Clare i Eden Valley|-33.83,138.61|-34.64,139.10
Stellenbosch|-33.93,18.86
Swartland|-33.42,18.78
Constantia|-34.03,18.43
Poreč|45.23,13.61
Motovun|45.34,13.83
Dingač|42.94,17.35
`;

/** Točke područja kao [dužina, širina]. */
export const MJESTA: Record<string, [number, number][]> = Object.fromEntries(
  RED.trim()
    .split('\n')
    .map((row) => {
      const [name, ...at] = row.split('|');
      return [name, at.map((p) => p.split(',').map(Number).reverse() as [number, number])];
    })
);
