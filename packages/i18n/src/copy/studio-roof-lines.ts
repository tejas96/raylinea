import type { TranslatedText } from '@raylinea/contracts';
import type { RoofName } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { roofNameWord } from './studio-roof-kinds';

type T = Translator['t'];

/**
 * Lines traced on a roof with the pencil, and round sides (the pencil plan's
 * 4.1–4.4): the pill's Finish line and what it names, the hint that a line can be traced, a picked
 * line's words, and a round side's.
 */
const LINE = {
  finish: /*i18n*/ { id: 'Finish line' },
  on: /*i18n*/ { id: 'Line on {roof}' },
  hint: /*i18n*/ { id: 'Tap each corner of a roof, or trace a line across one' },
  picked: /*i18n*/ { id: 'Line picked. Tap × to remove it, or drag an end.' },
  removed: /*i18n*/ { id: 'Line removed. Undo puts it back.' },
  moved: /*i18n*/ { id: 'Line moved.' },
  remove: /*i18n*/ { id: 'Remove line {number}' },
  line: /*i18n*/ { id: 'Line {number}' },
  end: /*i18n*/ { id: 'End of line {number}' },
  turnFace: /*i18n*/ { id: 'Turn face {number}' },
  round: /*i18n*/ { id: 'Round' },
  roundAlong: /*i18n*/ { id: 'Round side, {length} along it' },
  roundAcross: /*i18n*/ { id: 'Circle, {length} across' },
  roundBend: /*i18n*/ { id: 'Bend the round side' },
  madeRound: /*i18n*/ { id: 'Round side. Drag its handle to make it more or less round.' },
  madeCircle: /*i18n*/ { id: 'A round roof. Undo gives back its corners.' },
  roundBent: /*i18n*/ { id: 'Round side bent.' },
  roundStraight: /*i18n*/ { id: 'A straight side again. Undo makes it round.' },
} as const;

/** The lines' words, part of the roof step's (`studioRoofWords`). */
export function studioRoofLinesWords(t: T) {
  return {
    /** The pill's act that ends a line. */
    finishLine: t(LINE.finish),
    /** The pill's status while the drawing may be a line: the roof it is on. */
    lineOn: (roof: RoofName): TranslatedText => t(LINE.on, { roof: roofNameWord(t, roof) }),
    /** The one line before the first corner, once a roof stands: a line can be traced too. */
    drawLineHint: t(LINE.hint),
    linePicked: t(LINE.picked),
    lineRemoved: t(LINE.removed),
    lineMoved: t(LINE.moved),
    /** A line's name, its ×, its ends and a face's arrow, as a screen reader says them. */
    lineName: (number: number) => t(LINE.line, { number }),
    lineRemove: (number: number) => t(LINE.remove, { number }),
    lineEnd: (number: number) => t(LINE.end, { number }),
    turnFace: (number: number) => t(LINE.turnFace, { number }),
    /** Round, on the line after a close, and a round side's words (the pencil plan's 4.4). */
    round: t(LINE.round),
    roundAlong: (length: string) => t(LINE.roundAlong, { length }),
    roundAcross: (length: string) => t(LINE.roundAcross, { length }),
    roundBend: t(LINE.roundBend),
    /** Round said once made: a circle has no handle, so it says so plainly. */
    madeRound: (full: boolean) => t(full ? LINE.madeCircle : LINE.madeRound),
    roundBent: (straight: boolean) => t(straight ? LINE.roundStraight : LINE.roundBent),
  };
}
