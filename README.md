# Bâtonnage

Vinski dnevnik i degustacijske recenzije. Korisnik bira vino i čašu iz koje pije, ispunjava obrazac po kategorijama **Vidno, Mirisno, Okusno i Zaključno**, a aplikacija za svako vino pokazuje **medijan svih recenzija** i omogućuje traženje vina po bilo kojoj stavci obrasca.

Aplikacija je napravljena u **Expo (React Native)** – jedan kod za iPhone, Android i web. Jezici: hrvatski i engleski.

## Što radi u ovoj verziji (prototip 1)

- **Recenzija** – odabir vina ili upis novog (naziv, proizvođač, sorta, podrijetlo, vrsta), zatim berba, alkohol i raspon cijene: dodir na kategoriju otvori ispod nje kotačić kao na budilici (berba od 2026. do 2000., alkohol 11–15 % u koracima od 0,5 %, cijena po rasponima do 60–100 €; na dnu svakog kotačića je „Unesi sam” za upis tipkovnicom – npr. starija berba, jače vino ili točna cijena, koja se za medijan svrstava u svoj raspon; vrijednost vrijedi tek kad se kotačić zavrti ili dodirne). Na vrhu se bira čaša (10 oblika) koja se prikazuje u kotaču: kreće od 10 % volumena, a ostatak se puni razmjerno broju ispunjenih stavki (pjenušava vina imaju mjehuriće). Razine Početnik / Amater / Profesionalac. Kategorije se listaju prstom lijevo-desno ili dodirom na kotač. Kod Mirisnog se prvo biraju grupe aroma, a prepoznavanje aroma tada nudi samo arome iz tih grupa.
- **Etiketa** – ikona za skeniranje u recenziji slika etiketu (ili je odabere iz galerije); slika se sprema uz recenziju (bez prepoznavanja teksta).
- **Skeniraj** – slikaj etiketu pa odaberi vino s popisa (ili dodaj novo): otvori se nova recenzija s tom slikom. Bez slike popis služi za traženje vina po nazivu i otvara stranicu vina.
- **Boja vina** – uz otvoreno vino sva slova dobiju 60–70 % boje vina (jače što su dalje od kotača s čašom), a sve odabrano (odgovori, gumbi, lukovi, aktivna kategorija i kartica) jednu, malo jaču boju (75 %). Bez vina sve je zlatno.
- **Traži** – naziv i kriteriji iz cijelog obrasca te vrsta, cijena i čaša; predlošci (gotovi i vlastiti). Kreće bez predloška („Bez predloška” briše kriterije), a zadnji odabir se pamti. Vino mora imati sve kriterije, a unutar kriterija vrijedi bilo koji odabrani odgovor (za višestruke odgovore može i „sve odabrane”).
- **Stranica vina** – isti kotač, sve stavke s medijanom; raspodjela odgovora prikazana je kao polegnuta vinova loza na kojoj grozdovi rastu prema udjelu odgovora (dodir na grozd pokaže odgovor i broj recenzija). Filtrirane stavke označene, berbe, medijan cijene, najčešća čaša.
- **Podrum** – moje recenzije (uređivanje i brisanje), jezik, zadana privatnost.
- Podaci se spremaju na uređaj (slike etiketa u pregledniku u IndexedDB). **Vina s oznakom „primjer” i recenzije drugih ljudi su izmišljeni demo podaci** (`src/data/seed.ts`).

## Pokretanje

```bash
npm install
npx expo start
```

Na mobitelu otvori aplikaciju **Expo Go** i skeniraj QR kod. Web inačica: `npx expo start --web`.

Web build u jednoj HTML datoteci (za pregled preko linka):

```bash
npm run build:web
```

Rezultat je `dist-single/index.html`.

Provjere: `npx tsc --noEmit` i `npx expo lint`.

## Struktura

- `src/app/` – ekrani (Expo Router): `(tabs)/index` recenzija, `pronadji`, `trazi`, `podrum`, `vino/[id]`, `recenzija/[id]`, `novo-vino`
- `src/data/form.ts` – obrazac: sve stavke, ponuđeni odgovori i opisi na HR i EN, razine, vrste vina, cijene
- `src/data/glasses.ts` – oblici čaša i boje vina
- `src/data/seed.ts` – demo vina i recenzije
- `src/logic/` – medijan, raspodjela, profil vina i pravila tražilice
- `src/store/` – stanje aplikacije (zustand, spremanje na uređaj)
- `src/components/` – kotač, čaša, obrazac recenzije, popisi
- `scripts/make-icons.js` – ikone iz loga; `scripts/inline-web.mjs` – web u jednoj datoteci

## Web aplikacija na GitHub Pages

Svaki push na granu `main` automatski izgradi i objavi web aplikaciju (`.github/workflows/pages.yml`) na
**https://sirrikard38-wq.github.io/batonnage/**. Jednom treba uključiti: GitHub → Settings → Pages → Source: **GitHub Actions**.

Na mobitelu: otvori adresu, pa **Dodaj na početni zaslon** (iPhone: Safari → Dijeli → Dodaj na početni zaslon; Android: Chrome → izbornik → Instaliraj aplikaciju / Dodaj na početni zaslon). Aplikacija se tada otvara kao prava aplikacija, s ikonom.

Lokalno isto: `EXPO_BASE_URL=/batonnage npx expo export --platform web && EXPO_BASE_URL=/batonnage node scripts/pages.mjs`.

## Kasnije

- Zajednička baza (medijan svih korisnika), prijava mailom i sinkronizacija između uređaja.
- Prepoznavanje teksta s etikete (OCR).
