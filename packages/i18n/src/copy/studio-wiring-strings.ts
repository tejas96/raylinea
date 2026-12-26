import type { TranslatedText } from '@raylinea/contracts';
import type { PlaceRefusal, StringFix, StringSpan } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { listOf } from './list-of';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/** A string in hand: its panels, how many fit, and the one thing that is wrong. */
const STRING = {
  name: /*i18n*/ { id: 'String {nth}' },
  input: /*i18n*/ { id: 'Input {input}' },
  boxInput: /*i18n*/ { id: 'Inverter {box} · Input {input}' },
  open: /*i18n*/ { id: '{where}. Open the inverter' },
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  freeToo: /*i18n*/ { id: '{panels}, {free, number} on no string' },
  fit: /*i18n*/ { id: '{least, number} to {most, number} fit' },
  noneGives: /*i18n*/ { id: 'No string can give a panel' },
  equal: /*i18n*/ { id: 'Strings on one input stay equal' },
  andMore: /*i18n*/ { id: 'and {count, number} more' },
  hint: /*i18n*/ { id: 'Tap or drag panels to add them.' },
  less: /*i18n*/ { id: 'One panel less' },
  more: /*i18n*/ { id: 'One panel more' },
  ends: /*i18n*/ { id: 'Swap ends' },
  endsAt: /*i18n*/ { id: 'Plus at panel {plus}, minus at panel {minus}' },
  otherInverter: /*i18n*/ { id: 'Another inverter' },
  typeNumber: /*i18n*/ { id: 'Type the real number' },
} as const;

const WRONG = {
  long: /*i18n*/ { id: 'Too long: {volts} volts on a cold dawn' },
  breaks: /*i18n*/ { id: 'The inverter breaks above {volts}' },
  rule: /*i18n*/ { id: 'The rule for a building is {volts} at most' },
  panel: /*i18n*/ { id: 'The panel allows {volts} at most' },
  short: /*i18n*/ { id: 'Too short: the inverter stops on a hot day' },
  needs: /*i18n*/ { id: '{count, plural, one {It needs # panel} other {It needs # panels}}' },
  unequal: /*i18n*/ {
    id: '{count, plural, one {String {strings} must be equal} other {Strings {strings} must be equal}}',
  },
  share: /*i18n*/ { id: 'They share input {input}: {counts} panels now' },
  waits: /*i18n*/ { id: 'A bit long: {volts} volts on a cold dawn' },
  waitsWhy: /*i18n*/ { id: 'The inverter waits until it is under {volts}' },
} as const;

const FIX = {
  it: /*i18n*/ { id: 'Make it {count, number}' },
  both: /*i18n*/ { id: 'Make both {count, number}' },
  all: /*i18n*/ { id: 'Make all {strings, number} {count, number} long' },
  parts: /*i18n*/ { id: 'Make {lengths}' },
  partsMany: /*i18n*/ { id: 'Make {count, number} strings' },
  andFree: /*i18n*/ { id: '{made}, {count, number} free' },
} as const;

const LIST = {
  allOn: /*i18n*/ {
    id: '{count, plural, one {The # panel is on a string} other {All # panels are on a string}}',
  },
  allOnLine: /*i18n*/ {
    id: '{count, plural, one {The # panel is on a line} other {All # panels are on a line}}',
  },
  allOnBoth: /*i18n*/ { id: 'All {count, number} panels are on a string or a line' },
  cable: /*i18n*/ { id: '{where} · {length} of cable' },
} as const;

/** A free place of an input, and what may come to it. */
const PLACE = {
  room: /*i18n*/ { id: 'Input {input} has room' },
  boxRoom: /*i18n*/ { id: 'Inverter {box}, input {input} has room' },
  bring: /*i18n*/ { id: 'Bring a string to input {input}' },
  after: /*i18n*/ { id: '{count, plural, one {# panel then} other {# panels then}}' },
  fresh: /*i18n*/ { id: 'new string' },
  how: /*i18n*/ { id: 'Tap one here or on the roof. It moves to this place.' },
  full: /*i18n*/ { id: 'no room' },
  otherWay: /*i18n*/ { id: 'other way' },
  otherPanel: /*i18n*/ { id: 'other panel' },
  only: /*i18n*/ { id: '{count, number} only' },
  tooLong: /*i18n*/ { id: 'too long' },
  tooShort: /*i18n*/ { id: 'too short' },
  tooMany: /*i18n*/ { id: 'too many' },
} as const;

/** Panels on no string. */
const FREE = {
  join: /*i18n*/ { id: '{count, plural, one {Join it} other {Join them}}' },
  joinTo: /*i18n*/ {
    id: '{count, plural, one {It joins string {nth}} other {They join string {nth}}}',
  },
  joinFar: /*i18n*/ {
    id: '{count, plural, one {It joins string {nth}, with {length} more cable} other {They join string {nth}, with {length} more cable}}',
  },
  empty: /*i18n*/ { id: 'Use inverter {nth}' },
  emptyWhy: /*i18n*/ {
    id: '{count, plural, one {It is empty. # panel goes on it} other {It is empty. # panels go on it}}',
  },
  more: /*i18n*/ { id: 'One more inverter' },
  moreWhy: /*i18n*/ {
    id: '{panels, plural, one {{count, number} then. The # panel makes power} other {{count, number} then. All # panels make power}}',
  },
  bigger: /*i18n*/ { id: 'One bigger inverter' },
  biggerWhy: /*i18n*/ {
    id: '{count, plural, one {{kw} takes the # panel} other {{kw} takes all #}}',
  },
  away: /*i18n*/ { id: '{count, plural, one {Take it away} other {Take them away}}' },
  awayWhy: /*i18n*/ {
    id: '{count, plural, one {# panel stays, {kw}} other {# panels stay, {kw}}}',
  },
  leave: /*i18n*/ { id: '{count, plural, one {Leave it} other {Leave them}}' },
  leaveWhy: /*i18n*/ {
    id: '{count, plural, one {It makes no power} other {They make no power}}',
  },
} as const;

/** Past this many lengths a line counts the strings: `listOf` names four. */
const NAMED_MOST = 4;

const listed = (t: T, numbers: readonly number[]): TranslatedText =>
  listOf(
    t,
    numbers.map((n) => assembled(String(n))),
  );

/** The one act that puts a string right, by what it does. */
function fixWord(t: T, fix: StringFix): TranslatedText {
  if (fix.to === 'parts') {
    const { lengths } = fix;
    return lengths.length > NAMED_MOST
      ? t(FIX.partsMany, { count: lengths.length })
      : t(FIX.parts, { lengths: listed(t, lengths) });
  }
  const { strings, length: count, off } = fix;
  const many = strings === 2 ? t(FIX.both, { count }) : t(FIX.all, { strings, count });
  const made = strings === 1 ? t(FIX.it, { count }) : many;
  return off === 0 ? made : t(FIX.andFree, { made, count: off });
}

function refusedWord(t: T, refused: PlaceRefusal): TranslatedText {
  switch (refused.why) {
    case 'full':
      return t(PLACE.full);
    case 'other_way':
      return t(PLACE.otherWay);
    case 'other_panel':
      return t(PLACE.otherPanel);
    case 'other_length':
      return t(PLACE.only, { count: refused.length });
    case 'too_long':
      return t(PLACE.tooLong);
    case 'too_short':
      return t(PLACE.tooShort);
    case 'too_many':
      return t(PLACE.tooMany);
  }
}

/** Two lines: what is wrong, and what follows from it. */
export interface SaidWrong {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
}

const STOPS: Readonly<Record<StringSpan['stop'], { id: string }>> = {
  inverter: WRONG.breaks,
  place: WRONG.rule,
  panel: WRONG.panel,
};

export function studioWiringStringsWords(t: T) {
  const panels = (count: number) => t(STRING.panels, { count });
  const where = (box: number | null, input: number): TranslatedText =>
    box === null ? t(STRING.input, { input }) : t(STRING.boxInput, { box, input });
  return {
    name: (nth: number) => t(STRING.name, { nth }),
    /** Where it ends: "Input 1", or "Inverter 2 · Input 1" with several. */
    where,
    openWhere: (at: TranslatedText) => t(STRING.open, { where: at }),
    panels,
    /** "15 panels, 2 on no string". */
    panelsFree: (count: number, free: number): TranslatedText =>
      free === 0 ? panels(count) : t(STRING.freeToo, { panels: panels(count), free }),
    fit: (least: number, most: number) => t(STRING.fit, { least, most }),
    noneGives: t(STRING.noneGives),
    equal: t(STRING.equal),
    hint: t(STRING.hint),
    less: t(STRING.less),
    more: t(STRING.more),
    swapEnds: t(STRING.ends),
    otherInverter: t(STRING.otherInverter),
    /** The inverter's limit is only guessed: its datasheet says the real one. */
    typeNumber: t(STRING.typeNumber),
    endsAt: (ends: { readonly plus: number; readonly minus: number }) => t(STRING.endsAt, ends),
    wrong: {
      /** More volts than something on its way takes; `stop` says of what. */
      long: (coldV: number, stopV: number, stop: StringSpan['stop'], say: WiringFigures) => ({
        title: t(WRONG.long, { volts: say.number(coldV) }),
        line: t(STOPS[stop], { volts: say.number(stopV) }),
      }),
      short: (least: number): SaidWrong => ({
        title: t(WRONG.short),
        line: t(WRONG.needs, { count: least }),
      }),
      unequal: (nths: readonly number[], input: number, counts: readonly number[]): SaidWrong => ({
        title: t(WRONG.unequal, { count: nths.length, strings: listed(t, nths) }),
        line: t(WRONG.share, { input, counts: listed(t, counts) }),
      }),
      waits: (coldV: number, worksV: number, say: WiringFigures): SaidWrong => ({
        title: t(WRONG.waits, { volts: say.number(coldV) }),
        line: t(WRONG.waitsWhy, { volts: say.number(worksV) }),
      }),
    },
    fix: (fix: StringFix) => fixWord(t, fix),
    /** Strings that changed too and have no room in the line. */
    andMore: (count: number) => t(STRING.andMore, { count }),
    list: {
      /** `strings` and `lines`: how many of each the wiring has. */
      allOn: (count: number, { strings, lines }: Readonly<Record<'strings' | 'lines', number>>) =>
        t(lines === 0 ? LIST.allOn : strings === 0 ? LIST.allOnLine : LIST.allOnBoth, { count }),
      /** "Input 1 · 66 m of cable"; `length` `null` while the cables are worked out. */
      row: (at: TranslatedText, length: string | null): TranslatedText =>
        length === null ? at : t(LIST.cable, { where: at, length }),
    },
    room: {
      title: (box: number | null, input: number): TranslatedText =>
        box === null ? t(PLACE.room, { input }) : t(PLACE.boxRoom, { box, input }),
      /** The + of an input, as a screen reader says it. */
      bring: (input: number) => t(PLACE.bring, { input }),
      after: (count: number) => t(PLACE.after, { count }),
      fresh: t(PLACE.fresh),
      how: t(PLACE.how),
      refused: (refused: PlaceRefusal) => refusedWord(t, refused),
    },
    free: {
      join: (count: number) => t(FREE.join, { count }),
      /** `length`: how much more cable `count` panels take, where that is a lot. */
      joinTo: (count: number, nth: number, length: string | null) =>
        length === null ? t(FREE.joinTo, { count, nth }) : t(FREE.joinFar, { count, nth, length }),
      empty: (nth: number) => t(FREE.empty, { nth }),
      emptyWhy: (count: number) => t(FREE.emptyWhy, { count }),
      more: t(FREE.more),
      /** `count` inverters then. */
      moreWhy: (count: number, all: number) => t(FREE.moreWhy, { count, panels: all }),
      bigger: t(FREE.bigger),
      biggerWhy: (kw: string, count: number) => t(FREE.biggerWhy, { kw, count }),
      away: (count: number) => t(FREE.away, { count }),
      awayWhy: (count: number, kw: string) => t(FREE.awayWhy, { count, kw }),
      leave: (count: number) => t(FREE.leave, { count }),
      leaveWhy: (count: number) => t(FREE.leaveWhy, { count }),
    },
  };
}
