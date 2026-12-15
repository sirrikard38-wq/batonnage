// Nagib mobitela lijevo-desno (u stupnjevima, ±30) za žive pozadine.
// Android i ostali preglednici javljaju nagib bez pitanja; iPhone/iPad traže dopuštenje,
// a ono se smije zatražiti samo na dodir (zato ga traži gumb u postavkama ili prvi dodir nakon uključivanja).

type OrientationCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

let target = 0;
let shown = 0;
let rollTarget = 0;
let rollShown = 0;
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
const onOrient = (e: DeviceOrientationEvent) => {
  if (e.gamma == null || e.beta == null) return;
  orientAt = Date.now();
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
};

// Rezerva: ako preglednik ne šalje orijentaciju, smjer gore se čita iz ubrzanja s gravitacijom.
// (iPhone i Android imaju suprotne predznake – mobitel se drži vrhom prema gore, pa se to izjednači.)
const onMotion = (e: DeviceMotionEvent) => {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null || a.y == null) return;
  motionAt = Date.now();
  if (Date.now() - orientAt < 1500) return;
  let ax = a.x;
  let ay = a.y;
  const az = a.z ?? 0;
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
/**
 * iPhone/iPad: zatraži dopuštenje za nagib na prvi dodir bilo gdje u aplikaciji (preglednik ga dopušta
 * samo iz dodira). Ishod se javlja jednom; drugdje nagib odmah radi bez pitanja.
 */
export function armTiltPrompt(done: (ok: boolean) => void) {
  if (typeof window === 'undefined') return;
  if (!tiltNeedsPermission()) {
    startTilt();
    return;
  }
  if (armed || granted) return;
  armed = true;
  let tries = 0;
  const once = () => {
    void askTilt().then((ok) => {
      tries++;
      if (ok || tries >= 3) {
        window.removeEventListener('touchend', once, true);
        window.removeEventListener('click', once, true);
      }
      if (ok) done(true);
    });
  };
  window.addEventListener('touchend', once, true);
  window.addEventListener('click', once, true);
}

/** Prestani slušati i vrati pozadinu u mirni položaj. */
export function stopTilt() {
  if (!listening || typeof window === 'undefined') return;
  listening = false;
  window.removeEventListener('deviceorientation', onOrient);
  window.removeEventListener('devicemotion', onMotion);
  target = 0;
  rollTarget = 0;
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
