// Nagib mobitela lijevo-desno (u stupnjevima, ±30) za žive pozadine.
// Android i ostali preglednici javljaju nagib bez pitanja; iPhone/iPad traže dopuštenje,
// a ono se smije zatražiti samo na dodir (zato odmah nakon naslova kartica pita s gumbom „Dopusti”).

type OrientationCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

let target = 0;
let shown = 0;
let rollTarget = 0;
let rollShown = 0;
// puni okret oko osi kroz zaslon (−180…180°; 180 = mobitel naopako) – za vino u čaši koje može i kapati
let fullTarget = 0;
let fullShown = 0;
// brzina stvarnog naginjanja oko osi kroz zaslon (°/s, izglađena preko ~0,1 s): pri brzom njihanju vino poteče brže
let fullSeen = 0;
let rateShown = 0;
let rateAt = 0;
// koliko gravitacije leži u ravnini zaslona (0 = mobitel leži, 1 = uspravan): dok mobitel gotovo leži, i sitan
// pomak jako zakrene „dolje”, pa se to ne računa kao brzo naginjanje
let plane = 1;
let lastAt = 0;
let listening = false;

// Nagib lijevo-desno: dok se mobitel drži u ruci (ili leži), to je nagib oko duže osi (gamma) – naginjanje
// naprijed-natrag (beta) ga ne mijenja. Kad je mobitel gotovo uspravan, gamma zavarava, pa se tada uzima
// zakret oko osi kroz zaslon (smjer stvarnog „dolje” u ravnini zaslona). Između se ta dva glatko pretapaju.
// „Volan” (roll): samo zakret oko osi kroz zaslon, kao kad se mobitel okreće kao volan dok se drži normalno
// (donji brid paralelan s podom = 0). Naginjanje naprijed-natrag i oko duže osi ga ne mijenjaju; kad mobitel
// leži (gotovo vodoravno), volan nema smisla pa je 0.
let orientAt = 0;
let motionAt = 0;
let granted = false;
// Ubrzanje mobitela bez gravitacije (m/s²) u koordinatama zaslona: x udesno, z iz zaslona prema korisniku.
// Kad se mobitel vrti u malom krugu (kao čaša u ruci), ono se vrti – vino u čaši se tada zavrti.
let accX = 0;
let accZ = 0;
let accAt = 0;

/** Što ne valja s nagibom (za kratku poruku korisniku): iPhone ga je zabranio ili ga je dopustio, a podaci ne stižu. */
export type TiltProblem = 'denied' | 'silent' | null;
let problem: TiltProblem = null;
const listeners = new Set<(p: TiltProblem) => void>();
// Poteškoće se javljaju samo kad je korisnik sam upravo uključio „Pristup pokretu” u postavkama – inače
// aplikacija o nagibu ne pokazuje ništa (ni pri ulasku, ni kasnije).
let explain = false;
/** Javljaj poteškoće s nagibom (true: korisnik je u postavkama odabrao „Da”; false: poruka je pročitana). */
export function explainTilt(on: boolean) {
  explain = on;
  if (!on) setProblem(null);
}
/**
 * Prati li aplikacija stvarno pokret mobitela: „Pristup pokretu” je uključen, a senzor je javio podatke. Nije kad je
 * postavka isključena, kad dopuštenje nije dano ili kad uređaj senzora nema.
 */
export const tiltWorks = () => listening && (orientAt > 0 || motionAt > 0);
/** Je li nagib već dopušten (nema više što pitati). */
export const tiltGranted = () => granted;
function setProblem(p: TiltProblem) {
  if (p && !explain) return;
  if (problem === p) return;
  problem = p;
  listeners.forEach((f) => f(p));
}
/** Prati poteškoće s nagibom; vraća funkciju za odjavu. */
export function onTiltProblem(f: (p: TiltProblem) => void) {
  listeners.add(f);
  if (problem) f(problem);
  return () => void listeners.delete(f);
}
// čim stignu prvi podaci, nagib sigurno radi
function alive() {
  if (!granted) granted = true;
  if (problem) setProblem(null);
}
// Za koliko je slika na zaslonu zakrenuta u odnosu na mobitel (0 uspravno, 90 / −90 vodoravno, 180 naopako).
// Senzori javljaju položaj mobitela, a pozadine trebaju „dolje” na zaslonu – kad se slika okrene u vodoravni
// položaj, smjer se preračuna, pa vino u čaši i dalje stoji vodoravno.
let angle = 0;
function readAngle() {
  if (typeof window === 'undefined') return;
  const so = (typeof screen !== 'undefined' ? (screen as Screen & { orientation?: { angle?: number } }).orientation : undefined) || undefined;
  const wo = (window as unknown as { orientation?: number }).orientation;
  let a = typeof so?.angle === 'number' ? so.angle : typeof wo === 'number' ? wo : 0;
  if (a > 180) a -= 360;
  angle = a;
}
/** Smjer „gore” iz koordinata mobitela u koordinate zaslona (x desno, y gore). */
function toScreen(ux: number, uy: number): [number, number] {
  if (!angle) return [ux, uy];
  const t = (angle * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [ux * c - uy * s, ux * s + uy * c];
}

const onOrient = (e: DeviceOrientationEvent) => {
  if (e.gamma == null || e.beta == null) return;
  orientAt = Date.now();
  alive();
  const b = (e.beta * Math.PI) / 180;
  const g = (e.gamma * Math.PI) / 180;
  // smjer „gore” u koordinatama mobitela, pa u koordinatama zaslona
  const uz = Math.cos(b) * Math.cos(g);
  const [sx, sy] = toScreen(-Math.cos(b) * Math.sin(g), Math.sin(b));
  const x = -sx;
  const y = sy;
  // nagib naprijed-natrag i lijevo-desno gledano sa zaslona (uspravno = isto kao beta/gamma mobitela)
  const beta = angle ? (Math.asin(Math.max(-1, Math.min(1, sy))) * 180) / Math.PI : e.beta;
  const gamma = angle ? (Math.atan2(x, Math.abs(uz)) * 180) / Math.PI : e.gamma;
  const roll = (Math.atan2(x, Math.max(1e-4, y)) * 180) / Math.PI;
  const up = Math.min(1, Math.max(0, (Math.abs(beta) - 55) / 25));
  const k = up * up * (3 - 2 * up);
  target = Math.max(-30, Math.min(30, (1 - k) * gamma + k * roll));
  const held = Math.min(1, Math.max(0, (beta - 15) / 20));
  rollTarget = Math.max(-45, Math.min(45, roll)) * held * held * (3 - 2 * held);
  // puni okret: kad mobitel leži (gravitacija kroz zaslon), smjer se ne zna – ostaje zadnji
  plane = Math.hypot(x, y);
  if (plane > 0.3) fullTarget = (Math.atan2(x, y) * 180) / Math.PI;
};

// Rezerva: ako preglednik ne šalje orijentaciju, smjer gore se čita iz ubrzanja s gravitacijom.
// (iPhone i Android imaju suprotne predznake – mobitel se drži vrhom prema gore, pa se to izjednači.)
const onMotion = (e: DeviceMotionEvent) => {
  // ubrzanje bez gravitacije (za vrtnju vina) – i kad orijentacija stiže zasebno
  const la = e.acceleration;
  if (la && la.x != null && la.z != null) {
    const [lx] = toScreen(la.x, la.y ?? 0);
    // (iPhone javlja suprotne predznake od Androida, kao i kod gravitacije niže)
    const flip = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent) ? -1 : 1;
    accX = lx * flip;
    accZ = la.z * flip;
    accAt = Date.now();
  }
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null || a.y == null) return;
  motionAt = Date.now();
  alive();
  if (Date.now() - orientAt < 1500) return;
  // u koordinatama zaslona (kad je slika okrenuta u vodoravni položaj)
  let [ax, ay] = toScreen(a.x, a.y);
  const az = a.z ?? 0;
  // puni okret iz gravitacije (iPhone javlja suprotne predznake od Androida)
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);
  const fx = ios ? -ax : ax;
  const fy = ios ? -ay : ay;
  plane = Math.min(1, Math.hypot(fx, fy) / 9.81);
  if (Math.hypot(fx, fy) > 3) fullTarget = (Math.atan2(-fx, fy) * 180) / Math.PI;
  if (ay < 0) {
    ax = -ax;
    ay = -ay;
  }
  const m = Math.hypot(ax, ay, az) || 9.81;
  const roll = (Math.atan2(-ax, Math.max(1e-3, ay)) * 180) / Math.PI;
  const held = Math.min(1, Math.max(0, (ay / m - 0.26) / 0.32));
  const hs = held * held * (3 - 2 * held);
  rollTarget = Math.max(-45, Math.min(45, roll)) * hs;
  target = Math.max(-30, Math.min(30, (Math.asin(Math.max(-1, Math.min(1, -ax / m))) * 180) / Math.PI));
};

/** Stanje nagiba za postavke: stižu li podaci, odakle i koliki su. */
export function tiltInfo() {
  const now = Date.now();
  const live = now - orientAt < 1500 || now - motionAt < 1500;
  const embedded = typeof window !== 'undefined' && window.self !== window.top;
  return { live, listening, granted, embedded, needs: tiltNeedsPermission(), roll: Math.round(rollShown), lat: Math.round(shown) };
}

// izglađivanje ide po stvarnom vremenu, pa je jednako bez obzira na to koliko ga dijelova aplikacije čita
function advance() {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const real = lastAt ? (now - lastAt) / 1000 : 0;
  const dt = lastAt ? Math.min(0.1, real) : 0.016;
  lastAt = now;
  // brzina naginjanja mjeri se od svog zadnjeg mjerenja (više dijelova aplikacije čita nagib u istoj sličici)
  const since = rateAt ? (now - rateAt) / 1000 : 0;
  if (!rateAt || since > 0.25) {
    // nakon stanke (kartica u pozadini, pozadina nije crtana) nema „brzog naginjanja” – samo se uskladi
    fullSeen = fullTarget;
    rateShown = 0;
    rateAt = now;
  } else if (since >= 0.008) {
    let dr = fullTarget - fullSeen;
    dr -= Math.round(dr / 360) * 360;
    fullSeen = fullTarget;
    rateAt = now;
    const upright = Math.max(0, Math.min(1, (plane - 0.3) / 0.25));
    rateShown += (Math.min(720, Math.abs(dr) / since) * upright - rateShown) * Math.min(1, since * 10);
  }
  shown += (target - shown) * Math.min(1, dt * 4);
  rollShown += (rollTarget - rollShown) * Math.min(1, dt * 3);
  // najkraćim putem (preko ±180°), da okret naopako ne „vrti” vino unatrag
  let d = fullTarget - fullShown;
  d -= Math.round(d / 360) * 360;
  // (brže za mobitelom – vino u čaši ne smije kasniti za nagibom)
  fullShown += d * Math.min(1, dt * 9);
  fullShown -= Math.round(fullShown / 360) * 360;
}

/** Treba li ovaj preglednik dopuštenje za nagib: samo iPhone/iPad stvarno pitaju (Chrome ima istu funkciju, ali ne pita). */
export function tiltNeedsPermission(): boolean {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') return false;
  if (typeof (DeviceOrientationEvent as unknown as OrientationCtor).requestPermission !== 'function') return false;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios;
}

/** Počni slušati nagib (bez pitanja; na iPhoneu radi tek nakon dopuštenja). */
export function startTilt() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  readAngle();
  window.addEventListener('orientationchange', readAngle);
  window.addEventListener('resize', readAngle);
  window.addEventListener('deviceorientation', onOrient);
  window.addEventListener('devicemotion', onMotion);
}

export type TiltAnswer = 'granted' | 'denied' | 'nogesture';
let asking: Promise<TiltAnswer> | null = null;
// dopušteno, a nakon nekoliko sekundi još nema podataka – reci korisniku
function watchSilent() {
  setTimeout(() => {
    if (!orientAt && !motionAt) setProblem('silent');
  }, 4000);
}
/**
 * Zatraži dopuštenje i počni slušati. Mora se zvati izravno iz dodira (gumb „Dopusti”).
 * Odgovor: 'granted', 'denied' (iPhone je stvarno odbio) ili 'nogesture' – iPhone nije htio ni pitati jer
 * poziv nije došao iz dodira; to NIJE odbijanje i ne javlja se kao poteškoća.
 */
export function askTilt(): Promise<TiltAnswer> {
  const ctor = typeof DeviceOrientationEvent === 'undefined' ? null : (DeviceOrientationEvent as unknown as OrientationCtor);
  if (!tiltNeedsPermission() || !ctor?.requestPermission || granted) {
    startTilt();
    return Promise.resolve('granted');
  }
  // jedan dodir = jedno pitanje (dvostruki poziv iz istog dodira iPhone bi odbio)
  if (asking) return asking;
  // iPhone ima jedno dopuštenje za „pokret i orijentaciju”. Traži se JEDNIM zahtjevom (orijentacija); zahtjev za
  // kretanje ide tek nakon odgovora i samo ako je dopušteno (tada iPhone više ne pita) – dva zahtjeva odjednom
  // znala su se sudariti s onim što korisnik u tom trenutku radi.
  const motion = typeof DeviceMotionEvent === 'undefined' ? null : (DeviceMotionEvent as unknown as OrientationCtor);
  const one = (f: () => Promise<'granted' | 'denied'>): Promise<TiltAnswer> => {
    try {
      return f().then((r) => r, () => 'nogesture' as const);
    } catch {
      return Promise.resolve('nogesture' as const);
    }
  };
  asking = one(() => (ctor.requestPermission as () => Promise<'granted' | 'denied'>)()).then((res): TiltAnswer => {
    asking = null;
    if (res === 'granted') {
      granted = true;
      startTilt();
      watchSilent();
      if (motion?.requestPermission) void one(() => (motion.requestPermission as () => Promise<'granted' | 'denied'>)());
      return 'granted';
    }
    if (res === 'denied') setProblem('denied');
    return res;
  });
  return asking;
}

/** iPhone: kakvu je odluku o nagibu već donio za ovu stranicu (bez pitanja; bez dodira iPhone ne pita, samo odgovori ako zna). */
async function decided(): Promise<'granted' | 'denied' | null> {
  const ctor = typeof DeviceOrientationEvent === 'undefined' ? null : (DeviceOrientationEvent as unknown as OrientationCtor);
  if (!ctor?.requestPermission) return null;
  try {
    return await ctor.requestPermission();
  } catch {
    return null; // još nije odlučeno: treba pitati dodirom
  }
}

/**
 * Što s nagibom pri ulasku u aplikaciju, bez ikakvog pitanja: 'none' (ovaj uređaj ne traži dopuštenje),
 * 'granted' (već dopušteno – radi odmah), 'denied' (iPhone je zabranio) ili 'ask' (treba pitati gumbom).
 */
let deciding: Promise<'granted' | 'denied' | null> | null = null;
export async function tiltDecision(): Promise<'none' | 'granted' | 'denied' | 'ask'> {
  if (typeof window === 'undefined') return 'none';
  startTilt();
  if (!tiltNeedsPermission()) return 'none';
  if (granted) return 'granted';
  // pitanje je upravo na ekranu: pričekaj odgovor (bez drugog zahtjeva dok prvi traje)
  if (asking) {
    const r = await asking;
    return r === 'nogesture' ? 'ask' : r;
  }
  // svi koji pitaju u isto vrijeme (pozadine kartica, kartica s pitanjem) dijele jedan upit
  if (!deciding) deciding = decided().finally(() => (deciding = null));
  const d = await deciding;
  if (d === 'granted') {
    granted = true;
    watchSilent();
    return 'granted';
  }
  if (d === 'denied') {
    setProblem('denied');
    return 'denied';
  }
  return 'ask';
}

/** Nagib za žive pozadine: senzori se slušaju odmah; ako je iPhone već dopustio, radi bez pitanja. (Pita kartica nakon naslova.) */
export function armTiltPrompt(done: (ok: boolean) => void) {
  if (typeof window === 'undefined') return;
  startTilt();
  if (!tiltNeedsPermission() || granted) return;
  void tiltDecision().then((d) => {
    if (d === 'granted') done(true);
  });
}

/** Prestani slušati i vrati pozadinu u mirni položaj. */
export function stopTilt() {
  if (!listening || typeof window === 'undefined') return;
  listening = false;
  window.removeEventListener('orientationchange', readAngle);
  window.removeEventListener('resize', readAngle);
  window.removeEventListener('deviceorientation', onOrient);
  window.removeEventListener('devicemotion', onMotion);
  target = 0;
  rollTarget = 0;
  fullTarget = 0;
}

/** Trenutni (već izglađeni) nagib u stupnjevima, bez pomicanja vremena – za one koji ga samo čitaju. */
export const currentTilt = () => shown;

/** Nagib lijevo-desno, glatko (stupnjevi, ±30). */
export function readTilt(): number {
  advance();
  return shown;
}

/** Okret mobitela kao volana, glatko (stupnjevi, ±45; + = udesno). */
export function readRoll(): number {
  advance();
  return rollShown;
}

/** Puni okret mobitela oko osi kroz zaslon, glatko (stupnjevi, −180…180; 0 = uspravno, ±180 = naopako). */
export function readFullRoll(): number {
  advance();
  return fullShown;
}

/** Isti okret bez izglađivanja – kamo mobitel stvarno gleda upravo sada. */
export function readFullRollRaw(): number {
  return fullTarget;
}

/**
 * Ubrzanje mobitela bez gravitacije (m/s²): x udesno po zaslonu, z iz zaslona prema korisniku. Zastario
 * podatak (senzor šuti ili nije dopušten) je 0 – vino tada samo prati nagib.
 */
export function readAccel(): { x: number; z: number } {
  if (!accAt || Date.now() - accAt > 300) return { x: 0, z: 0 };
  return { x: accX, z: accZ };
}

/** Koliko se brzo mobitel upravo naginje oko osi kroz zaslon (°/s; mirno držanje je blizu 0, brzo njihanje preko 100). */
export function readRollRate(): number {
  advance();
  return rateShown;
}
