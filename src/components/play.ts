// `el.animate` za sve što prima dodir. Chromium elementu koji je prije bio animiran zna vratiti stari, zapamćeni stil – i s
// njim stanje „neaktivno” (`inert`) iz vremena dok je zaslon bio ispod otvorene stranice. Oznake tada više nema, ali cijela
// aplikacija, i donja traka, prestane primati dodire (25. 12. 2026.; provjera smrznuto.js). Kad se uz animaciju promijeni i
// vlastiti stil elementa, stil se računa iznova. Zato ovo svojstvo: ništa ne znači i ne nasljeđuje se, pa ne košta ništa.
const FRESH = '--svjeze';
const known = typeof CSS !== 'undefined' && 'registerProperty' in CSS;
if (known) {
  try {
    CSS.registerProperty({ name: FRESH, syntax: '*', inherits: false });
  } catch {
    // (već prijavljeno, npr. osvježavanje pri razvoju)
  }
}

let n = 0;
export function play(el: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions): Animation {
  const a = el.animate(frames, options);
  if (known) el.style.setProperty(FRESH, String((n += 1)));
  return a;
}
