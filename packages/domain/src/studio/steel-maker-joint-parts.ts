import type { SteelSection, SteelSectionFact } from '../format/steel-facts';
import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelSize } from './steel';
import { holeMmOf, isClosed, slotWasherOf } from './steel-bolt-fit';

/**
 * The parts a joint takes beside its bolts: the inner sleeve that joins two tubes, the
 * angle a cleat is cut from, a base plate's holes, a welded tube's vent; each from the pack's own
 * sections and joint facts.
 */

/**
 * The inner sleeve that joins two lengths of a closed tube: the pack's tube of the same shape that
 * slides inside it with a gap the pack allows on each side, the largest; `null`: none does, and an
 * engineer draws the join.
 */
export function innerSleeveOf(
  size: SteelSize,
  sections: readonly SteelSectionFact[],
  joints: Pick<SteelJointFacts, 'sleeveGapMm'>,
): SteelSize | null {
  if (!isClosed(size)) return null;
  const { least, most } = joints.sleeveGapMm;
  const fits = (inside: number, out: number) =>
    inside - out >= least - 1e-9 && inside - out <= most + 1e-9;
  const found = sections
    .filter(
      (one) =>
        one.shape === size.shape &&
        one.mat === size.mat &&
        fits(size.h - 2 * size.t, one.h) &&
        fits(size.b - 2 * size.t, one.b),
    )
    .sort((p, q) => q.h * q.b - p.h * p.b)[0];
  if (found === undefined) return null;
  const { key: _key, source: _source, ...section } = found;
  return { ...section, shape: size.shape, setBy: 'system' };
}

/**
 * A base plate's holes, mm from its middle (along its first side, across its second): `n` round its
 * middle, a sixth of the plate in from its edges where that keeps each hole the pack's cut-edge
 * distance from both edges, else nearer the middle; each cut to whole mm toward it.
 */
export function baseHolesOf(
  plateMm: readonly [number, number, number],
  n: number,
  holeMm: number,
  joints: Pick<SteelJointFacts, 'edgeHoles'>,
): (readonly [number, number])[] {
  const edge = joints.edgeHoles.cut * holeMm;
  const turns = Array.from({ length: n }, (_, i) => Math.PI / 4 + (2 * Math.PI * i) / n);
  const room = (half: number, way: number) =>
    Math.abs(way) < 1e-9 ? Number.POSITIVE_INFINITY : Math.max(0, half - edge) / Math.abs(way);
  const reach = Math.min(
    (Math.min(plateMm[0], plateMm[1]) / 3) * Math.SQRT2,
    ...turns.map((turn) =>
      Math.min(room(plateMm[0] / 2, Math.cos(turn)), room(plateMm[1] / 2, Math.sin(turn))),
    ),
  );
  const whole = (mm: number) => Math.trunc(mm + 1e-9 * Math.sign(mm));
  return turns.map(
    (turn) => [whole(reach * Math.cos(turn)), whole(reach * Math.sin(turn))] as const,
  );
}

/**
 * The vent and drain hole a welded tube takes near its closed end before hot-dip zinc: the pack's
 * least, else its share of the tube's inside diagonal (a pipe's inside), up to the whole mm; `null`
 * for an open section.
 */
export function ventMmOf(
  size: Pick<SteelSection, 'shape' | 'h' | 'b' | 't'>,
  joints: Pick<SteelJointFacts, 'vent'>,
): number | null {
  if (!isClosed(size)) return null;
  const inside =
    size.shape === 'pipe'
      ? size.h - 2 * size.t
      : Math.hypot(size.h - 2 * size.t, size.b - 2 * size.t);
  return Math.max(joints.vent.leastMm, Math.ceil(inside * joints.vent.diagonalShare - 1e-9));
}

/** How far a bolt stands from an angle's heel on its leg: the middle of the leg's flat, mm. */
export const angleGaugeMm = (size: Pick<SteelSection, 'h' | 'b' | 't'>): number =>
  (size.t + Math.min(size.h, size.b)) / 2;

/**
 * The angle a cleat is cut from, to hold a bar on a rafter: the pack's smallest angle whose standing leg
 * keeps a hole on the held bar's middle line its rolled-edge distance from the toe and clear of the
 * heel, whose lying leg keeps its hole at the gauge as far from its toe, and — over a slot — whose
 * plate washer sits inside the bar's web between its flanges (on a tube, on its far face); `null`: no
 * angle of the pack does, and an engineer draws the joint.
 */
export function cleatAngleOf(
  held: Pick<SteelSection, 'shape' | 'h' | 't'>,
  bolt: { readonly d: number; readonly slot: readonly [number, number] | null },
  sections: readonly SteelSectionFact[],
  joints: Pick<SteelJointFacts, 'edgeHoles' | 'slotWasher'>,
): SteelSize | null {
  const hole = holeMmOf(bolt);
  const edge = joints.edgeHoles.rolled * hole;
  const middle = held.h / 2;
  const inside = isClosed(held) ? held.h : held.h - 2 * held.t;
  if (bolt.slot !== null && slotWasherOf(bolt.slot, joints)[0] > inside + 1e-9) return null;
  const fits = (one: SteelSectionFact) => {
    const leg = Math.min(one.h, one.b);
    const lying = leg - angleGaugeMm(one) >= edge - 1e-9;
    return leg - middle >= edge - 1e-9 && middle - hole / 2 >= one.t && lying;
  };
  const found = sections
    .filter((one) => one.shape === 'angle' && one.mat === 'steel' && fits(one))
    .sort((p, q) => p.h * p.b - q.h * q.b)[0];
  if (found === undefined) return null;
  const { key: _key, source: _source, ...section } = found;
  return { ...section, shape: 'angle', setBy: 'system' };
}
