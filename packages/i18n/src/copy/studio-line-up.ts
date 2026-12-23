import type { TranslatedText } from '@raylinea/contracts';
import type { LineUpSheetLine, LineUpStatus } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * Line up the picture (RFC "Line up the true-position picture in 2D", board v7): the
 * chip's word on the straight-down picture, the foot's notes, Match a corner's two steps and the
 * short sheet. Back to automatic, Done, Close and the arrows' names are the studio's own words.
 */
const LINE_UP = {
  title: /*i18n*/ { id: 'Line up the picture' },
  automatic: /*i18n*/ { id: 'Automatic' },
  byHand: /*i18n*/ { id: 'By hand' },
  pending: /*i18n*/ { id: 'Lining up…' },
  notLinedUp: /*i18n*/ { id: 'Not lined up' },
  chipLabel: /*i18n*/ { id: 'Line up the picture · {status}' },
  lineAutomatic: /*i18n*/ { id: 'Lined up automatically' },
  lineByHand: /*i18n*/ { id: 'Moved by hand' },
  lineMatched: /*i18n*/ { id: 'Matched a corner' },
  moved: /*i18n*/ { id: 'Moved' },
  north: /*i18n*/ { id: '{length} N' },
  south: /*i18n*/ { id: '{length} S' },
  east: /*i18n*/ { id: '{length} E' },
  west: /*i18n*/ { id: '{length} W' },
  compare: /*i18n*/ { id: 'Compare' },
  match: /*i18n*/ { id: 'Match a corner' },
  adjust: /*i18n*/ { id: 'Adjust' },
  hint: /*i18n*/ { id: 'Drag the photo until the roof sits under your lines' },
  linedUpNote: /*i18n*/ { id: 'Lined up to your roofs' },
  notLinedUpNote: /*i18n*/ { id: 'Not lined up to your roofs' },
  noRoofs: /*i18n*/ { id: 'Draw a roof first to line up to it' },
  matchPhoto: /*i18n*/ { id: 'Tap a roof corner on the photo' },
  matchLines: /*i18n*/ { id: 'Now tap the same corner on your lines' },
  matchStop: /*i18n*/ { id: 'Stop matching' },
  lineUp: /*i18n*/ { id: 'Line up' },
} as const;

/** Line up, the act: the road view's own line-up says the same (`studio-road.ts`). */
export const LINE_UP_ACT = LINE_UP.lineUp;

const STATUS = {
  automatic: LINE_UP.automatic,
  by_hand: LINE_UP.byHand,
  pending: LINE_UP.pending,
  not_lined_up: LINE_UP.notLinedUp,
} as const satisfies Record<LineUpStatus, unknown>;

const SHEET_LINE = {
  automatic: LINE_UP.lineAutomatic,
  by_hand: LINE_UP.lineByHand,
  matched: LINE_UP.lineMatched,
  not_lined_up: LINE_UP.notLinedUp,
} as const satisfies Record<LineUpSheetLine, unknown>;

/** The line-up's words, part of the studio canvas's (`studioCanvasWords`). */
export function studioLineUpWords(t: T) {
  return {
    lineUpTitle: t(LINE_UP.title),
    /** The chip's word on the straight-down picture. */
    lineUpStatus: (status: LineUpStatus): TranslatedText => t(STATUS[status]),
    /** The chip's word, spoken as the button it is: it opens the sheet. */
    lineUpChipLabel: (status: LineUpStatus): TranslatedText =>
      t(LINE_UP.chipLabel, { status: t(STATUS[status]) }),
    /** The line under the sheet's title. */
    lineUpLine: (line: LineUpSheetLine): TranslatedText => t(SHEET_LINE[line]),
    lineUpMoved: t(LINE_UP.moved),
    /** How far the photo is moved north or south, the length already formatted. */
    lineUpNorth: (length: string, north: boolean): TranslatedText =>
      t(north ? LINE_UP.north : LINE_UP.south, { length }),
    lineUpEast: (length: string, east: boolean): TranslatedText =>
      t(east ? LINE_UP.east : LINE_UP.west, { length }),
    lineUpCompare: t(LINE_UP.compare),
    lineUpMatch: t(LINE_UP.match),
    lineUpAdjust: t(LINE_UP.adjust),
    lineUpHint: t(LINE_UP.hint),
    lineUpLinedUp: t(LINE_UP.linedUpNote),
    lineUpNotLinedUp: t(LINE_UP.notLinedUpNote),
    lineUpNoRoofs: t(LINE_UP.noRoofs),
    /** Match a corner's step: 1 on the photo, 2 on the lines. */
    lineUpMatchStep: (step: 'photo' | 'lines'): TranslatedText =>
      t(step === 'photo' ? LINE_UP.matchPhoto : LINE_UP.matchLines),
    /** × between Match a corner's taps: nothing moves, the sheet returns. */
    lineUpMatchStop: t(LINE_UP.matchStop),
    /** The Picture menu's Line up, its own row under the pictures. */
    lineUpFromMenu: t(LINE_UP.lineUp),
  };
}
