# Hrvatska vina u bazi

Uz vina iz Open Food Facts (`scripts/off`) u `public/data/wines.json` su i hrvatska vina iz javnih popisa vinarija i ocjenjivanja.
Uzeti su samo podaci o vinu: naziv, vinarija, sorta, vrsta i podrijetlo (bez adresa, telefona, e-pošte, opisa i slika).
Ništa nije dopisano po sjećanju: svaki redak postoji barem u jednom izvoru, a slovo izvora piše u zadnjem stupcu (`src/data/izvori.ts`).

| Slovo | Izvor |
|---|---|
| V | Vinistra, ocjenjivanja 2023.–2026. i Svijet malvazija: https://vinistra.hr/hr/ocjenjivanje-vina-jap-2026 |
| H | Vina Croatia, popis vina (Hrvatska gospodarska komora): https://vinacroatia.hr/vina/ |
| X | X-Wines (CC0): https://github.com/rogerioxavier/X-Wines – de Azambuja, Morais, Filipe, Big Data Cogn. Comput. 2023, 7, 20, https://doi.org/10.3390/bdcc7010020 |
| B | Knjižica hrvatskih vinarija za kušanje u SAD-u: https://cdn.agroklub.com/upload/documents/booklet-final.pdf |
| K | Hrvatska vinska priča: https://cdn.agroklub.com/upload/documents/putevima-vina-katalog.pdf |
| P | Pelješac – vinsko carstvo (2024.): https://www.ston.hr/images/Peljesac_brosura_VINSKO_CARSTVO_2024.pdf |
| D | Vinodar Daruvar 2026., rezultati: https://www.visitdaruvar.hr |
| S | Vinske priče Srijema (HTZ, 2023.): https://www.htz.hr |
| A | Atlas vina Osječko-baranjske županije (2019.): https://cdn.agroklub.com/upload/documents/atlas-vina-2019-digital.pdf |
| R | Mlada vina Varaždinske županije (2024.): https://podravskiradio.hr/wp-content/uploads/2024/03/Osvrt-i-tablica-2024-1.pdf |

Hrvatska vina s fotografijom su iz Open Food Facts (ODbL, slike CC BY-SA); naziv, vinarija i sorta pročitani su s etikete
(rječnik `OFF` u `u_bazu.py`), jer su ondje često upisani krivo.

## Ponovno upisivanje u bazu

`scripts/off/convert.js` složi `wines.json` ispočetka, bez ovih vina. Zato nakon njega uvijek:

    python3 -I scripts/hr/u_bazu.py scripts/hr/vina.json scripts/hr public/data/wines.json

Redak: `[šifra, naziv, vinarija, vrsta (b/r/c/p/d), država, slika, berba, alkohol, sorta, podrijetlo, izvor]`, prazno na kraju se izostavi.
Šifra je `h` + 7 znakova iz vinarije, naziva i vrste. Šifre koje su već u bazi se ne brišu: na njih se pozivaju spremljene analize.

## Iz početka

1. Popisi se preuzmu u jednu mapu `<hr>` (`vinacroatia/vina/*.html`, `vinistra/*.html`, `XWines_Full_100K_wines.csv`) i pretvore:
   `vinacroatia.py <hr>/vinacroatia`, `vinistra.py <hr>/vinistra <hr>/vinistra.json`, `xw_hr.py <csv> <hr>/xw-hr.json`.
   Knjižice i PDF-ovi pročitani su rukom u `rucno.txt`. Preuzeti popisi sadrže i osobne podatke vinara, pa se ne spremaju u repozitorij.
2. `sastavi.py <hr> scripts/hr <hr>/sirovo.json` – jedinstveni nazivi sorti, vrsta i čišćenje naziva.
3. `spoji.py <hr>/sirovo.json scripts/hr scripts/hr/vina.json` – isto vino iz više izvora i godina u jedan redak;
   ručni ispravci su u `ispravci.py`, nazivi vinarija u `vinarije.py`.
4. `u_bazu.py` kao gore.
