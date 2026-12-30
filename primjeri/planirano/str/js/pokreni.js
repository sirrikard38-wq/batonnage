'use strict';
// Traka s primjerima, veličina pozornice i početak.
{
  const imena = document.querySelector('.st-imena'), opis = document.querySelector('.st-opis'), poz = $('pozornica'), gumbi = [];
  const crta = document.createElement('div'); crta.className = 'st-crta';
  const podCrtu = (odmah) => { const g = gumbi[A.i]; if (!g) return; if (odmah) crta.style.transition = 'none'; crta.style.transform = `translateX(${g.offsetLeft + 11}px) scaleX(${(g.offsetWidth - 22) / 100})`; if (odmah) { crta.getBoundingClientRect(); crta.style.transition = ''; } };
  let red = 0;
  /** Odabrano ime dođe u sredinu trake. */
  const sredi = (odmah) => { const g = gumbi[A.i]; if (g) imena.scrollTo({ left: Math.max(0, g.offsetLeft - (imena.clientWidth - g.offsetWidth) / 2), behavior: odmah || MIRNO ? 'auto' : 'smooth' }); };
  const stavi = async (i, odmah) => {
    if (i === A.i) return; const m = ++red;
    gumbi.forEach((g, j) => g.setAttribute('aria-pressed', j === i));
    if (A.pisi) gotovoIme();
    if (!odmah) { poz.classList.add('gasi'); opis.classList.add('mijenja'); await new Promise((r) => setTimeout(r, 190)); if (m !== red) return; }
    ucitaj(i); opis.textContent = SCENE[i].opis; podCrtu(odmah);
    sredi(odmah);
    poz.classList.remove('gasi'); opis.classList.remove('mijenja'); snimi();
  };
  const stanje = () => ({ i: A.i, kat: M.kat, ladica: M.ladica, br: M.br });
  const snimi = () => { if (window.claude && window.claude.hot) window.claude.hot.snapshot(stanje); };
  const mjeri = (odmah) => { const W = poz.clientWidth, H = poz.clientHeight; if (!W || !H || (W === A.W && H === A.H)) return; A.W = W; A.H = H; if (A.sc) { svijet(); raspored(true); } };
  const pocni = (s) => {
    const u = [...new Set(POCETNO.flatMap((k) => k.vina))];
    M.kat = (s && s.kat) || POCETNO.map((k) => ({ ...k, vina: [...k.vina] }));
    M.ladica = (s && s.ladica) || VINA.map((v) => v.id).filter((id) => !u.includes(id)); M.br = (s && s.br) || 5;
    SCENE.sort((a, b) => a.id - b.id).forEach((x, i) => {
      const g = document.createElement('button'), ime = `${x.id}  ${x.ime}`; g.type = 'button'; g.className = 'st-ime'; g.textContent = ime; g.dataset.ime = ime; g.setAttribute('aria-pressed', 'false');
      g.addEventListener('click', () => stavi(i)); gumbi.push(g); imena.appendChild(g);
    });
    imena.appendChild(crta);
    mjeri(); const p = Math.max(0, SCENE.findIndex((x) => String(x.id) === location.hash.slice(1))); stavi(s && s.i >= 0 && s.i < SCENE.length ? s.i : p, true);
    new ResizeObserver(() => mjeri()).observe(poz);
    addEventListener('resize', () => { podCrtu(true); sredi(true); });
    if (document.fonts) { Promise.all(['400 20px "DM Serif Display"', '700 20px Caveat', 'italic 600 20px "EB Garamond"', '700 16px Manrope', '500 13px Manrope'].map((f) => document.fonts.load(f, 'čćžšđ Aa'))).finally(() => { SLOVA_VERZIJA++; podCrtu(true); sredi(true); }); }
    requestAnimationFrame(kadar);
    // oznaka mjesta samo za tipkovnicu, nikad na dodir
addEventListener('keydown', (e) => { if (/^(Tab|Arrow)/.test(e.key)) document.body.classList.add('tipke'); }, true);
addEventListener('pointerdown', () => document.body.classList.remove('tipke'), true);
window.__plan = { stavi: (id, odmah) => stavi(SCENE.findIndex((x) => x.id === id), odmah), A, M, otvori, zatvori, spremi, naPlus, gotovoIme, obrisiKat, makniVino, pocniBirati, uskladi, prikazi };
  };
  if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(pocni); else pocni((window.claude && window.claude.hot && window.claude.hot.data) || null);
}
