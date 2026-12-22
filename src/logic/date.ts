import type { Lang } from '../data/form';

/** Datum za prikaz, uvijek u jednom retku: razmaci u „21. 12. 2026.” su nerazdvojni (pravilo vlasnika, 22. 12.). */
export const dateLabel = (ts: number, lang: Lang): string =>
  new Date(ts).toLocaleDateString(lang === 'hr' ? 'hr-HR' : 'en-GB').replace(/\s/g, '\u00A0');
