// Vodič kroz aplikaciju (components/Vodic.tsx): što je na redu i što je usput otvoreno. Vodič korisniku ništa ne pokvari:
//  · analiza koju u njemu otvori je probna (`trial`) i nestane kad se ode s kartice Analiza – osim ako je sam nastavi;
//  · tražilica se nakon odlaska s Traži vrati na ono što je bilo prije vodiča.
import { create } from 'zustand';
import { PartId, Step, TOUR } from '../data/savjeti';
import { draftKey, useApp } from '../store';

type Tour = { steps: Step[]; id: number };
export const useTour = create<{ tour: Tour | null }>()(() => ({ tour: null }));

let count = 0;
type Search = ReturnType<typeof useApp.getState>['search'];
/** Tražilica prije vodiča i kakvu ju je vodič ostavio (ako ju je korisnik poslije sam mijenjao, ne dira se). */
let search: { before: Search; after: Search } | null = null;
/** Fotografija etikete koja je čekala analizu: vraća se kad probna analiza nestane. */
let scan: { draft: string | undefined; photo: string | null; wine: string | null } | null = null;

export function startTour(part?: PartId) {
  const s = useApp.getState();
  search = { before: s.search, after: s.search };
  useTour.setState({ tour: { id: ++count, steps: part ? TOUR.filter((x) => x.part === part) : TOUR } });
}
export function endTour() {
  if (search) search.after = useApp.getState().search;
  useTour.setState({ tour: null });
}

/** Neposredno prije dodira na „Nova analiza” u vodiču. */
export function beforeTrial() {
  const s = useApp.getState();
  scan = { draft: s.draft.id, photo: s.scanPhoto, wine: s.scanFor };
}
/** Analiza koja se upravo otvorila je probna. */
export function markTrial() {
  const s = useApp.getState();
  if (scan && s.reviewOpen && s.draft.id !== scan.draft && !s.draft.trial) s.setDraft({ trial: true });
}
/** Makni probnu analizu (zove se dok se kartica Analiza ne vidi). */
export function dropTrial() {
  const s = useApp.getState();
  const d = [s.draft, ...s.drafts].find((x) => x.trial);
  if (!d) return;
  s.deleteDraft(draftKey(d));
  // (etiketa skenirana u Traži koju je preuzela probna analiza opet čeka pravu)
  if (d.photo && scan?.photo === d.photo && !useApp.getState().scanPhoto) useApp.setState({ scanPhoto: scan.photo, scanFor: scan.wine });
  scan = null;
}
/** Vrati tražilicu kakva je bila prije vodiča (zove se dok se Traži ne vidi ili kad predložak nije našao nijedno vino). */
export function restoreSearch() {
  if (!search) return;
  const { before, after } = search;
  const s = useApp.getState();
  if (useTour.getState().tour || s.search === after) useApp.setState({ search: before });
  search = null;
}

// probnu analizu koju korisnik nakon vodiča sam nastavi ili mijenja aplikacija čuva kao svaku drugu
useApp.subscribe((s, prev) => {
  if (!s.draft.trial || useTour.getState().tour) return;
  const opened = s.reviewOpen && !prev.reviewOpen;
  const edited = s.draft !== prev.draft && s.draft.id === prev.draft.id && prev.draft.trial;
  if (opened || edited) s.setDraft({ trial: undefined });
});
