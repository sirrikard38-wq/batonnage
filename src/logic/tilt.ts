// Nagib mobitela lijevo-desno (u stupnjevima, ±30) za žive pozadine.
// Android i ostali preglednici javljaju nagib bez pitanja; iPhone/iPad traže dopuštenje,
// a ono se smije zatražiti samo na dodir (zato ga traži gumb u postavkama ili prvi dodir nakon uključivanja).

type OrientationCtor = { requestPermission?: () => Promise<'granted' | 'denied'> };

let target = 0;
let shown = 0;
let listening = false;

// Kut stvarnog „dolje” u ravnini zaslona (stupnjevi, + = prema desnom rubu), iz nagiba naprijed-natrag (beta)
// i lijevo-desno (gamma). Tako radi i kad se mobitel drži uspravno, gdje sama gamma zavarava.
// Kad mobitel leži na stolu, „dolje” nema smjera u ravnini zaslona, pa se pozadina vrati u mirni položaj.
const onOrient = (e: DeviceOrientationEvent) => {
  if (e.gamma == null || e.beta == null) return;
  const b = (e.beta * Math.PI) / 180;
  const g = (e.gamma * Math.PI) / 180;
  const x = Math.sin(g) * Math.cos(b);
  const y = Math.sin(b);
  if (y <= 0.05) {
    target = 0;
    return;
  }
  const ang = (Math.atan2(x, y) * 180) / Math.PI;
  const k = Math.min(1, Math.hypot(x, y) / 0.35);
  target = Math.max(-30, Math.min(30, ang)) * k;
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

/** Prestani slušati i vrati pozadinu u mirni položaj. */
export function stopTilt() {
  if (!listening || typeof window === 'undefined') return;
  listening = false;
  window.removeEventListener('deviceorientation', onOrient);
  target = 0;
}

/** Trenutni nagib, glatko (dt u sekundama). */
export function readTilt(dt: number): number {
  shown += (target - shown) * Math.min(1, dt * 4);
  return shown;
}
