import type { TranslatedText } from '@raylinea/contracts';
import type { OwnLimitKey } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * A company's own frames: the frames it keeps for every design, who
 * signed each and up to what, beside this roof's own facts. A figure comes in the reader's format with
 * its unit; a frame's name and a signer's are shown as typed.
 */
const FRAMES = {
  more: /*i18n*/ { id: 'Your own frames' },
  moreWhat: /*i18n*/ { id: 'keep this one, or use an old one' },
  title: /*i18n*/ { id: 'Your own frames' },
  inDesign: /*i18n*/ { id: 'In this design' },
  company: /*i18n*/ { id: 'Your company’s' },
  none: /*i18n*/ { id: 'No frame kept yet. Keep this design’s frame for every design to take.' },
  rows: /*i18n*/ { id: '{count, plural, one {On # row} other {On # rows}}' },
  /**
   * A frame of the design, by its legs' section as they stand: `legs`, the section's name, is never
   * translated.
   */
  rowsLegs: /*i18n*/ {
    id: '{count, plural, one {On # row, legs {legs}} other {On # rows, legs {legs}}}',
  },
  saved: /*i18n*/ { id: 'Saved' },
  keepThis: /*i18n*/ { id: 'Keep this frame' },
  reading: /*i18n*/ { id: 'Reading your frames…' },
  readFailed: /*i18n*/ { id: 'Your frames could not be read.' },
  tryAgain: /*i18n*/ { id: 'Try again' },
  signedBy: /*i18n*/ { id: 'Signed by {name}, {day}' },
  notSigned: /*i18n*/ { id: 'Not signed yet' },
  signedAgain: /*i18n*/ { id: 'Signed again on {day}. This design keeps the frame it took.' },
  headSigned: /*i18n*/ { id: 'Signed' },
  headNamed: /*i18n*/ { id: 'Named' },
  headHere: /*i18n*/ { id: 'This roof' },
  upTo: /*i18n*/ { id: 'to {value}' },
  stripNot: /*i18n*/ { id: 'not signed' },
  stripYes: /*i18n*/ { id: 'signed for it' },
  stripNamed: /*i18n*/ { id: 'named' },
  notNamed: /*i18n*/ { id: 'not named' },
  notKnown: /*i18n*/ { id: 'not known' },
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  /** A limit of the table above, never a row of panels. */
  past: /*i18n*/ {
    id: '{count, plural, one {This roof goes past # signed limit. Ask the engineer again.} other {This roof goes past # signed limits. Ask the engineer again.}}',
  },
  useIt: /*i18n*/ { id: 'Use it' },
  inUse: /*i18n*/ { id: 'In use' },
  askEngineer: /*i18n*/ { id: 'Ask the engineer' },
  noRows: /*i18n*/ { id: 'No row of this design stands on a frame like this one.' },
  full: /*i18n*/ { id: '12 frames are the most. Use one of them' },
  fullWhat: /*i18n*/ { id: 'The frame you pick gives its place, and its rows take yours.' },
  instead: /*i18n*/ { id: 'Put {name} aside' },
  addSigner: /*i18n*/ { id: 'Add who signed' },
  archive: /*i18n*/ { id: 'Archive' },
  archiveSure: /*i18n*/ { id: 'Archive {name}? Designs that took it keep their copy.' },
  approverAdds: /*i18n*/ { id: 'An approver adds who signed.' },
  failed: /*i18n*/ { id: 'This did not save. Try again.' },
  conflict: /*i18n*/ { id: 'Someone changed this frame. It was read again: look and save.' },
  gone: /*i18n*/ { id: 'This frame is no longer in this design, so nothing was sent.' },
  unlinked: /*i18n*/ {
    id: 'Your company kept it, but this design could not take it. Look before you keep it again.',
  },
  signedStays: /*i18n*/ {
    id: 'A signed frame’s limits change only with a new signature. Add who signed.',
  },
} as const;

const KEEP = {
  title: FRAMES.keepThis,
  signTitle: /*i18n*/ { id: 'Who signed {name}' },
  name: /*i18n*/ { id: 'Name' },
  signer: /*i18n*/ { id: 'Signed by' },
  signerHint: /*i18n*/ { id: 'The engineer’s name, as on the paper' },
  number: /*i18n*/ { id: 'Their number' },
  numberHint: /*i18n*/ { id: 'Their registration number, as on the paper' },
  on: /*i18n*/ { id: 'On' },
  limits: /*i18n*/ { id: 'Signed up to, from the paper' },
  strip: /*i18n*/ { id: 'Edge strip' },
  notNow: /*i18n*/ { id: 'Not now' },
  keep: FRAMES.keepThis,
  save: /*i18n*/ { id: 'Save' },
  next: /*i18n*/ { id: 'Next' },
  done: /*i18n*/ { id: 'Done' },
} as const;

/** What a frame still waits for before it can be kept, the first of them said over its button. */
export type FrameWaits = 'name' | 'by' | 'number' | 'on' | 'wrong';
const WAITS: Readonly<Record<FrameWaits, { id: string }>> = {
  name: /*i18n*/ { id: 'Give the frame a name.' },
  by: /*i18n*/ { id: 'Type who signed.' },
  number: /*i18n*/ { id: 'Type their number.' },
  on: /*i18n*/ { id: 'Pick the date.' },
  wrong: /*i18n*/ { id: 'Put the red field right.' },
};

/** Each limit's name on the frame's sheet, and its short name in the fields. */
const LIMIT: Readonly<Record<OwnLimitKey, { id: string }>> = {
  panelLongM: /*i18n*/ { id: 'Panel length' },
  edgeStrip: /*i18n*/ { id: 'In the edge strip' },
  lowM: /*i18n*/ { id: 'Low edge' },
  spanM: /*i18n*/ { id: 'Legs apart' },
  tiltDeg: /*i18n*/ { id: 'Tilt' },
  windMs: /*i18n*/ { id: 'Code wind' },
  houseM: /*i18n*/ { id: 'Height of the house' },
  ground: /*i18n*/ { id: 'Land round it' },
};

const FIELD: Readonly<Record<OwnLimitKey, { id: string }>> = {
  panelLongM: LIMIT.panelLongM,
  edgeStrip: KEEP.strip,
  lowM: LIMIT.lowM,
  spanM: LIMIT.spanM,
  tiltDeg: LIMIT.tiltDeg,
  windMs: /*i18n*/ { id: 'Wind' },
  houseM: /*i18n*/ { id: 'House' },
  ground: /*i18n*/ { id: 'Land' },
};

export function studioSteelFramesWords(t: T) {
  return {
    more: t(FRAMES.more),
    moreWhat: t(FRAMES.moreWhat),
    title: t(FRAMES.title),
    inDesign: t(FRAMES.inDesign),
    company: t(FRAMES.company),
    none: t(FRAMES.none),
    rows: (count: number) => t(FRAMES.rows, { count }),
    /** "On 9 rows, legs SHS 50 × 50 × 2.6"; with no legs, the rows alone. */
    rowsLegs: (count: number, legs: string | null) =>
      legs === null ? t(FRAMES.rows, { count }) : t(FRAMES.rowsLegs, { count, legs }),
    saved: t(FRAMES.saved),
    keepThis: t(FRAMES.keepThis),
    reading: t(FRAMES.reading),
    readFailed: t(FRAMES.readFailed),
    tryAgain: t(FRAMES.tryAgain),
    /** "Signed by R. Kulkarni, 12 Mar 2026": the day in the reader's format. */
    signedBy: (name: string, day: string) => t(FRAMES.signedBy, { name, day }),
    notSigned: t(FRAMES.notSigned),
    signedAgain: (day: string) => t(FRAMES.signedAgain, { day }),
    /** The column of a frame's limits: what was signed, or while nobody did, what its source names. */
    headLimits: (signed: boolean) => t(signed ? FRAMES.headSigned : FRAMES.headNamed),
    headHere: t(FRAMES.headHere),
    limit: (key: OwnLimitKey) => t(LIMIT[key]),
    field: (key: OwnLimitKey) => t(FIELD[key]),
    /** A signed limit, "to 2.30 m"; `null`: its source names none. */
    upTo: (value: string | null): TranslatedText =>
      value === null ? t(FRAMES.notNamed) : t(FRAMES.upTo, { value }),
    strip: (signed: boolean) => t(signed ? FRAMES.stripYes : FRAMES.stripNot),
    /** The same on a frame nobody signed yet. */
    stripNamed: (named: boolean) => t(named ? FRAMES.stripNamed : FRAMES.notNamed),
    landNot: t(FRAMES.notNamed),
    notKnown: t(FRAMES.notKnown),
    panels: (count: number) => t(FRAMES.panels, { count }),
    past: (count: number) => t(FRAMES.past, { count }),
    useIt: t(FRAMES.useIt),
    inUse: t(FRAMES.inUse),
    askEngineer: t(FRAMES.askEngineer),
    noRows: t(FRAMES.noRows),
    full: t(FRAMES.full),
    fullWhat: t(FRAMES.fullWhat),
    instead: (name: TranslatedText | string) => t(FRAMES.instead, { name }),
    addSigner: t(FRAMES.addSigner),
    archive: t(FRAMES.archive),
    archiveSure: (name: string) => t(FRAMES.archiveSure, { name }),
    approverAdds: t(FRAMES.approverAdds),
    failed: t(FRAMES.failed),
    conflict: t(FRAMES.conflict),
    signedStays: t(FRAMES.signedStays),
    gone: t(FRAMES.gone),
    unlinked: t(FRAMES.unlinked),
    keep: {
      title: t(KEEP.title),
      signTitle: (name: string) => t(KEEP.signTitle, { name }),
      name: t(KEEP.name),
      signer: t(KEEP.signer),
      signerHint: t(KEEP.signerHint),
      number: t(KEEP.number),
      numberHint: t(KEEP.numberHint),
      on: t(KEEP.on),
      limits: t(KEEP.limits),
      notNow: t(KEEP.notNow),
      keep: t(KEEP.keep),
      save: t(KEEP.save),
      next: t(KEEP.next),
      done: t(KEEP.done),
      waits: (what: FrameWaits) => t(WAITS[what]),
    },
  };
}
