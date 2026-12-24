// Promjena teme (prozirna / puna) ili njezine boje: sve podloge, obrubi i slova zajedno se pretope u novu boju.
// Prijelaz postoji samo dok se tema mijenja; inače ga nema, da ne usporava ni jednu drugu animaciju.
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useApp } from '../store';

const MS = 450;
const STUDIO = true as boolean;
export function useThemeFade() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || STUDIO) return; // (klizač je već gladak)
    const st = document.createElement('style');
    // (:where – ništa što element sam propisuje se ne mijenja)
    st.textContent = `:where(html[data-tema] *){transition:background-color ${MS}ms ease,border-color ${MS}ms ease,color ${MS}ms ease,fill ${MS}ms ease,stroke ${MS}ms ease}`;
    document.head.appendChild(st);
    let id: ReturnType<typeof setTimeout> | undefined;
    const off = useApp.subscribe((s, p) => {
      if (s.traziPlain === p.traziPlain && s.accent === p.accent && s.accentHue === p.accentHue) return;
      document.documentElement.dataset.tema = '1';
      clearTimeout(id);
      id = setTimeout(() => delete document.documentElement.dataset.tema, MS + 650);
    });
    return () => {
      off();
      clearTimeout(id);
      delete document.documentElement.dataset.tema;
      st.remove();
    };
  }, []);
}
