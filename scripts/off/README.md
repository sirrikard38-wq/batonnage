# Baza vina iz Open Food Facts

Izvor: Open Food Facts (© Open Food Facts contributors), podaci pod ODbL, slike pod CC BY-SA.
Open Food Facts traži da se automatski korisnici služe javnim preuzimanjem cijele baze (ne pretragom na stranici).

1. Izdvajanje vina iz javne datoteke (≈1,5 GB, čita se u hodu, ne sprema se):

   curl -sL https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz \
     | python3 -I scripts/off/filter.py wines.jsonl

2. Pretvorba u sažetu bazu za aplikaciju (`public/data/wines.json`); treći argument je provjera riječi
   (`src/logic/moderation.ts` preveden u CommonJS, npr. `npx tsc --ignoreConfig src/logic/moderation.ts --outDir out --module commonjs`):

   node scripts/off/convert.js wines.jsonl public/data/wines.json out/moderation.js [ocr.jsonl]

3. (Neobavezno) berba i alkohol s fotografija butelja: preuzmi fotografije (do 1200 px) i pročitaj ih Tesseractom
   (`parseLabel` iz `src/logic/labelRead.ts`; prihvaćaju se berbe 2010–2025); rezultat `{code, year, alcohol}` po retku ide kao četvrti argument gore.
   Za alkohol se mogu pročitati i ostale fotografije proizvoda (stražnja etiketa, sastav; popis preko
   `/api/v2/product/<barkod>.json?fields=images`, najviše ~90 upita u minuti); tamo se uzima samo postotak uz „vol”/„alc”.

Nakon pretvorbe u bazu treba vratiti i hrvatska vina iz drugih izvora: `scripts/hr/README.md`.

Redak baze: `[barkod, naziv, proizvođač, vrsta (b/r/c/p/d), zemlja, slika, berba?, alkohol?]`; slika je dio adrese
`https://images.openfoodfacts.org/images/products/<slika>.400.jpg` (mala: `.200.jpg`).
Vina bez naziva, bez prepoznate vrste, s nedopuštenim riječima i duplikati se izostave.
