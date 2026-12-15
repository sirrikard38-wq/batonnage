# Bâtonnage za iPhone (omotač)

Mala prava iPhone aplikacija koja unutra prikazuje web aplikaciju s
<https://sirrikard38-wq.github.io/batonnage/>.

**Zašto:** u Safariju i s ikone na početnom zaslonu iPhone ne pamti trajno dopuštenje za
pokret i orijentaciju, pa svaki put ponovno pita. U ovoj aplikaciji nagib odobrava sama
aplikacija (`modules/motion-webview/ios/MotionWebView.swift`), pa **iPhone nikad ne pita**.

Sve ostalo dolazi s weba: svaka nova verzija objavljena na GitHub Pagesu odmah je i u
aplikaciji. Novu iPhone verziju treba izgraditi samo kad se mijenja sam omotač.

## Što treba nabaviti (jednom)

1. **Apple Developer Program** – <https://developer.apple.com/programs/enroll/>
   (99 USD godišnje, Apple ID s uključenom dvostrukom provjerom). Odobrenje traje do 48 sati.
2. **Expo račun** (besplatan) – <https://expo.dev/signup>. Expo gradi aplikaciju u oblaku,
   pa **Mac nije potreban**.
3. Na bilo kojem računalu (Windows, Mac ili Linux): **Node.js LTS** – <https://nodejs.org>.
4. Na iPhoneu: aplikacija **TestFlight** iz App Storea.

## Izgradnja i instalacija

U terminalu (na Windowsu: PowerShell), u mapi `ios-shell` ovog repozitorija:

```bash
npm install
```

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

(`init` poveže projekt s tvojim Expo računom i u `app.json` upiše `projectId`.)

```bash
npx eas-cli@latest build --platform ios --profile production
```

Kad pita, prijavi se Apple ID-jem i pusti da EAS sam napravi certifikate. Izgradnja traje
oko 15–30 minuta.

```bash
npx eas-cli@latest submit --platform ios --latest
```

Ovo šalje aplikaciju u App Store Connect / TestFlight (prvi put napravi i zapis aplikacije).

Zatim na <https://appstoreconnect.apple.com> → tvoja aplikacija → **TestFlight** → dodaj
sebe kao internog testera. Na iPhoneu otvori pozivnicu u TestFlightu i instaliraj Bâtonnage.

## Dobro je znati

- **TestFlight inačica vrijedi 90 dana.** Nakon toga ponovi `build` i `submit` (ili objavi
  aplikaciju u App Storeu, pa nema isteka).
- **Oznaka aplikacije** (`ios.bundleIdentifier` u `app.json`, sada `app.batonnage.ios`) mora
  biti jedinstvena na cijelom App Storeu. Ako je zauzeta, promijeni je npr. u
  `hr.tvojeime.batonnage`.
- Kamera i galerija (slika etikete) pitaju **jednom**, kao svaka iPhone aplikacija; poslije
  više ne.
- Analize i postavke spremaju se u samoj aplikaciji, odvojeno od Safarija. Ono što je
  spremljeno u Safariju ne prenosi se samo od sebe.

## Kako je složeno

- `App.tsx` – cijeli ekran je `MotionWebView` s adresom web aplikacije.
- `modules/motion-webview/` – lokalni Expo modul (Swift):
  - odobrava pokret i orijentaciju bez pitanja (`requestDeviceOrientationAndMotionPermissionFor`);
  - stranica je unutar sigurnog dijela ekrana (ispod izreza, iznad crte za početni zaslon);
  - poveznice na druge stranice otvaraju se u Safariju;
  - ako iOS ugasi sadržaj zbog memorije, stranica se sama ponovno učita.
- Mape `ios/` i `android/` se ne spremaju: Expo ih napravi sam pri izgradnji.
