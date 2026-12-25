import type { TranslatedText } from '@raylinea/contracts';
import type { CompassWay, RoofName, RoofShape } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { roofNameWord } from './studio-roof-kinds';
import { compassWord, shapeWord } from './studio-sheet';

type T = Translator['t'];

/**
 * Lines traced on a roof with the pencil, and round sides: the pill's Finish line and what it names, a picked
 * line's words, and a round side's.
 */
const LINE = {
  finish: /*i18n*/ { id: 'Finish line' },
  on: /*i18n*/ { id: 'Line on {roof}' },
  picked: /*i18n*/ { id: 'Line picked. Tap × to remove it, or drag an end.' },
  removed: /*i18n*/ { id: 'Line removed. Undo puts it back.' },
  removedOthers: /*i18n*/ {
    id: 'Line removed, with the lines that ended on it. Undo puts them back.',
  },
  removedAllFlat: /*i18n*/ { id: 'Lines removed. The roof is flat now. Undo puts them back.' },
  removedAllShape: /*i18n*/ {
    id: 'Lines removed. The roof’s shape is {shape} now. Undo puts them back.',
  },
  removedFlat: /*i18n*/ { id: 'Line removed. The roof is flat now. Undo puts it back.' },
  removedShape: /*i18n*/ {
    id: 'Line removed. The roof’s shape is {shape} now. Undo puts it back.',
  },
  moved: /*i18n*/ { id: 'Line moved.' },
  remove: /*i18n*/ { id: 'Remove line {number}' },
  line: /*i18n*/ { id: 'Line {number}' },
  end: /*i18n*/ { id: 'End of line {number}' },
  turnFace: /*i18n*/ { id: 'Turn face {number}' },
  faceTurned: /*i18n*/ { id: 'Face {number} slopes down {way} now. Undo puts it back.' },
  round: /*i18n*/ { id: 'Round' },
  roundAlong: /*i18n*/ { id: 'Round side, {length} along it' },
  roundAcross: /*i18n*/ { id: 'Circle, {length} across' },
  roundAcrossSet: /*i18n*/ { id: 'Circle, {length} across. Change it' },
  roundBend: /*i18n*/ { id: 'Bend the round side' },
  madeRound: /*i18n*/ { id: 'Round side. Drag its handle to make it more or less round.' },
  madeCircle: /*i18n*/ {
    id: 'A round roof. Tap its width to set it. Undo gives back its corners.',
  },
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
    linePicked: t(LINE.picked),
    /**
     * With no line left, the shape the roof stands in: what its material starts as. `others`: the lines that
     * ended on it went with it.
     */
    lineRemoved: (shape: RoofShape | null, others: boolean) => {
      if (shape === null) return t(others ? LINE.removedOthers : LINE.removed);
      if (shape === 'flat') return t(others ? LINE.removedAllFlat : LINE.removedFlat);
      const words = { shape: shapeWord(t, shape) };
      return t(others ? LINE.removedAllShape : LINE.removedShape, words);
    },
    lineMoved: t(LINE.moved),
    /** A line's name, its ×, its ends and a face's arrow, as a screen reader says them. */
    lineName: (number: number) => t(LINE.line, { number }),
    lineRemove: (number: number) => t(LINE.remove, { number }),
    lineEnd: (number: number) => t(LINE.end, { number }),
    turnFace: (number: number) => t(LINE.turnFace, { number }),
    faceTurned: (number: number, way: CompassWay) =>
      t(LINE.faceTurned, { number, way: compassWord(t, way) }),
    /** Round, on the line after a close, and a round side's words. */
    round: t(LINE.round),
    roundAlong: (length: string) => t(LINE.roundAlong, { length }),
    roundAcross: (length: string) => t(LINE.roundAcross, { length }),
    roundAcrossSet: (length: string) => t(LINE.roundAcrossSet, { length }),
    roundBend: t(LINE.roundBend),
    /** Round said once made: a circle has no handle, so it says so plainly. */
    madeRound: (full: boolean) => t(full ? LINE.madeCircle : LINE.madeRound),
    roundBent: (straight: boolean) => t(straight ? LINE.roundStraight : LINE.roundBent),
  };
}
