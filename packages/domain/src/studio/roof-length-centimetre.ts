import type { GroundPoint } from './ground';
import { between, cornerAfter } from './roof-shape';

/** A length to the centimetre. */
export const toCm = (metres: number) => Math.round(metres * 100) / 100;
/** A moved end's choices: the centimetre it rounds to first, then the eight round it. */
const NUDGES_M = [0, -0.01, 0.01];

/** Two lengths nearer than this read the same: half a centimetre, and a hair for the sums. */
const READS_SAME_M = 0.005 - 1e-6;

/** A side and the length it has to read. */
export interface SideLength {
  readonly edge: number;
  readonly metres: number;
}

/**
 * The roof's corners kept to the centimetre, as the wire keeps them, so a length set reads as set
 * after a save and a load: each moved end of the set edge takes, of the centimetres round it, the
 * one that keeps the edge at its length — and, of those, the one that lets the lengths the person
 * set on other sides (`holds`) read as they did.
 */
export function edgeToCentimetre(
  before: readonly GroundPoint[],
  corners: readonly GroundPoint[],
  set: SideLength,
  holds: readonly SideLength[] = [],
): GroundPoint[] {
  const rounded = corners.map((c) => ({ east: toCm(c.east), north: toCm(c.north) }));
  const moved = [set.edge, (set.edge + 1) % corners.length].filter(
    (i) => before[i]?.east !== corners[i]?.east || before[i]?.north !== corners[i]?.north,
  );
  let options: GroundPoint[][] = [rounded];
  for (const i of moved) {
    const at = rounded[i] as GroundPoint;
    options = options.flatMap((option) =>
      NUDGES_M.flatMap((east) =>
        NUDGES_M.map((north) =>
          option.map((c, k) =>
            k === i ? { east: toCm(at.east + east), north: toCm(at.north + north) } : c,
          ),
        ),
      ),
    );
  }
  const offs = (option: readonly GroundPoint[], sides: readonly SideLength[]) =>
    sides.map(({ edge, metres }) =>
      Math.abs(between(option[edge] as GroundPoint, cornerAfter(option, edge)) - metres),
    );
  const misread = (off: readonly number[]) =>
    off.reduce((sum, each) => sum + (each > READS_SAME_M ? each : 0), 0);
  // The set side reads right first, then the held ones; then all are as near as they can be.
  const costs = (option: readonly GroundPoint[]) => {
    const own = offs(option, [set]);
    const others = offs(option, holds);
    return [misread(own), misread(others), Math.max(...own, ...others)];
  };
  // The first of the closest: no nudge where none is needed.
  return options
    .map((option) => ({ option, costs: costs(option) }))
    .reduce((best, each) => (isLess(each.costs, best.costs) ? each : best)).option;
}

/** Whether `a` is less than `b`, the first number that differs deciding. */
function isLess(a: readonly number[], b: readonly number[]): boolean {
  for (const [i, value] of a.entries()) {
    const step = value - (b[i] ?? 0);
    if (Math.abs(step) > 1e-9) return step < 0;
  }
  return false;
}
