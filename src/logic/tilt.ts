// Nagib mobitela lijevo-desno (u stupnjevima, ±30) za žive pozadine.
// Android i ostali preglednici javljaju nagib bez pitanja; iPhone/iPad traže dopuštenje,
// a ono se smije zatražiti samo na dodir (zato ga traži gumb u postavkama ili prvi dodir nakon uključivanja).

type OrientationCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

let target = 0;
let shown = 0;
let rollTarget = 0;
let rollShown = 0;
// puni okret oko osi kroz zaslon (−180…180°; 180 = mobitel naopako) – za vino u čaši koje može i kapati
let fullTarget = 0;
let fullShown = 0;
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

/** Što ne valja s nagibom (za kratku poruku korisniku): iPhone ga je zabranio ili ga je dopustio, a podaci ne stižu. */
export type TiltProblem = 'denied' | 'silent' | null;
let problem: TiltProblem = null;
const listeners = new Set<(p: TiltProblem) => void>();
function setProblem(p: TiltProblem) {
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
const onOrient = (e: DeviceOrientationEvent) => {
  if (e.gamma == null || e.beta == null) return;
  orientAt = Date.now();
  alive();
  const b = (e.beta * Math.PI) / 180;
  const g = (e.gamma * Math.PI) / 180;
  const x = Math.sin(g) * Math.cos(b);
  const y = Math.sin(b);
  const roll = (Math.atan2(x, Math.max(1e-4, y)) * 180) / Math.PI;
  const up = Math.min(1, Math.max(0, (Math.abs(e.beta) - 55) / 25));
  const k = up * up * (3 - 2 * up);
  target = Math.max(-30, Math.min(30, (1 - k) * e.gamma + k * roll));
  const held = Math.min(1, Math.max(0, (e.beta - 15) / 20));
  rollTarget = Math.max(-45, Math.min(45, roll)) * held * held * (3 - 2 * held);
  // puni okret: kad mobitel leži (gravitacija kroz zaslon), smjer se ne zna – ostaje zadnji
  if (Math.hypot(x, y) > 0.3) fullTarget = (Math.atan2(x, y) * 180) / Math.PI;
};

// Rezerva: ako preglednik ne šalje orijentaciju, smjer gore se čita iz ubrzanja s gravitacijom.
// (iPhone i Android imaju suprotne predznake – mobitel se drži vrhom prema gore, pa se to izjednači.)
const onMotion = (e: DeviceMotionEvent) => {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null || a.y == null) return;
  motionAt = Date.now();
  alive();
  if (Date.now() - orientAt < 1500) return;
  let ax = a.x;
  let ay = a.y;
  const az = a.z ?? 0;
  // puni okret iz gravitacije (iPhone javlja suprotne predznake od Androida)
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);
  const fx = ios ? -ax : ax;
  const fy = ios ? -ay : ay;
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
  const dt = lastAt ? Math.min(0.1, (now - lastAt) / 1000) : 0.016;
  lastAt = now;
  shown += (target - shown) * Math.min(1, dt * 4);
  rollShown += (rollTarget - rollShown) * Math.min(1, dt * 3);
  // najkraćim putem (preko ±180°), da okret naopako ne „vrti” vino unatrag
  let d = fullTarget - fullShown;
  d -= Math.round(d / 360) * 360;
  fullShown += d * Math.min(1, dt * 4);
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
  window.addEventListener('deviceorientation', onOrient);
  window.addEventListener('devicemotion', onMotion);
}

/** Zatraži dopuštenje (mora se zvati iz dodira) i počni slušati. */
export async function askTilt(): Promise<boolean> {
  const ctor = typeof DeviceOrientationEvent === 'undefined' ? null : (DeviceOrientationEvent as unknown as OrientationCtor);
  if (!tiltNeedsPermission() || !ctor?.requestPermission) {
    startTilt();
    return true;
  }
  // iPhone: dopuštenje za orijentaciju i za kretanje traži se istim dodirom (obično je to jedno pitanje)
  const motion = typeof DeviceMotionEvent === 'undefined' ? null : (DeviceMotionEvent as unknown as OrientationCtor);
  const asks = [ctor.requestPermission(), motion?.requestPermission ? motion.requestPermission() : Promise.resolve('denied' as const)];
  const res = await Promise.all(asks.map((p) => p.catch(() => 'denied' as const)));
  if (!res.includes('granted')) return false;
  granted = true;
  startTilt();
  return true;
}

let armed = false;
/** iPhone: kakvu je odluku o nagibu već donio za ovu stranicu (bez pitanja; bez dodira iPhone ne pita, samo odgovori ako zna). */
async function decided(): Promise<'granted' | 'denied' | null> {
  const ctor = typeof DeviceOrientationEvent === 'undefined' ? null : (DeviceOrientationEvent as unknown as OrientationCtor);
  if (!ctor?.requestPermission) return null;
  try {
    return await ctor.requestPermission();
  } catch {
    return null; // još nije odlučeno: pitat će se na prvi dodir
  }
}
/**
 * Nagib za žive pozadine: senzori se slušaju odmah. iPhone/iPad prvo kažu je li nagib već dopušten
 * (tada radi bez ikakvog pitanja); ako nije, pita se na prvi dodir bilo gdje u aplikaciji (preglednik
 * dopušta pitanje samo iz dodira). Ako iPhone odbije ili dopusti, a podaci ne stižu, javlja se poteškoća.
 */
export function armTiltPrompt(done: (ok: boolean) => void) {
  if (typeof window === 'undefined') return;
  startTilt();
  if (!tiltNeedsPermission() || armed || granted) return;
  armed = true;
  let tries = 0;
  let settled = false;
  const stop = () => {
    window.removeEventListener('touchend', once, true);
    window.removeEventListener('click', once, true);
  };
  const ok = () => {
    if (settled) return;
    settled = true;
    granted = true;
    stop();
    done(true);
    // dopušteno, a nakon nekoliko sekundi još nema podataka – reci korisniku
    setTimeout(() => {
      if (!orientAt && !motionAt) setProblem('silent');
    }, 4000);
  };
  const once = () => {
    if (settled) return;
    void askTilt().then((yes) => {
      tries++;
      if (yes) ok();
      else if (tries >= 2) {
        stop();
        setProblem('denied');
      }
    });
  };
  window.addEventListener('touchend', once, true);
  window.addEventListener('click', once, true);
  void decided().then((d) => {
    if (d === 'granted') ok();
  });
}

/** Prestani slušati i vrati pozadinu u mirni položaj. */
export function stopTilt() {
  if (!listening || typeof window === 'undefined') return;
  listening = false;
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
