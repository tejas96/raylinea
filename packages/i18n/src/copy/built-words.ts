import type { TranslatedText } from '@raylinea/contracts';
import {
  type BuiltHow,
  type BuiltWhat,
  type BuiltWords,
  type ChangeSaid,
  DRAWING_STAGES,
  type DrawingStage,
  formatDate,
  numbersSaid,
  PAPER_LANGUAGE,
} from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { shownAsSent } from './assembled';
import type { DrawingFigures } from './drawing-figures';
import { NOT_SAID } from './drawing-head';
import { objectKindName } from './studio-objects';
import { roofNameWord } from './studio-roof-kinds';
import { compassWord } from './studio-sheet';

type T = Translator['t'];

/** What the drawings are for, and what is not as it was in the ones that the crew built from: on paper and on a screen. */
const STAGE: Readonly<Record<DrawingStage, MessageRef>> = {
  approval: /*i18n*/ { id: 'For approval' },
  construction: /*i18n*/ { id: 'For construction' },
  as_built: /*i18n*/ { id: 'As built' },
};

export const drawingStageWord = (t: T, stage: DrawingStage): TranslatedText => t(STAGE[stage]);

/** A kept paper may say a stage that this release does not know: it is not said to be another one. */
const stageKnown = (stage: string): DrawingStage | undefined =>
  DRAWING_STAGES.find((each) => each === stage);

/** `one`: there is only one of it, so it has no number. */
type Numbered = { readonly one: MessageRef; readonly many: MessageRef };
const NUMBERED: Readonly<
  Record<'table' | 'steel' | 'walkway' | 'inverter' | 'battery' | 'string', Numbered>
> = {
  table: {
    one: /*i18n*/ { id: 'Table' },
    many: /*i18n*/ { id: '{count, plural, one {Table {numbers}} other {Tables {numbers}}}' },
  },
  steel: {
    one: /*i18n*/ { id: 'Steel of the table' },
    many: /*i18n*/ {
      id: '{count, plural, one {Steel of table {numbers}} other {Steel of tables {numbers}}}',
    },
  },
  walkway: {
    one: /*i18n*/ { id: 'Walkway' },
    many: /*i18n*/ { id: '{count, plural, one {Walkway {numbers}} other {Walkways {numbers}}}' },
  },
  inverter: {
    one: /*i18n*/ { id: 'Inverter' },
    many: /*i18n*/ {
      id: '{count, plural, one {Inverter {numbers}} other {Inverters {numbers}}}',
    },
  },
  battery: {
    one: /*i18n*/ { id: 'Battery' },
    many: /*i18n*/ {
      id: '{count, plural, one {Battery {numbers}} other {Batteries {numbers}}}',
    },
  },
  string: {
    one: /*i18n*/ { id: 'String' },
    many: /*i18n*/ { id: '{count, plural, one {String {numbers}} other {Strings {numbers}}}' },
  },
};
const WHOLE = {
  panels: /*i18n*/ { id: 'Panel model' },
  guards: /*i18n*/ { id: 'Rails, lifelines and ways up' },
  steel_round: /*i18n*/ { id: 'Other steel' },
  wiring_round: /*i18n*/ { id: 'Cables, boards and earthing' },
  site: /*i18n*/ { id: 'Place, supply and power company' },
} as const;
const VALUES = /*i18n*/ { id: 'Values that follow from these changes' };
const THING = /*i18n*/ { id: '{thing} {numbers}' };

type Named = Exclude<BuiltWhat, { readonly is: 'values' }>;

function whatOf(t: T, what: Named, numbers: ChangeSaid['numbers']): TranslatedText {
  const said = shownAsSent(numbersSaid(numbers));
  if (what.is === 'roof') return roofNameWord(t, what.name);
  if (what.is === 'thing') {
    const thing = objectKindName(t, what.kind);
    return numbers.length === 0 ? thing : t(THING, { thing, numbers: said });
  }
  if (isWhole(what)) return t(WHOLE[what.is]);
  const { one, many } = NUMBERED[what.is];
  return numbers.length === 0 ? t(one) : t(many, { count: numbers.length, numbers: said });
}

const isWhole = (what: Named): what is { readonly is: keyof typeof WHOLE } => what.is in WHOLE;

const HOW = {
  new: /*i18n*/ { id: '{thing}: new' },
  gone: /*i18n*/ { id: '{thing}: gone' },
  changed: /*i18n*/ { id: '{thing}: not as it was' },
  moved: /*i18n*/ { id: '{thing} moved {length} {way}' },
  movedAll: /*i18n*/ { id: '{thing} moved {length}' },
  longer: /*i18n*/ { id: '{thing}: {length} longer' },
  shorter: /*i18n*/ { id: '{thing}: {length} shorter' },
  range: /*i18n*/ { id: '{least} to {most}' },
} as const;

function howOf(
  t: T,
  thing: TranslatedText,
  how: BuiltHow,
  metres: (metres: number) => string,
): TranslatedText {
  if (!('least' in how)) return t(HOW[how.is], { thing });
  const [least, most] = [metres(how.least), metres(how.most)];
  const length = least === most ? least : t(HOW.range, { least, most });
  if (how.is !== 'moved') return t(HOW[how.is], { thing, length });
  return how.way === null
    ? t(HOW.movedAll, { thing, length })
    : t(HOW.moved, { thing, length, way: compassWord(t, how.way) });
}

/** A change as one line: "Table 3 moved 0.20 m south". */
export const builtChangeWord = (
  t: T,
  { what, numbers, how }: ChangeSaid,
  metres: (metres: number) => string,
): TranslatedText =>
  what.is === 'values' ? t(VALUES) : howOf(t, whatOf(t, what, numbers), how, metres);

const SHEET = {
  title: /*i18n*/ { id: 'What changed on site' },
  since: /*i18n*/ { id: 'Since version {version}, for construction on {day}' },
  noBase: /*i18n*/ {
    id: 'No version was marked “For construction”. So no cloud shows what changed.',
  },
  inDesign: /*i18n*/ { id: 'In the design. A red cloud marks each one. A new sheet has no cloud.' },
  byHand: /*i18n*/ { id: 'Written by a person. No cloud marks these.' },
  none: /*i18n*/ { id: 'The design is as it was.' },
  noneByHand: /*i18n*/ { id: 'None.' },
  onSheets: /*i18n*/ { id: '{change}. Sheets: {codes}.' },
} as const;

/** The sheets of G-01 after the cover, in the papers' own language. */
export const builtWords = (t: T, { pack, lengthUnit }: DrawingFigures): BuiltWords => ({
  status: (said) => {
    const stage = said === null ? undefined : stageKnown(said);
    return stage === undefined ? NOT_SAID : drawingStageWord(t, stage);
  },
  title: t(SHEET.title),
  since: (version, day) =>
    t(SHEET.since, { version: `${version}`, day: formatDate(pack, day, PAPER_LANGUAGE) }),
  ...{ noBase: t(SHEET.noBase), inDesign: t(SHEET.inDesign), byHand: t(SHEET.byHand) },
  ...{ none: t(SHEET.none), noneByHand: t(SHEET.noneByHand) },
  change: (change) => builtChangeWord(t, change, lengthUnit),
  onSheets: (change, codes) =>
    codes.length === 0
      ? change
      : // A person may have ended the line with a full stop.
        t(SHEET.onSheets, { change: change.replace(/[.\s]+$/, ''), codes: codes.join(', ') }),
});
