# Bâtonnage

Vinski dnevnik i degustacijske recenzije. Korisnik bira vino i čašu iz koje pije, ispunjava obrazac po kategorijama **Vidno, Mirisno, Okusno i Zaključno**, a aplikacija za svako vino pokazuje **medijan svih recenzija** i omogućuje traženje vina po bilo kojoj stavci obrasca.

Aplikacija je napravljena u **Expo (React Native)** – jedan kod za iPhone, Android i web. Jezici: hrvatski i engleski.

## Što radi u ovoj verziji (prototip 1)

- **Recenzija** – odabir vina ili upis novog (naziv, proizvođač, sorta, podrijetlo, vrsta), zatim berba, alkohol i raspon cijene. Na vrhu se bira čaša (10 oblika) koja se prikazuje u kotaču i puni razmjerno broju ispunjenih stavki. Razine Početnik / Amater / Profesionalac. Kategorije se listaju prstom lijevo-desno ili dodirom na kotač.
- **Pronađi** – traženje vina po nazivu, sorti ili proizvođaču (skeniranje etikete stiže u sljedećoj verziji).
- **Traži** – kriteriji iz cijelog obrasca te vrsta, cijena i čaša; predlošci (gotovi i vlastiti). Vino mora imati sve kriterije, a unutar kriterija vrijedi bilo koji odabrani odgovor (za višestruke odgovore može i „sve odabrane”).
- **Stranica vina** – isti kotač, sve stavke s medijanom i raspodjelom odgovora, filtrirane stavke označene, berbe, medijan cijene, najčešća čaša.
- **Podrum** – moje recenzije (uređivanje i brisanje), jezik, zadana privatnost.
- Podaci se spremaju na uređaj. **Vina s oznakom „primjer” i recenzije drugih ljudi su izmišljeni demo podaci** (`src/data/seed.ts`).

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

## Sljedeći koraci

1. **Supabase** (EU poslužitelj): prijava mailom, zajednička baza vina i recenzija, sinkronizacija između uređaja, javne i privatne recenzije.
2. **Skeniranje etikete**: kamera i čitanje teksta na uređaju, traženje vina po pročitanom nazivu, novo vino ako ga nema.
3. Gradnja za trgovine preko EAS (Apple Developer i Google Play računi).
