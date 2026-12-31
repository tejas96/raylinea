import type { SteelJointFacts } from '../format/steel-joint-facts';
import { type HoleKinds, holeDrawn, holeHalf, kindOfHole } from './drawing-holes-kinds';
import { wordsWide } from './drawing-letters';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { boxDrawn, CAPS, marksOf, roundedBox, wordsAmid, wordsDrawn } from './drawing-pen';
import { inkOfPiece } from './drawing-shop';
import type { DrawingWords } from './drawing-words';
import type { SteelHole } from './steel-holes';
import { holesTooNear } from './steel-holes-near';
import type { HoleSide } from './steel-parts';
import type { PieceMark } from './steel-piece-marks';

/**
 * One kind of piece as the workshop drills it: its sides one over the other, each with its holes and how far each of
 * them is from the left end. Not to scale: holes stand apart as far as their numbers need.
 */

export const CARD_W = 143;
const SIDES: readonly HoleSide[] = ['top', 'web', 'face', 'under'];
/** For the name of a side, before the piece. */
const SIDE_W = 11;
const BAR_MOST = CARD_W - SIDE_W;
const BAR_LEAST = 34;
const HEAD_H = 8.6;
const FOOT_H = 4.4;
const BAND_H = 5.4;
const TAG_H = 5.8;
const NAME = 4.4;
const SMALL = 3.5;
const NUMBER = 3.1;
const SIDE = 2.9;
/** Between two numbers, or two holes. */
const APART = 0.9;
/** From an end of the piece to its first hole. */
const END = 0.8;
const LINE = 0.25;

/** A hole and where it is drawn, from the left end of the piece. */
interface Placed {
  readonly hole: SteelHole;
  readonly x: number;
}

/** A side with holes, its numbers standing or lying over it. */
interface Side {
  readonly side: HoleSide;
  readonly holes: readonly Placed[];
}

/** How far a hole is from the left end, and how far it is off the middle line of its side. */
const numberOf = ({ atMm, acrossMm }: SteelHole): string => {
  if (acrossMm === 0) return `${atMm}`;
  return `${atMm} ${acrossMm > 0 ? '+' : '−'}${Math.abs(acrossMm)}`;
};

/** How far a hole and its number reach along the piece, from its middle. */
const halfOf = (hole: SteelHole, kinds: HoleKinds, turned: boolean): number =>
  Math.max(
    holeHalf(kindOfHole(kinds, hole).says),
    turned ? (NUMBER * CAPS) / 2 : wordsWide(numberOf(hole), NUMBER) / 2,
  );

/**
 * The holes along a piece `wide` long, in their order: each as far as it is in truth, or as far as the one before it
 * on its side leaves it. The second answer is how long the piece must be drawn for them.
 */
function spread(
  { holes, cutMm }: PieceMark,
  wide: number,
  halves: (hole: SteelHole) => number,
): readonly [placed: readonly Placed[], needs: number] {
  const free = new Map<HoleSide, number>();
  let last = 0;
  const forth = holes.map((hole) => {
    const half = halves(hole);
    last = Math.max((hole.atMm / cutMm) * wide, last, (free.get(hole.side) ?? END) + half);
    free.set(hole.side, last + half + APART);
    return last;
  });
  // Those that were pushed past the right end come back, each no nearer to the next than it may be.
  const ends = new Map<HoleSide, number>();
  let next = wide;
  const placed = holes
    .map((hole, i) => ({ hole, x: forth[i] ?? 0 }))
    .reverse()
    .map(({ hole, x }) => {
      const half = halves(hole);
      next = Math.min(x, next, (ends.get(hole.side) ?? wide - END) - half);
      ends.set(hole.side, next - half - APART);
      return { hole, x: next };
    })
    .reverse();
  const left = Math.min(0, ...[...ends.values()].map((x) => x + APART - END));
  return [placed, wide - left];
}

/** A piece laid out: its length on the sheet, its sides, and whether the numbers stand on end. */
interface Laid {
  readonly wide: number;
  /** Under 1 where so many holes need smaller letters. */
  readonly size: number;
  readonly turned: boolean;
  readonly sides: readonly Side[];
}

function laidOut(mark: PieceMark, kinds: HoleKinds, longestMm: number): Laid {
  const wish = Math.max(BAR_LEAST, (mark.cutMm / longestMm) * BAR_MOST);
  const needsOf = (turned: boolean) => spread(mark, wish, (hole) => halfOf(hole, kinds, turned))[1];
  const turned = needsOf(false) > BAR_MOST;
  const needs = turned ? needsOf(true) : needsOf(false);
  const size = Math.min(1, BAR_MOST / needs);
  const wide = Math.min(needs, BAR_MOST);
  const [placed] = spread(mark, wide, (hole) => halfOf(hole, kinds, turned) * size);
  const sides = SIDES.flatMap((side): readonly Side[] => {
    const holes = placed.filter(({ hole }) => hole.side === side);
    return holes.length === 0 ? [] : [{ side, holes }];
  });
  return { wide, size, turned, sides };
}

/** How high the numbers of a side stand over it. */
const numbersHigh = ({ holes }: Side, { turned, size }: Laid): number =>
  turned
    ? Math.max(...holes.map(({ hole }) => wordsWide(numberOf(hole), NUMBER * size))) + 1.4
    : NUMBER + 1.3;

function sideDrawn(
  { side, holes }: Side,
  laid: Laid,
  [x, y]: Spot,
  { kinds, words }: { readonly kinds: HoleKinds; readonly words: DrawingWords },
): readonly SheetMark[] {
  const { wide, size, turned } = laid;
  const middle = y + BAND_H / 2;
  const letters = NUMBER * size;
  const number = ({ hole, x: right }: Placed): DrawingMark =>
    turned
      ? wordsDrawn(numberOf(hole), [x + right + (letters * CAPS) / 2, y - 0.9], letters, {
          turnDeg: 90,
        })
      : wordsDrawn(numberOf(hole), [x + right, y - 0.9], letters, { from: 'middle' });
  return [
    ...marksOf('steel', [
      boxDrawn({ ink: 'soft', fill: 'head', wide: LINE }, { x, y, w: wide, h: BAND_H }),
    ]),
    ...marksOf(
      'hole',
      holes.flatMap(({ hole, x: right }) =>
        holeDrawn(kindOfHole(kinds, hole), [x + right, middle], size),
      ),
    ),
    ...marksOf('size', holes.map(number)),
    ...marksOf('name', [
      wordsDrawn(words.steel.holes.side[side], [x - SIDE_W, middle + (SIDE * CAPS) / 2], SIDE, {
        ink: 'soft',
      }),
    ]),
  ];
}

/** A piece on the fabrication drawing: how high it stands, and its marks once its place is known. */
export interface Card {
  readonly h: number;
  readonly at: (spot: Spot) => readonly SheetMark[];
}

export interface CardAsk {
  readonly mark: PieceMark;
  readonly section: string;
  readonly kinds: HoleKinds;
  readonly longestMm: number;
  readonly joints: SteelJointFacts;
}

export function cardOf(ask: CardAsk, words: DrawingWords): Card {
  const { mark, section, kinds, longestMm, joints } = ask;
  const { holes } = words.steel;
  const laid = laidOut(mark, kinds, longestMm);
  const highs = laid.sides.map((side) => numbersHigh(side, laid));
  const h = highs.reduce((sum, each) => sum + each + BAND_H, HEAD_H + FOOT_H);
  return {
    h,
    at: ([x, y]) => {
      const tagW = wordsWide(mark.name, NAME) + 4.4;
      const ink = inkOfPiece(mark);
      const long = holes.long(`${mark.cutMm}`);
      const base = y + (TAG_H + NAME * CAPS) / 2;
      const longX = x + tagW + 2.6;
      const manyX = longX + wordsWide(long, NAME) + 3;
      const many = holes.many(section, mark.bars.length);
      let top = y + HEAD_H - 1.6;
      return [
        ...marksOf('number', [
          roundedBox({ ink, fill: ink, wide: 0 }, { x, y, w: tagW, h: TAG_H }, 1),
          wordsAmid(mark.name, [x + tagW / 2, y + TAG_H / 2], NAME, { ink: 'paper', bold: true }),
          wordsDrawn(long, [longX, base], NAME, { bold: true }),
          wordsDrawn(many, [manyX, base], SMALL, { ink: 'soft' }),
          ...(holesTooNear(mark, joints)
            ? [
                wordsDrawn(holes.tooNear, [manyX + wordsWide(many, SMALL) + 3, base], SMALL, {
                  ...{ ink: 'warn', bold: true },
                }),
              ]
            : []),
        ]),
        ...laid.sides.flatMap((side, i) => {
          const bandY = top + (highs[i] ?? 0);
          top = bandY + BAND_H;
          return sideDrawn(side, laid, [x + SIDE_W, bandY], { kinds, words });
        }),
      ];
    },
  };
}
