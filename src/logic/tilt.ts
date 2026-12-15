// Nagib mobitela lijevo-desno (u stupnjevima, ±30) za žive pozadine.
// Android i ostali preglednici javljaju nagib bez pitanja; iPhone/iPad traže dopuštenje,
// a ono se smije zatražiti samo na dodir (zato ga traži gumb u postavkama ili prvi dodir nakon uključivanja).

type OrientationCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

let target = 0;
let shown = 0;
let listening = false;

// Nagib lijevo-desno: dok se mobitel drži u ruci (ili leži), to je nagib oko duže osi (gamma) – naginjanje
// naprijed-natrag (beta) ga ne mijenja. Kad je mobitel gotovo uspravan, gamma zavarava, pa se tada uzima
// zakret oko osi kroz zaslon (smjer stvarnog „dolje” u ravnini zaslona). Između se ta dva glatko pretapaju.
const onOrient = (e: DeviceOrientationEvent) => {
  if (e.gamma == null || e.beta == null) return;
  const b = (e.beta * Math.PI) / 180;
  const g = (e.gamma * Math.PI) / 180;
  const x = Math.sin(g) * Math.cos(b);
  const y = Math.sin(b);
  const roll = (Math.atan2(x, Math.max(1e-4, y)) * 180) / Math.PI;
  const up = Math.min(1, Math.max(0, (Math.abs(e.beta) - 55) / 25));
  const k = up * up * (3 - 2 * up);
  target = Math.max(-30, Math.min(30, (1 - k) * e.gamma + k * roll));
};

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
}

/** Zatraži dopuštenje (mora se zvati iz dodira) i počni slušati. */
export async function askTilt(): Promise<boolean> {
  const ctor = typeof DeviceOrientationEvent === 'undefined' ? null : (DeviceOrientationEvent as unknown as OrientationCtor);
  if (!tiltNeedsPermission() || !ctor?.requestPermission) {
    startTilt();
    return true;
  }
  try {
    if ((await ctor.requestPermission()) !== 'granted') return false;
  } catch {
    return false;
  }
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
  if (armed || listening) return;
  armed = true;
  const once = () => {
    window.removeEventListener('touchend', once, true);
    window.removeEventListener('click', once, true);
    void askTilt().then(done);
  };
  window.addEventListener('touchend', once, true);
  window.addEventListener('click', once, true);
}

/** Prestani slušati i vrati pozadinu u mirni položaj. */
export function stopTilt() {
  if (!listening || typeof window === 'undefined') return;
  listening = false;
  window.removeEventListener('deviceorientation', onOrient);
  target = 0;
}

/** Trenutni (već izglađeni) nagib u stupnjevima, bez pomicanja vremena – za one koji ga samo čitaju. */
export const currentTilt = () => shown;

/** Trenutni nagib, glatko (dt u sekundama). */
export function readTilt(dt: number): number {
  shown += (target - shown) * Math.min(1, dt * 4);
  return shown;
}
