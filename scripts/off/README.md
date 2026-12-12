# Baza vina iz Open Food Facts

Izvor: Open Food Facts (© Open Food Facts contributors), podaci pod ODbL, slike pod CC BY-SA.
Open Food Facts traži da se automatski korisnici služe javnim preuzimanjem cijele baze (ne pretragom na stranici).

1. Izdvajanje vina iz javne datoteke (≈1,5 GB, čita se u hodu, ne sprema se):

   curl -sL https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz \
     | python3 -I scripts/off/filter.py wines.jsonl

2. Pretvorba u sažetu bazu za aplikaciju (`public/data/wines.json`); treći argument je provjera riječi
   (`src/logic/moderation.ts` preveden u CommonJS, npr. `npx tsc --ignoreConfig src/logic/moderation.ts --outDir out --module commonjs`):

   node scripts/off/convert.js wines.jsonl public/data/wines.json out/moderation.js

Redak baze: `[barkod, naziv, proizvođač, vrsta (b/r/c/p/d), zemlja, slika, berba?, alkohol?]`; slika je dio adrese
`https://images.openfoodfacts.org/images/products/<slika>.400.jpg` (mala: `.200.jpg`).
Vina bez naziva, bez prepoznate vrste, s nedopuštenim riječima i duplikati se izostave.
