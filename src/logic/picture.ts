// Fotografija → platno (web).

/** Je li se išta nacrtalo? (pogleda se srednji redak) */
const drawn = (g: CanvasRenderingContext2D) => g.getImageData(0, g.canvas.height >> 1, g.canvas.width, 1).data.some((v, i) => i % 4 === 3 && v > 0);

/**
 * Nacrta sliku s adrese `uri` na platno `c`, umanjenu na najviše `side` točaka po duljoj stranici. Preglednik na iPhoneu
 * (WebKit) zna javiti da je slika učitana prije nego što se može crtati: tada se bez greške ne nacrta ništa. Zato se
 * pogleda što je na platnu i po potrebi crta ponovno.
 */
export async function drawPicture(c: HTMLCanvasElement, uri: string, side = Infinity): Promise<CanvasRenderingContext2D> {
  const img = new Image();
  try {
    await new Promise((ok, bad) => {
      img.onload = ok;
      img.onerror = bad;
      img.src = uri;
    });
    const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) throw new Error('canvas');
    g.imageSmoothingQuality = 'high';
    for (let i = 0; ; i++) {
      g.drawImage(img, 0, 0, c.width, c.height);
      if (drawn(g)) break;
      if (i === 5) throw new Error('empty');
      if (!i) await img.decode().catch(() => {});
      else await new Promise((ok) => setTimeout(ok, 150 * i));
    }
    // prozirna pozadina (npr. boca izrezana iz pozadine) je bijela, a ne crna
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over';
    return g;
  } finally {
    // memorija se vraća odmah, ne tek kad je preglednik počisti
    img.removeAttribute('src');
  }
}
