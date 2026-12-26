import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** Copies of a thing on the design: Rows, Mirror and Best spot, and why a copy has no place. */
const COPIES = {
  across: /*i18n*/ { id: 'Across' },
  down: /*i18n*/ { id: 'Down' },
  gap: /*i18n*/ { id: 'Gap' },
  rowsPlace: /*i18n*/ { id: '{count, plural, one {Place # copy} other {Place # copies}}' },
  rowsLeft: /*i18n*/ { id: '{count, plural, one {# does not fit here} other {# do not fit here}}' },
  rowsNone: /*i18n*/ { id: 'No copy fits here.' },
  rowsThere: /*i18n*/ { id: 'They stand there already.' },
  rowsAddOne: /*i18n*/ { id: 'Add one across or down.' },
  rowsOver: /*i18n*/ {
    id: '{count, plural, one {Only # more fits in this design.} other {Only # more fit in this design.}}',
  },
  mirrorTap: /*i18n*/ { id: 'Tap a roof side or its middle line' },
  mirrorOffRoof: /*i18n*/ { id: 'Its mirror would stand off the roof. Tap another line.' },
  mirrorOnRoof: /*i18n*/ { id: 'Its mirror would stand on a roof. Tap another line.' },
  mirrorTaken: /*i18n*/ { id: 'There is no room there. Tap another line.' },
  place: /*i18n*/ { id: 'Place' },
  moveHere: /*i18n*/ { id: 'Move it here' },
  bestNone: /*i18n*/ { id: 'It already stands where it shades the roof least.' },
  bestTaken: /*i18n*/ { id: 'The places with less shade are taken.' },
  bestNoRoom: /*i18n*/ { id: 'No place on this roof has room for it.' },
  bestGround: /*i18n*/ { id: 'Best spot is for a thing on a roof.' },
  bestNoPlace: /*i18n*/ { id: 'Best spot needs the site’s place on the map.' },
  copyNoRoom: /*i18n*/ { id: 'There is no room for a copy beside it. Add one with +.' },
} as const;

/** Why a mirrored copy has no place. */
const MIRROR_REFUSED = {
  off_roof: COPIES.mirrorOffRoof,
  on_roof: COPIES.mirrorOnRoof,
  taken: COPIES.mirrorTaken,
} as const;

/** Why Best spot moves nothing. */
const BEST_NONE = {
  here: COPIES.bestNone,
  taken: COPIES.bestTaken,
  no_room: COPIES.bestNoRoom,
} as const;

/** Why Best spot rests. */
const BEST_RESTS = { ground: COPIES.bestGround, no_place: COPIES.bestNoPlace } as const;

/** What Rows says of the copies it cannot place. */
const ROWS_NOTE = {
  left_out: COPIES.rowsLeft,
  none_fits: COPIES.rowsNone,
  there_already: COPIES.rowsThere,
  add_one: COPIES.rowsAddOne,
  over_limit: COPIES.rowsOver,
} as const;

/** The words of Rows, Mirror and Best spot, part of the studio canvas's. */
export function studioObjectsCopiesWords(t: T) {
  return {
    objectRowsAcross: t(COPIES.across),
    objectRowsDown: t(COPIES.down),
    objectRowsGap: t(COPIES.gap),
    objectRowsPlace: (count: number) => t(COPIES.rowsPlace, { count }),
    /** The copies Rows leaves out, none that fits, all there already, none asked, or past the design's limit. */
    objectRowsNote: (why: keyof typeof ROWS_NOTE, count: number): TranslatedText =>
      t(ROWS_NOTE[why], { count }),
    objectsMirrorTap: t(COPIES.mirrorTap),
    /** Mirror refused a tap: its copy has no place there. */
    objectsMirrorRefused: (why: keyof typeof MIRROR_REFUSED): TranslatedText =>
      t(MIRROR_REFUSED[why]),
    objectsPlace: t(COPIES.place),
    objectsMoveHere: t(COPIES.moveHere),
    /** Best spot moves nothing: the thing stands best, each better place is taken, or none has room. */
    objectsBestNone: (why: keyof typeof BEST_NONE): TranslatedText => t(BEST_NONE[why]),
    /** Why Best spot rests: the thing is on the ground, or the site has no place for the sun. */
    objectsBestRests: (why: keyof typeof BEST_RESTS): TranslatedText => t(BEST_RESTS[why]),
    /** Copy placed nothing. */
    objectsCopyNoRoom: t(COPIES.copyNoRoom),
  };
}
