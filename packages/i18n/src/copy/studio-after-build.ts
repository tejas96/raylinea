import type { TranslatedText } from '@raylinea/contracts';
import type { BuiltChange, ChangeSaid, DrawingStage, HandoverPaperKind } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { builtChangeWord, drawingStageWord } from './built-words';
import { eachWord } from './each-word';
import { handoverPaperWords } from './handover-paper';

type T = Translator['t'];

/** The page *After the build* in the window of the signs: what the drawings are for, and what changed on the site. */
const PLAIN = {
  title: /*i18n*/ { id: 'After the build' },
  say: /*i18n*/ { id: 'The drawings say' },
  /** The line in the window of the signs, once every sign is given. */
  offer: /*i18n*/ { id: 'Every sign is given. The crew can build from this design.' },
  /** Under the choice, where the design changed after its version was marked. */
  changed: /*i18n*/ {
    id: 'The design changed since then, so its drawings say “For approval”.',
  },
  writtenGoes: /*i18n*/ { id: 'The changes that were written by hand go away.' },
  useNow: /*i18n*/ { id: 'Use the design as it is now' },
  onSite: /*i18n*/ { id: 'What changed on site' },
  noBase: /*i18n*/ {
    id: 'No version was marked “For construction”. So the drawings have no clouds.',
  },
  none: /*i18n*/ { id: 'The design is as it was.' },
  /** For a person who may write one. */
  noneYet: /*i18n*/ {
    id: 'The design is as it was. Change it in the studio, or write a change here.',
  },
  comparing: /*i18n*/ { id: 'Looking for what changed' },
  failed: /*i18n*/ { id: 'What changed could not be worked out for this design.' },
  notRead: /*i18n*/ { id: 'The version that the crew built from could not be read.' },
  drawn: /*i18n*/ { id: 'It is drawn' },
  noSheet: /*i18n*/ { id: 'No cloud marks it on a drawing' },
  noCloud: /*i18n*/ { id: 'Written by hand, no cloud' },
  add: /*i18n*/ { id: 'Add a change' },
  what: /*i18n*/ { id: 'What changed?' },
  example: /*i18n*/ { id: 'The earth pit is 2 m nearer to the gate.' },
  needed: /*i18n*/ { id: 'Write what changed.' },
  about: /*i18n*/ { id: 'Which drawings is it about?' },
  save: /*i18n*/ { id: 'Save the change' },
  cancel: /*i18n*/ { id: 'Cancel' },
  takeOut: /*i18n*/ { id: 'Take out' },
  papers: /*i18n*/ { id: 'Papers from this design' },
  print: /*i18n*/ { id: 'Print' },
  /** At the foot, for a person who only reads. */
  readOnly: /*i18n*/ { id: 'Only a person who signs designs can change this.' },
  reading: /*i18n*/ { id: 'Reading what the drawings are for' },
  unread: /*i18n*/ { id: 'We could not read what the drawings are for' },
  unreadOffline: /*i18n*/ { id: 'This page needs the internet' },
  /** A newer release says what the drawings are for. */
  notKnown: /*i18n*/ {
    id: 'This version of the app cannot show what the drawings say. Reload the page.',
  },
} as const;

const WITH = {
  row: /*i18n*/ { id: 'The drawings say: {stage}' },
  /** Under the choice: what each of them means. */
  since: /*i18n*/ { id: 'The crew builds from version {version}, since {day}.' },
  builtFrom: /*i18n*/ { id: 'The crew built from version {version}, given to it on {day}.' },
  clouds: /*i18n*/ { id: 'A cloud marks it on {codes}' },
  /** Where one of them is a new sheet, with no cloud. */
  shown: /*i18n*/ { id: 'Shown on {codes}' },
  written: /*i18n*/ { id: 'For {codes}. Written by hand, no cloud' },
  full: /*i18n*/ { id: 'The list is full: {count, number} changes.' },
  sheets: /*i18n*/ { id: '{count, plural, one {# sheet} other {# sheets}}' },
  ofVersion: /*i18n*/ { id: '{sheets}, version {version}' },
} as const;

/** Under the choice *For approval*. */
const MEANS = /*i18n*/ {
  id: 'For the people who check the design. The crew does not build from them.',
};

const DRAWINGS: Readonly<Record<DrawingStage, { readonly id: string }>> = {
  approval: /*i18n*/ { id: 'Drawings for approval' },
  construction: /*i18n*/ { id: 'Drawings for construction' },
  as_built: /*i18n*/ { id: 'As-built drawings' },
};

/** What stands in each paper that goes with the plant. */
const HANDOVER: Readonly<Record<HandoverPaperKind, { readonly id: string }>> = {
  manual: /*i18n*/ { id: 'How to switch off, clean and check the plant' },
  tests: /*i18n*/ { id: 'What to measure, with boxes to fill in by hand' },
  completion: /*i18n*/ { id: 'What was built, with a box for each panel number' },
};

const TROUBLE = {
  moved_on: /*i18n*/ { id: 'This was just changed. Look at it again.' },
  unsaved: /*i18n*/ { id: 'Your last change is not saved yet. Try again when it is.' },
  offline: /*i18n*/ { id: 'No connection. Try again.' },
  failed: /*i18n*/ { id: 'That did not work. Try again.' },
} as const;

/** No line ends inside a number: a word joiner stands after its dash. */
const listed = (codes: readonly string[]): string => codes.join(', ').replaceAll('-', '-\u2060');

export function studioAfterBuildWords(t: T) {
  return {
    ...eachWord(t, PLAIN),
    stage: (stage: DrawingStage) => drawingStageWord(t, stage),
    means: t(MEANS),
    row: (stage: DrawingStage) => t(WITH.row, { stage: drawingStageWord(t, stage) }),
    /** `day`: as the reader writes it. */
    from: (stage: DrawingStage, version: number, day: string) =>
      t(stage === 'as_built' ? WITH.builtFrom : WITH.since, { version: `${version}`, day }),
    change: (change: ChangeSaid, metres: (metres: number) => string) =>
      builtChangeWord(t, change, metres),
    /** What stands under a change that the design shows. */
    onSheets: ({ codes, clouded }: Pick<BuiltChange, 'codes' | 'clouded'>): TranslatedText =>
      codes.length === 0
        ? t(PLAIN.noSheet)
        : t(clouded ? WITH.clouds : WITH.shown, { codes: listed(codes) }),
    written: (codes: readonly string[]): TranslatedText =>
      codes.length === 0 ? t(PLAIN.noCloud) : t(WITH.written, { codes: listed(codes) }),
    full: (count: number) => t(WITH.full, { count }),
    drawings: (stage: DrawingStage) => t(DRAWINGS[stage]),
    /** `version`: the one that they are of; `null`: they have none yet. */
    sheets: (count: number, version: number | null) => {
      const sheets = t(WITH.sheets, { count });
      return version === null ? sheets : t(WITH.ofVersion, { sheets, version: `${version}` });
    },
    handover: (what: HandoverPaperKind) => ({
      title: handoverPaperWords(t).titleOf(what),
      under: t(HANDOVER[what]),
    }),
    trouble: eachWord(t, TROUBLE),
  };
}
