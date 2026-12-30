import type { RoofPaper, TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { bomPaperWords } from './bom-paper';
import { madeWithLine } from './made-with';
import { plainWords, studioApprovalForm } from './studio-approval-form';

type T = Translator['t'];

/**
 * The roof certificate, and the page of the signs' window that fills it. No word here says that a roof is strong or
 * safe, or that it can carry anything: only the engineer writes that.
 */
const CERTIFICATE = {
  title: /*i18n*/ { id: 'Roof certificate' },
  house: /*i18n*/ { id: 'House' },
  words: /*i18n*/ { id: 'The engineer’s words' },
  stamp: /*i18n*/ { id: 'Sign and stamp' },
} as const;

const WINDOW = {
  why: /*i18n*/ { id: 'The DISCOM or the owner of the house may ask for it' },
  filled: /*i18n*/ { id: 'Filled from your design' },
  hint: /*i18n*/ { id: 'The engineer writes here if the roof can carry it' },
  addSigned: /*i18n*/ { id: 'Add the signed certificate' },
  signedOne: /*i18n*/ { id: 'The signed certificate' },
  never: /*i18n*/ { id: 'The app never says if the roof is strong. The engineer does.' },
  takeOut: /*i18n*/ { id: 'Take the signed certificate out to change these' },
  saveSigned: /*i18n*/ { id: 'Save the signed one' },
  see: /*i18n*/ { id: 'See that certificate' },
  unread: /*i18n*/ { id: 'We could not read the roof certificates' },
  noDrawing: /*i18n*/ { id: 'We could not work out what stands on the roof' },
} as const;

const WITH = {
  title: /*i18n*/ { id: 'Roof certificate, house {number}' },
  houseOf: /*i18n*/ { id: 'House {number} of {of}' },
  made: /*i18n*/ { id: 'Made for version {version}, {day}' },
  signed: /*i18n*/ { id: 'Signed, for version {version}' },
  changed: /*i18n*/ { id: 'Made for version {version}. The design changed since.' },
} as const;

type House = RoofPaper['house'];

/** A house alone on its site has no number. */
const titleOf =
  (t: T) =>
  ({ number, of }: House): TranslatedText =>
    of === 1 ? t(CERTIFICATE.title) : t(WITH.title, { number });

export function roofPaperWords(t: T) {
  const { issued, madeOn } = bomPaperWords(t);
  const { name, qualification, licence, day } = studioApprovalForm(t);
  return {
    ...plainWords(t, CERTIFICATE),
    titleOf: titleOf(t),
    houseOf: (house: House) => t(WITH.houseOf, { ...house }),
    ...{ issued, madeOn, name, qualification, licence, day },
    madeWith: madeWithLine(t),
  };
}

/** The words of the window that fills it. */
export function studioRoofPaperWords(t: T) {
  const { title, house, words } = plainWords(t, CERTIFICATE);
  return {
    ...plainWords(t, WINDOW),
    ...{ title, house, words },
    titleOf: titleOf(t),
    made: (version: number, day: string) => t(WITH.made, { version, day }),
    signed: (version: number) => t(WITH.signed, { version }),
    changed: (version: number) => t(WITH.changed, { version }),
  };
}
