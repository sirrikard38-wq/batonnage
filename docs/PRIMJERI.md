# Primjeri (izmišljena vina i recenzije) – UKLONITI prije prave objave

Privremeno su vraćeni da se u Traži vidi kako rade recenzije, medijan i filteri.
U aplikaciji imaju zlatnu oznaku **PRIMJER**; id im počinje s `demo-`, a recenzije imaju `mine: false`.

| id | Vino | Proizvođač | Sorta | Regija | Vrsta | Recenzija |
|---|---|---|---|---|---|---|
| `demo-grasevina` | Graševina | Vinarija Brijeg | Graševina | Slavonija | bijelo | 31 |
| `demo-posip` | Pošip | Otok Vina | Pošip | Dalmacija | bijelo | 12 |
| `demo-malvazija` | Malvazija | Podrum Kamen | Malvazija istarska | Istra | bijelo | 22 |
| `demo-rose` | Rosé | Vinarija Brijeg | Frankovka | Slavonija | rosé | 7 |
| `demo-plavac` | Plavac mali | Kuća Rt | Plavac mali | Dalmacija | crno | 40 |
| `demo-teran` | Teran | Crvena Zemlja | Teran | Istra | crno | 15 |
| `demo-muskat` | Muškat žuti | Vinarija Brijeg | Muškat žuti | Slavonija | desertno | 9 |
| `demo-pjenusac` | Pjenušac Brut | Podrum Kamen | Chardonnay, Pinot crni | Plešivica | pjenušavo | 14 |

Ukupno 8 vina i 150 izmišljenih recenzija (stvaraju se u `src/data/seed.ts`).

## Kako ih ukloniti

1. U `src/data/seed.ts` postaviti `SHOW_DEMO = false` – primjeri i njihove recenzije nestaju iz Traži,
   Nove recenzije i stranice vina, a napomena o primjerima iz Traži.
2. (Kasnije, za čišći kod) obrisati `DEMO` popis i `build()` u `seed.ts`, `DemoTag` u `src/components/ui.tsx`
   i njegova mjesta (`WineList.tsx`, `trazi.tsx`, `vino/[id].tsx`), te prijevode `demo` i `demoNote`.

Ako je korisnik sam napisao recenziju za vino-primjer, to vino je već prepisano u njegova vina
(`migrateDemo` u `src/store/index.ts`) i ostaje mu i nakon uklanjanja primjera.
