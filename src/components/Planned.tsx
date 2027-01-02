// „Planirano analizirati” (vlasnik, 30. i 31. 12.): vina iz Traži spremaju se u Podrum, u potkategorije koje korisnik sam
// napravi i nazove. Na stranici vina je gumb (`PlanChip`), u Podrumu odjeljak (`PlannedWines`): dodir na potkategoriju
// rastvori njezina vina. Vina izgledaju isto kao u Traži (`WineRow`); od podruma je samo tanki svod nad potkategorijom.
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, useWindowDimensions, View, ViewInstance } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { wineColour } from '../data/glasses';
import { mark } from '../data/savjeti';
import { useT, winesLabel } from '../i18n';
import { glideBy, outOfView, scrollParentOf, topIn } from '../logic/glide';
import { AWAY_MS, useTabHides } from '../logic/tabAway';
import { GROUP_MAX, PlanGroup, Wine } from '../logic/types';
import { ALL_PLANNED, allWines, groupName, ratingsByWine, reviewsByWine, sameName, useApp } from '../store';
import { C, MAX_W } from '../theme';
import { Change, Glide } from './Glide';
import { LineField } from './LineField';
import { erase, fadeIn, fadeOut, GONE } from './PenCross';
import { PhotoViewer } from './PhotoViewer';
import { BREAK_ANY, Btn, Chip, H, Hint, Row, T, useFills, useLines } from './ui';
import { Z } from '../primjer/znakovi';
import { WineLayers } from './WineLayer';
import { type Shot, wineId, WineRow } from './WineRow';

/** Prozor preko zaslona, kao kod ocjene: naslov, sadržaj, gumbi. */
function Win({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const { t } = useT();
  const fills = useFills();
  const lines = useLines();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityLabel={t('cancel')} style={{ flex: 1, backgroundColor: 'rgba(8,4,8,0.74)' }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Pressable onPress={() => undefined} accessibilityRole="none" style={{ width: '100%', maxWidth: 360, backgroundColor: fills.solid(), borderRadius: 22, borderWidth: 1, borderColor: lines.box, padding: 22, gap: 16 }}>
            <H size={24} center>{title}</H>
            {children}
          </Pressable>
        </ScrollView>
      </Pressable>
    </Modal>
  );
}

/** Upis naziva potkategorije na crti (kao naziv vina u analizi). */
function NameField({ value, onChange, onSubmit, label }: { value: string; onChange: (v: string) => void; onSubmit: () => void; label: string }) {
  const max = Math.min(360, useWindowDimensions().width - 48) - 46;
  return (
    // (polje iznad crte čuva mjesto i za drugi redak)
    <View style={{ alignItems: 'center', marginTop: -14 }}>
      <LineField value={value} onChange={onChange} onSubmit={onSubmit} label={label} maxLength={GROUP_MAX} max={max} from={Math.round(max * 0.7)} color={C.text} muted={C.muted} line={C.muted} />
    </View>
  );
}

// ---------------------------------------------------------------------------------------------- stranica vina

/** Gumb na stranici vina: svijetli kad je vino spremljeno; dodir otvara prozor s potkategorijama. */
export function PlanChip({ wine }: { wine: Wine }) {
  const { t } = useT();
  const item = useApp((s) => s.planned.find((p) => p.wine.id === wine.id));
  const groups = useApp((s) => s.planGroups);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [name, setName] = useState('');
  const show = () => {
    setPick(item?.group ?? null);
    setName('');
    setOpen(true);
  };
  const save = () => {
    const s = useApp.getState();
    // (upisana nova potkategorija ima prednost pred odabranom)
    s.planWine(wine, groupName(name) ? s.addPlanGroup(name) : pick);
    setOpen(false);
  };
  const remove = () => {
    useApp.getState().unplanWine(wine.id);
    setOpen(false);
  };
  const own = !!groupName(name);
  return (
    <>
      <View {...mark('plan')} style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
        <Chip wrap label={t('planned')} on={!!item} onPress={show} />
      </View>
      <Win visible={open} title={t('planned')} onClose={() => setOpen(false)}>
        {groups.length ? (
          <Row gap={8} wrap center>
            {groups.map((g) => (
              <View key={g.id} style={{ maxWidth: '100%' }}>
                <Chip wrap label={g.name} on={!own && pick === g.id} onPress={() => { setName(''); setPick(!own && pick === g.id ? null : g.id); }} />
              </View>
            ))}
          </Row>
        ) : null}
        <NameField value={name} onChange={setName} onSubmit={save} label={t('newGroup')} />
        <View style={{ gap: 10 }}>
          <Btn label={t('save')} onPress={save} />
          {item ? <Btn label={t('planRemove')} kind="danger" cross onPress={(button) => erase(button, remove)} /> : null}
          <Btn label={t('cancel')} kind="ghost" onPress={() => setOpen(false)} />
        </View>
      </Win>
    </>
  );
}

// ---------------------------------------------------------------------------------------------- Podrum

const EMPTY = 'prazno';
const wineTint = (w: Wine) => wineColour(w.type);
/** Koliko se vina pokaže prije „Prikaži još” (kad su otvorena sva, podijeli se na potkategorije, ali svaka pokaže barem `LEAST`). */
const PAGE = 20;
const LEAST = 4;
const PART = { dataSet: { dio: '1' } } as object;

const RISE = 26;
const LEG = 20;
/**
 * Potkategorija: tanki svod preko cijele širine, kao niša u podrumu, a pod tjemenom naziv i broj vina. Dodir otvara
 * preimenovanje i brisanje.
 */
function Vault({ group, count, onPress }: { group: PlanGroup; count: number; onPress: () => void }) {
  const { t } = useT();
  const lines = useLines();
  const id = 'svod' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const w = Math.min(useWindowDimensions().width, MAX_W) - 40;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('openGroup', { name: group.name })} style={({ pressed }) => ({ minHeight: RISE + LEG + 4, paddingTop: 15, paddingHorizontal: 26, paddingBottom: 4, opacity: pressed ? 0.7 : 1 })}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
        <Svg width={w} height={RISE + LEG} aria-hidden>
          <Defs>
            <LinearGradient id={id} x1={0} y1={0} x2={0} y2={RISE + LEG} gradientUnits="userSpaceOnUse">
              <Stop offset={0.45} stopColor={lines.chip} stopOpacity={1} />
              <Stop offset={1} stopColor={lines.chip} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`M0.75 ${RISE + LEG}V${RISE}A${w / 2 - 0.75} ${RISE - 0.75} 0 0 1 ${w - 0.75} ${RISE}V${RISE + LEG}`} fill="none" stroke={`url(#${id})`} strokeWidth={1.2} />
        </Svg>
      </View>
      <Row gap={7} center>
        <T size={11} w={700} color={C.muted} center style={[{ letterSpacing: 1.6, flexShrink: 1 }, BREAK_ANY]}>{group.name.toLocaleUpperCase('hr')} · {count}</T>
        <Pen />
      </Row>
    </Pressable>
  );
}

/** Olovka uz naziv koji se može promijeniti. */
function Pen() {
  const p = { fill: 'none', stroke: C.muted, strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    // (uz dug naziv se ne stisne)
    <View style={{ width: 13, height: 13 }}>
      <Svg width={13} height={13} viewBox="0 0 16 16" aria-hidden>
        <Path d="M2.6 13.4l.9-3.5 7.3-7.3a1.5 1.5 0 0 1 2.1 0l.5.5a1.5 1.5 0 0 1 0 2.1l-7.3 7.3z" {...p} />
        <Path d="M9.4 4l2.6 2.6" {...p} />
      </Svg>
    </View>
  );
}

export function PlannedWines() {
  const { t, lang, zn } = useT();
  const planned = useApp((s) => s.planned);
  const groups = useApp((s) => s.planGroups);
  const open = useApp((s) => s.planOpen);
  const setOpen = useApp((s) => s.setPlanOpen);
  const myWines = useApp((s) => s.myWines);
  const catalog = useApp((s) => s.catalog);
  const myReviews = useApp((s) => s.myReviews);
  const byWine = reviewsByWine(myReviews);
  const ratings = ratingsByWine(myReviews);
  const [viewer, setViewer] = useState<Shot | null>(null);
  const [edit, setEdit] = useState<PlanGroup | 'nova' | null>(null);
  const [more, setMore] = useState<Record<string, number>>({});
  // (kad se obriše potkategorija dok su otvorena sva vina, popis se zamijeni jednako kao kod drugog odabira)
  const [drops, setDrops] = useState(0);
  // podaci o vinu kakvi su sada; dok se baza ne učita, oni spremljeni uz njega
  const wines = useMemo(() => {
    const ids = new Set(planned.map((p) => p.wine.id));
    const now = new Map((ids.size ? allWines(myWines, catalog) : []).filter((w) => ids.has(w.id)).map((w) => [w.id, w]));
    return planned.map((p) => ({ w: now.get(p.wine.id) || p.wine, group: p.group }));
  }, [planned, myWines, catalog]);
  // otvoreno se zatvori nakon više od minute izvan kartice, dok se ne vidi – osim ako je u međuvremenu spremljeno novo vino
  const root = useRef<ViewInstance>(null);
  const hides = useTabHides('podrum');
  useEffect(() => {
    if (!hides || Platform.OS !== 'web') return;
    const was = useApp.getState().planned;
    const id = setTimeout(() => {
      const el = root.current as unknown as HTMLElement | null;
      if (!el || useApp.getState().planned !== was || (document.visibilityState !== 'hidden' && getComputedStyle(el).visibility !== 'hidden')) return;
      useApp.getState().setPlanOpen(null);
      setMore({});
    }, AWAY_MS);
    return () => clearTimeout(id);
  }, [hides]);
  // (otvoreno je dodirom ovdje, a ne spremanjem na stranici vina)
  const asked = useRef(false);
  const all = useRef<ViewInstance>(null);
  const chips = useRef(new Map<string, ViewInstance>());

  /** Križić uz vino: ugasi se i skupi njegov sloj, a s zadnjim vinom i dio (ili gumb) koji bi ostao prazan. */
  const remove = useCallback((w: Wine, button: unknown) => {
    const layer = (button as HTMLElement | null)?.closest?.('[data-sloj]');
    const part = layer?.closest('[data-dio]');
    const s = useApp.getState();
    const alone = s.planOpen === ALL_PLANNED && part?.querySelectorAll('[data-sloj]').length === 1;
    const blocks = [{ el: alone ? part : layer }, ...(s.planned.length === 1 ? [{ el: all.current, gap: 6, across: true }] : [])];
    erase(button, () => useApp.getState().unplanWine(w.id), { blocks });
  }, []);
  /** Potkategorija se ugasi zajedno sa sadržajem koji je otvoren, a njezina vina ostanu među svima. */
  const drop = (g: PlanGroup) => {
    setEdit(null);
    fadeOut(chips.current.get(g.id));
    setDrops(drops + 1);
    if (open === g.id) setOpen(wines.some((x) => x.group === g.id) ? ALL_PLANNED : null);
    setTimeout(() => useApp.getState().deletePlanGroup(g.id), GONE);
  };

  const list = (id: string, rows: Wine[], g?: PlanGroup, first = PAGE) => {
    const n = first + (more[id] || 0);
    return (
      <View key={id} {...PART} style={{ paddingTop: 14 }}>
        {g ? <Vault group={g} count={rows.length} onPress={() => setEdit(g)} /> : null}
        {rows.length ? (
          <WineLayers items={rows.slice(0, n)} idOf={wineId} colourOf={wineTint} render={(w) => <WineRow w={w} byWine={byWine} rating={ratings.get(w.id)} onPhoto={setViewer} onRemove={remove} />} />
        ) : (
          <View ref={fadeIn}><T size={13} color={C.muted} center>{t('groupEmpty')}</T></View>
        )}
        {rows.length > n ? <View style={{ alignSelf: 'flex-start', paddingTop: 10 }}><Chip dashed action label={t('showMore', { n: rows.length - n })} onPress={() => setMore({ ...more, [id]: (more[id] || 0) + PAGE })} /></View> : null}
      </View>
    );
  };
  const of = (id: string | null) => wines.filter((x) => x.group === id).map((x) => x.w);
  const content = (shown: string) => {
    const what = shown.split('#')[0];
    if (what === EMPTY) return <T size={14} color={C.text2} style={{ paddingTop: 12 }}>{t('plannedEmpty')}</T>;
    if (what !== ALL_PLANNED) {
      const g = groups.find((x) => x.id === what);
      return g ? list(g.id, of(g.id), g) : null;
    }
    // (vina bez potkategorije su prva, da se ne čitaju kao dio zadnje)
    const parts = [{ id: 'bez', g: undefined, rows: of(null) }, ...groups.map((g) => ({ id: g.id, g, rows: of(g.id) }))].filter((x) => x.rows.length);
    const first = Math.max(LEAST, Math.floor(PAGE / parts.length));
    return parts.map((x) => list(x.id, x.rows, x.g, first));
  };
  const toggle = (id: string) => {
    asked.current = open !== id;
    setOpen(open === id ? null : id);
  };
  const added = (id: string) => {
    asked.current = true;
    setOpen(id);
  };
  // Zaslon ostaje gdje jest; samo ako se od otvorenoga ne bi vidjelo ni prvo vino, mekano odlista toliko da se vidi.
  const reveal = (box: HTMLElement) => {
    const sc = asked.current ? scrollParentOf(box) : null;
    asked.current = false;
    if (!sc) return;
    const first = box.querySelector<HTMLElement>('[data-sloj]');
    glideBy(sc, outOfView(box, sc, 14, first ? topIn(first, box) + first.offsetHeight : box.offsetHeight));
  };
  return (
    <View ref={root}>
      <View {...mark('planirano')}>
        <Row gap={10} style={{ justifyContent: 'space-between', paddingBottom: 12 }}>
          <H size={24} style={{ flexShrink: 1 }}>{t('planned')}</H>
          <T size={13} color={C.muted} style={{ flexShrink: 0 }}>{winesLabel(lang, planned.length)}</T>
        </Row>
        <Glide style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {planned.length ? (
            <View key={ALL_PLANNED} ref={all}>
              <Chip small label={`${t('allPlanned')} · ${planned.length}`} on={open === ALL_PLANNED} onPress={() => toggle(ALL_PLANNED)} />
            </View>
          ) : null}
          {groups.map((g) => (
            <View key={g.id} ref={(el) => void (el ? chips.current.set(g.id, el) : chips.current.delete(g.id))} style={{ maxWidth: '100%' }}>
              <Chip small wrap label={`${g.name} · ${of(g.id).length}`} on={open === g.id} onPress={() => toggle(g.id)} />
            </View>
          ))}
          <View key="nova">
            <Chip small dashed action accessibilityLabel={t('newGroup')} label={zn ? Z.plus : `+ ${t('newGroup')}`} onPress={() => setEdit('nova')} />
          </View>
        </Glide>
      </View>
      <Change value={planned.length || groups.length ? `${open || ''}#${drops}` : EMPTY} onSwap={reveal}>{content}</Change>
      <GroupWindow edit={edit} filled={edit !== null && edit !== 'nova' && of(edit.id).length > 0} onClose={() => setEdit(null)} onAdd={added} onDelete={drop} />
      <PhotoViewer uri={viewer ? viewer.uri : null} fallback={viewer?.fallback} caption={viewer?.own ? undefined : t('offCredit')} onClose={() => setViewer(null)} />
    </View>
  );
}

/** Prozor potkategorije: nova dobije naziv, a postojeća se preimenuje ili obriše. */
function GroupWindow({ edit, filled, onClose, onAdd, onDelete }: { edit: PlanGroup | 'nova' | null; filled: boolean; onClose: () => void; onAdd: (id: string) => void; onDelete: (g: PlanGroup) => void }) {
  const { t } = useT();
  const groups = useApp((s) => s.planGroups);
  // (dok se prozor gasi, u njemu je i dalje ono što je bilo)
  const [shown, setShown] = useState<{ what: PlanGroup | 'nova'; filled: boolean }>({ what: 'nova', filled: false });
  const [name, setName] = useState('');
  const [last, setLast] = useState(edit);
  if (last !== edit) {
    setLast(edit);
    if (edit) {
      setShown({ what: edit, filled });
      setName(edit === 'nova' ? '' : edit.name);
    }
  }
  const g = shown.what === 'nova' ? null : shown.what;
  const taken = groups.some((x) => x.id !== g?.id && sameName(x.name, name));
  const ok = !!groupName(name) && !taken;
  const save = () => {
    if (!ok) return;
    const s = useApp.getState();
    if (g) s.renamePlanGroup(g.id, name);
    else onAdd(s.addPlanGroup(name));
    onClose();
  };
  return (
    <Win visible={edit !== null} title={t(g ? 'editGroup' : 'newGroup')} onClose={onClose}>
      <NameField value={name} onChange={setName} onSubmit={save} label={t('groupName')} />
      {taken ? <View ref={fadeIn}><T size={13} color={C.danger} center>{t('groupTaken')}</T></View> : null}
      <View style={{ gap: 10 }}>
        <Btn label={t('save')} disabled={!ok} onPress={save} />
        {g ? <Btn label={t('deleteGroup')} kind="danger" cross onPress={(button) => erase(button, () => onDelete(g))} /> : null}
        {g && shown.filled ? <Hint size={12}>{t('groupWinesStay')}</Hint> : null}
        <Btn label={t('cancel')} kind="ghost" onPress={onClose} />
      </View>
    </Win>
  );
}
