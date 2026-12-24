# Primjeri (nikad se ne spajaju u aplikaciju)

Ova grana služi samo za izradu primjera; `main` i objava aplikacije je ne vide.

- **studio** – cijela aplikacija koja pluta i traka s jednim klizačem (artefakt „Cijela aplikacija – plutanje i klizač”).
  - `src/` na ovoj grani je kopija aplikacije u kojoj boje, fontovi, oblici i razmaci žive u CSS varijablama `--st-…`
    (vidi `src/studio.ts`, most prema traci je `src/studioMost.ts`).
  - `primjeri/studio/react-native-web.diff` – mala zakrpa paketa `react-native-web` (razmaci i oznake okvira); primijeni je na
    zasebnu kopiju `node_modules`, ne na zajedničku.
  - `izvoz.sh` izveze aplikaciju, `slozi.mjs` je spoji s trakom (`str/`) u jednu HTML datoteku. Staze na vrhu tih skripti
    treba prilagoditi.
  - Provjere: `rubovi.js` (krajnje vrijednosti svega: preklapanje i rezanje), `pluta.js` (plutanje najviše 5 %, bez dodira),
    `prst.js` (klizač, spremanje, brisanje), `prag.js` (skokovi), `wk-koraci.mjs` (WebKit).
  - Spremljeni izgledi su u bazi artefakta, zbirka `predlosci` (`{ime, v, at, opis}`).
- **teme20** – izvor stranice „Teme – 20 primjera” (`izvor/slozi.mjs` je slaže).
