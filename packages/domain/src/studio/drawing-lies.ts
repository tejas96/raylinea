import { MM_PER_M } from '../format/measurement';
import type { DrawingView, SheetMark, Spot } from './drawing-marks';
import { spotsOf } from './drawing-room';
import { acrossOf, groundAt } from './drawing-view';

/** Where the lines of a drawing lie on the ground, so two drawings of one place are laid over each other. */

/** Marks of one scale, and the way between their sheet and what they show. */
export interface Lying {
  readonly marks: readonly SheetMark[];
  /** What a millimetre of the sheet is there. */
  readonly unit: number;
  /** A place of the sheet: metres to the east and to the north; of what is on no scale, the sheet's own millimetres. */
  readonly there: (spot: Spot) => Spot;
  readonly back: (place: Spot) => Spot;
}

const same = (spot: Spot): Spot => spot;

/** What of a sheet is on no scale lies where it stands on the sheet. */
export const onSheet = (marks: readonly SheetMark[]): Lying => ({
  ...{ marks, unit: 1, there: same, back: same },
});

/** A view with its scale. */
export function onGround({ scale, upDeg, at, ground, marks }: DrawingView): Lying {
  const unit = scale / MM_PER_M;
  const [toGround, toPaper] = [groundAt(upDeg), acrossOf(upDeg)];
  return {
    ...{ marks, unit },
    there: ([x, y]) => {
      const { east, north } = toGround({ right: (x - at[0]) * unit, up: (at[1] - y) * unit });
      return [ground.east + east, ground.north + north];
    },
    back: ([east, north]) => {
      const { right, up } = toPaper({ east: east - ground.east, north: north - ground.north });
      return [at[0] + right / unit, at[1] - up / unit];
    },
  };
}

/** What the circles of a part are found by. */
export const roundsOf = (part: string): string => `round ${part}`;

/** A line from one place to another. */
export type Run = readonly [from: Spot, to: Spot];

/** The lines of some marks, each from one place to the next, by what they are of; a circle is where its middle is. */
export function runsOf(
  { marks, there }: Lying,
  of: ReadonlySet<string>,
): ReadonlyMap<string, readonly Run[]> {
  const runs = new Map<string, Run[]>();
  const runsFor = (name: string) => {
    const own = runs.get(name) ?? [];
    runs.set(name, own);
    return own;
  };
  for (const mark of marks) {
    if (!of.has(mark.of)) continue;
    if (mark.is === 'round') {
      const middle = there(mark.at);
      runsFor(roundsOf(mark.of)).push([middle, middle]);
    }
    if (mark.is !== 'line') continue;
    const own = runsFor(mark.of);
    for (const line of mark.at) {
      const places = spotsOf(line).map(there);
      const [first] = places;
      if (first === undefined) continue;
      const round = mark.closed === true ? [...places, first] : places;
      round.slice(1).forEach((to, i) => {
        own.push([round[i] as Spot, to]);
      });
    }
  }
  return runs;
}

/** Whether a line passes a place within `reach`. By squares of lengths: a large design asks it millions of times. */
function passes([x, y]: Spot, [[ax, ay], [bx, by]]: Run, reach: number): boolean {
  const [dx, dy] = [bx - ax, by - ay];
  const long = dx * dx + dy * dy;
  const share = long === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long));
  const [east, north] = [ax + dx * share - x, ay + dy * share - y];
  return east * east + north * north <= reach * reach;
}

/** Places along a line, so far apart at most, with both its ends. */
export function alongRun([from, to]: Run, apart: number): readonly Spot[] {
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / apart));
  return Array.from({ length: steps + 1 }, (_, i): Spot => {
    const share = i / steps;
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
  });
}

/** Two squares of the ground may share a number: whoever looks into one measures. */
const squareNumber = (x: number, y: number): number => x * 73_856_093 + y * 19_349_663;

/** Which of some lines pass near a place, found by the squares of the ground that lie round it. */
function squaresOf(runs: readonly Run[], square: number) {
  const at = (value: number) => Math.floor(value / square);
  /** Whether one of the squares within `round` of a place holds: it is in one, or near a side in two or four. */
  const someRound = ([x, y]: Spot, round: number, holds: (number: number) => boolean): boolean => {
    for (let column = at(x - round); column <= at(x + round); column++) {
      for (let row = at(y - round); row <= at(y + round); row++) {
        if (holds(squareNumber(column, row))) return true;
      }
    }
    return false;
  };
  const squares = new Map<number, Run[]>();
  for (const run of runs) {
    const numbers = new Set<number>();
    // No place of the line is further than a quarter of a square from one of these.
    for (const place of alongRun(run, square / 2)) {
      someRound(place, square / 4, (number) => {
        numbers.add(number);
        return false;
      });
    }
    for (const number of numbers) {
      const own = squares.get(number);
      if (own === undefined) squares.set(number, [run]);
      else own.push(run);
    }
  }
  return (place: Spot, reach: number): boolean =>
    someRound(place, reach, (number) =>
      (squares.get(number) ?? []).some((run) => passes(place, run, reach)),
    );
}

/** The lines of a drawing by what they are of, for another drawing to look into. */
export interface RunsLaid {
  /** The parts of a line, as places so far apart, that no line of this drawing lies within `reach` of. */
  readonly off: (of: string, run: Run, apart: number, reach: number) => readonly Spot[];
}

/** `square`: how wide the squares are that lines are found by; a reach is never more. */
export function runsLaid(
  all: readonly ReadonlyMap<string, readonly Run[]>[],
  square: number,
): RunsLaid {
  const parts = new Map<string, readonly Run[]>();
  for (const [of, runs] of all.flatMap((each) => [...each])) {
    parts.set(of, [...(parts.get(of) ?? []), ...runs]);
  }
  // Most lines of two drawings are the very same: those need no looking for.
  const named = (of: string, [[ax, ay], [bx, by]]: Run) =>
    `${of} ${[ax, ay, bx, by].map((value) => Math.round(value * 1000)).join(' ')}`;
  const same = new Set([...parts].flatMap(([of, runs]) => runs.map((run) => named(of, run))));
  const found = new Map<string, ReturnType<typeof squaresOf>>();
  const passedOf = (of: string) => {
    const passed = found.get(of) ?? squaresOf(parts.get(of) ?? [], square);
    found.set(of, passed);
    return passed;
  };
  return {
    off: (of, run, apart, reach) => {
      if (same.has(named(of, run))) return [];
      const passed = passedOf(of);
      return alongRun(run, apart).filter((place) => !passed(place, reach));
    },
  };
}
