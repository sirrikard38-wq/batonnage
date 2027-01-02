// Primjer „Znakovi umjesto sitnih natpisa” (nije za main): svaki je znak slovo malog fonta (potez perom, kao križić za
// brisanje) u privatnom području, pa stane svuda gdje je dosad stajala riječ, u njezinoj boji i veličini.
import type { Key } from '../i18n';

export const Z = {
  kriz: '\ue100',
  kvacica: '\ue101',
  plus: '\ue102',
  vise: '\ue103',
  lijevak: '\ue104',
  oko: '\ue105',
  lokot: '\ue106',
  natrag: '\ue107',
  olovka: '\ue108',
  casap: '\ue109',
  dolje: '\ue10a',
  oznakap: '\ue10b',
  desno: '\ue10c',
  zarulja: '\ue10d',
  kreni: '\ue10e',
  spremi: '\ue10f',
  izvadi: '\ue110'
};

/** Koji natpis postaje koji znak. Ono što briše zauvijek i glavni gumb „Spremi analizu” ostaju riječi. */
export const ZNAK: Partial<Record<Key, string>> = {
  cancel: Z.kriz, no: Z.kriz, closeList: Z.kriz, guideEnd: Z.kriz, noneOfThese: Z.kriz, settingsClose: Z.kriz,
  save: Z.kvacica, add: Z.kvacica, ok: Z.kvacica, yes: Z.kvacica, quizFinish: Z.kvacica, tiltOk: Z.kvacica,
  ownAnswer: Z.plus, moreAnswers: Z.vise,
  filters: Z.lijevak, clearFilters: Z.lijevak, addCriterion: Z.plus + Z.lijevak,
  public: Z.oko, private: Z.lokot,
  undo: Z.natrag, edit: Z.olovka, ownEntry: Z.olovka,
  newReviewOfWine: Z.casap, addWine: Z.casap,
  showMore: `${Z.dolje} {n}`, saveTemplate: Z.oznakap,
  schoolNext: Z.desno, schoolTip: Z.zarulja, guideShow: Z.kreni
};
