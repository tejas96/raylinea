import { wordsWide } from './drawing-letters';
import type { DrawingMark, Spot } from './drawing-marks';
import { CAPS, linesDrawn, mm, wordsDrawn } from './drawing-pen';

/** Lengths on a drawing: a thin line from one place to the other, a stroke across each end, the number over it. */

const LETTERS = 3.4;
const THIN = 0.2;
/** Half a stroke across an end, to each side. */
const STROKE = 1.1;
/** The number stands this far off its line. */
const OFF = 0.9;
/** Room kept beside a number. */
const BESIDE = 0.6;
/** Where along its line the number of a whole site or plan stands: in the middle, or beside words that stand there. */
export const ALONG = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8] as const;
/** From one line of numbers to the next, and how many there may be. */
const LANE = LETTERS + OFF;
const LANES_MAX = 2;

/** A length from one place of the sheet to another. */
export interface Length {
  readonly from: Spot;
  readonly to: Spot;
  readonly says: string;
}

interface Along {
  readonly long: number;
  /** One millimetre along the line, and one to the side its number stands on. */
  readonly way: Spot;
  readonly over: Spot;
  readonly turnDeg: number;
}

/** A number turned further down than this reads from below: beside an upright one it leans the same way. */
const DOWN_DEG = 75;

/** A line's way, read from the left or, where it stands upright, from below: no number is upside down. */
function alongOf({ from, to }: Pick<Length, 'from' | 'to'>): Along {
  const [right, down] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(right, down) || 1;
  const deg = (Math.atan2(-down, right) * 180) / Math.PI;
  const back = deg <= -DOWN_DEG || deg > 180 - DOWN_DEG;
  const way: Spot = back ? [-right / long, -down / long] : [right / long, down / long];
  const turnDeg = back ? deg + (deg > 0 ? -180 : 180) : deg;
  // To the thousandth, as a place is: the last digits of an angle differ from one engine to the next.
  return { long, way, over: [way[1], -way[0]], turnDeg: mm(turnDeg) };
}

const past = ([right, down]: Spot, [byRight, byDown]: Spot, by: number): Spot => [
  right + byRight * by,
  down + byDown * by,
];

function lengthLine({ from, to }: Pick<Length, 'from' | 'to'>, { way, over }: Along): DrawingMark {
  const slant: Spot = [way[0] + over[0], way[1] + over[1]];
  const stroke = (at: Spot): Spot[] => [past(at, slant, -STROKE), past(at, slant, STROKE)];
  return linesDrawn('size', THIN, [[from, to], stroke(from), stroke(to)]);
}

/** Whether a number stands between the ends of its line. */
const fits = ({ says }: Length, { long }: Along): boolean =>
  wordsWide(says, LETTERS) + BESIDE <= long;

/**
 * One length, with each place its number may stand: over the middle of its line or under it, and past either
 * end where it is too long for its line. The first is the best one. `shares`: how far along its line a number may
 * stand that has room there.
 */
export function lengthWays(
  length: Length,
  shares: readonly number[] = [0.5],
): readonly (readonly DrawingMark[])[] {
  const along = alongOf(length);
  const { way, over, turnDeg, long } = along;
  const { from, to, says } = length;
  const turned = turnDeg === 0 ? {} : { turnDeg };
  const spotAt = (share: number): Spot => [
    from[0] + (to[0] - from[0]) * share,
    from[1] + (to[1] - from[1]) * share,
  ];
  const middle = spotAt(0.5);
  const line = lengthLine(length, along);
  if (fits(length, along))
    return shares.flatMap((share) =>
      [OFF, -(OFF + LETTERS * CAPS)].map((by) => [
        line,
        wordsDrawn(says, past(spotAt(share), over, by), LETTERS, {
          ...{ ink: 'size', from: 'middle', ...turned },
        }),
      ]),
    );
  const beyond = long / 2 + STROKE + BESIDE;
  // Off the line here too: the edge of a table often goes on from it, and would run through the number.
  return [OFF, -LETTERS / 3].flatMap((by) =>
    ([1, -1] as const).map((end) => [
      line,
      wordsDrawn(says, past(past(middle, way, beyond * end), over, by), LETTERS, {
        ...{ ink: 'size', from: end === 1 ? 'start' : 'end', ...turned },
      }),
    ]),
  );
}

/**
 * Lengths one after the other on one line. A number wider than its own length stands on the line's other side,
 * and next to one that already does, one lane further out. `null` where they are too many to be read.
 */
export function chainDrawn(lengths: readonly Length[]): readonly DrawingMark[] | null {
  /** Where the last number of each lane ends, along the line. */
  const taken: number[] = [];
  const marks = lengths.flatMap((length) => {
    const along = alongOf(length);
    if (fits(length, along)) return lengthWays(length)[0] ?? [];
    const { way, over, turnDeg } = along;
    const { from, to, says } = length;
    const middle: Spot = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const at = middle[0] * way[0] + middle[1] * way[1];
    const half = wordsWide(says, LETTERS) / 2 + BESIDE;
    let lane = 0;
    while (Math.abs((taken[lane] ?? Number.NEGATIVE_INFINITY) - at) < half * 2) lane += 1;
    taken[lane] = at;
    const place = past(middle, over, -(OFF + LETTERS * 0.8 + lane * LANE));
    return [
      lengthLine(length, along),
      wordsDrawn(says, place, LETTERS, {
        ...{ ink: 'size', from: 'middle' },
        ...(turnDeg === 0 ? {} : { turnDeg }),
      }),
    ];
  });
  return taken.length > LANES_MAX ? null : marks;
}

/** The thin lines that lead from a thing to a length drawn beside it. */
export const leadersDrawn = (lines: readonly (readonly [Spot, Spot])[]): DrawingMark =>
  linesDrawn('size', THIN / 2, lines);
