import { MM_PER_M } from '../format/measurement';
import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelBolt } from './steel';
import { holeMmOf } from './steel-bolt-fit';
import type { SteelPlateHole, SteelPlateMm } from './steel-maker';

/**
 * Where a leg meets its rafter: through one flat cleat plate. Two bolts in line along
 * the leg cannot stand in a C 70 rafter's web with one and a half holes to each flange, nor two along
 * the rafter across a 40 mm leg, so the leg's top stands under the rafter and the plate holds both:
 * the leg's bolts in line along the leg, each through a slot in the leg (the height is set on site)
 * and a round hole in the plate; the rafter's in line along the rafter, on its web's middle line,
 * through round holes in the plate and the web. The plate lies flat on the backs of both: the leg
 * stands under the rafter, its back in the rafter web's plane. Holes stand two and a half bolts
 * apart; each keeps the pack's distance from the plate's sheared or flame-cut edges, and from the
 * leg's sawn top (IS 800:2007, 10.2.4.2); the leg's top stands under the rafter by its slot's travel,
 * so the leg can rise as far as it can drop. The plate's sides follow from its holes, rounded up to
 * 5 mm; its thickness is the frame's plate class. Ours, confirm.
 */

/** Holes stand this many bolts apart (IS 800). */
export const BOLTS_PITCH = 2.5;
/** A plate's sides are cut to whole steps of this, mm. */
const PLATE_STEP_MM = 5;

/** A leg's cleat as the maker places it. Each place is in metres in the plate's own plane. */
export interface LegCleat {
  /** How far the leg's top stands under the rafter's middle line, over the leg's middle. */
  readonly topDrop: number;
  /** The leg's bolts, under the rafter's middle line, the top one first. */
  readonly legDrops: readonly number[];
  /**
   * The rafter's bolts from the leg's middle: along the ground way the rafter runs, and under the rafter's
   * middle line there; on a tent's ridge the bolts of both its rafters.
   */
  readonly inRafter: readonly { readonly along: number; readonly drop: number }[];
  /** The plate's middle: along the ground way the rafter runs, and under the rafter's middle line. */
  readonly middle: { readonly along: number; readonly drop: number };
  /** Width (along the rafter), length (along the leg) and thickness, mm. */
  readonly mm: SteelPlateMm;
  /** The plate's own holes, from its top edge: the rafter's first, then the leg's. */
  readonly holes: readonly SteelPlateHole[];
}

const times = <T>(n: number, one: (i: number) => T): T[] =>
  Array.from({ length: n }, (_, i) => one(i));
const stepUp = (mm: number) => Math.ceil(mm / PLATE_STEP_MM - 1e-9) * PLATE_STEP_MM;

/**
 * The cleat of a leg's top. `bolt` is the joint's: `n` of them stand in the leg and `n` in the
 * rafter, each through a hole of its own width; `slot` the leg's slots, width × length, mm; `rafterMm`
 * the rafter's height and `legDeepMm` the leg's depth along it; `sinTilt` the rafter's rise a metre
 * along it; `thickMm` the frame's plate class; `joints` the pack's edge distances. `ridgeMm`: over a tent's
 * top leg, how far each side's rafter ends before the leg's middle. The plate then holds both rafters, `n`
 * bolts in each, the first as far in from the rafter's sawn end as the pack says.
 */
export function legCleatOf(
  bolt: Pick<SteelBolt, 'd' | 'n'>,
  slot: readonly [number, number],
  size: { readonly rafterMm: number; readonly legDeepMm: number; readonly thickMm: number },
  sinTilt: number,
  joints: Pick<SteelJointFacts, 'edgeHoles'>,
  ridgeMm: number | null = null,
): LegCleat {
  const hole = holeMmOf(bolt);
  const edge = joints.edgeHoles.cut * hole;
  const pitch = BOLTS_PITCH * bolt.d;
  const [wide, long] = slot;
  const travel = (long - wide) / 2;
  const n = Math.max(1, bolt.n);
  const cos = Math.sqrt(Math.max(0, 1 - sinTilt ** 2)) || 1;
  // The rafter's underside, over the leg's lower corner, and the slot's travel under it.
  const topDrop = size.rafterMm / 2 / cos + (size.legDeepMm / 2) * Math.abs(sinTilt / cos) + travel;
  // The leg's sawn top keeps the pack's distance from the centre of its top slot's far end.
  const first = Math.max(topDrop + travel + joints.edgeHoles.rolled * wide, pitch);
  const apart = long + pitch;
  const legDrops = times(n, (i) => first + i * apart);
  const rafterAt =
    ridgeMm === null
      ? times(n, (i) => (i - (n - 1) / 2) * pitch).map((r) => ({ x: r * cos, y: -r * sinTilt }))
      : times(n, (i) => ridgeMm + joints.edgeHoles.rolled * hole + i * pitch).flatMap((r) =>
          [-r, r].map((x) => ({ x: x * cos, y: r * Math.abs(sinTilt) })),
        );
  // The plate stands even about its holes across; its length grows downward to its next 5 mm.
  const xs = [0, ...rafterAt.map(({ x }) => x)];
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
  const width = stepUp(Math.max(...xs) - Math.min(...xs) + 2 * edge);
  const top = Math.min(...rafterAt.map(({ y }) => y)) - edge;
  const length = stepUp((legDrops.at(-1) ?? first) + edge - top);
  const holes: SteelPlateHole[] = [
    ...rafterAt.map(({ x, y }) => ({ atMm: y - top, acrossMm: x - middle, mm: hole })),
    ...legDrops.map((y) => ({ atMm: y - top, acrossMm: -middle, mm: hole })),
  ].map((one) => ({ ...one, atMm: Math.round(one.atMm), acrossMm: Math.round(one.acrossMm) }));
  const m = (mm: number) => mm / MM_PER_M;
  return {
    topDrop: m(topDrop),
    legDrops: legDrops.map(m),
    inRafter: rafterAt.map(({ x, y }) => ({ along: m(x), drop: m(y) })),
    middle: { along: m(middle), drop: m(top + length / 2) },
    mm: [width, length, size.thickMm],
    holes,
  };
}
