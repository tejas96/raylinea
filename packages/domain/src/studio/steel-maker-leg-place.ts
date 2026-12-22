import type { LegEnd, LineSlides, PartId, SteelHand, SteelSize } from './steel';
import { toMm } from './steel-edit';
import { footSlideOf } from './steel-edit-legs';
import { handOnSide } from './steel-hand-side';
import { cross3, flat3, placeOn, plus3, sizeB, times3, unit3, type V3 } from './steel-maker';
import type { FrameRun } from './steel-maker-run';

/**
 * Where a leg stands (`T-M05-005`): its line along the row and its foot's slide along its rafter, and
 * its place against the bar its top meets — under it, turned web to web with it, so the cleat plate
 * lies flat on the backs of both (`legCleatOf`).
 */

/** A line of a run: where it stands, its id and slides where a hand wrote it down. */
export interface RunLine {
  readonly x: number;
  readonly id: PartId | null;
  readonly hand: boolean;
  readonly front: number;
  readonly back: number;
  readonly mid: readonly number[];
}

/** What the maker slid a line's feet onto a column stub (`onStubAt`), as a hand writes it; `null`: none. */
export function stubbedOf(line: RunLine): LineSlides | null {
  if (line.hand) return null;
  const [front, back, mid] = [toMm(line.front), toMm(line.back), line.mid.map(toMm)];
  const slides = {
    ...(front !== 0 && { front }),
    ...(back !== 0 && { back }),
    ...(mid.some((one) => one !== 0) && { mid }),
  };
  return Object.keys(slides).length === 0 ? null : slides;
}

/** A line's slide of the foot at one place up the tilt. */
export function slideOf(line: RunLine, end: LegEnd, mid: number): number {
  if (end === 'front') return line.front;
  if (end === 'middle') return line.mid[mid] ?? 0;
  return end === 'back' ? line.back : 0;
}

/**
 * A tent's second side stands on the first side's lines, seen from its own end of the row; its feet
 * slide as the first side's do, but for what a hand slid on one side alone.
 */
export function mirrored(
  lines: readonly RunLine[],
  wide: number,
  hand: SteelHand | null,
): RunLine[] {
  const seen = lines.map((line) => ({ ...line, x: wide - line.x })).reverse();
  if (hand?.far === undefined) return seen;
  const [near, far] = [handOnSide(hand, 0).lines, handOnSide(hand, 1).lines];
  return seen.map((line) => {
    const [first, second] = [near, far].map((side) => side?.find((one) => one.id === line.id));
    const by = (end: LegEnd, mid = 0) =>
      footSlideOf(second, end, mid) - footSlideOf(first, end, mid);
    const mids = Math.max(line.mid.length, second?.mid?.length ?? 0);
    return {
      ...line,
      front: line.front + by('front'),
      back: line.back + by('back'),
      mid: Array.from({ length: mids }, (_, k) => (line.mid[k] ?? 0) + by('middle', k)),
    };
  });
}

/** The feet of a line that stand on this side: a tent's second side stands on the first's top legs. */
export const ownLegs = (run: FrameRun) =>
  run.legsAt.filter(({ end }) => !(run.side === 1 && end === 'top'));

/** The way the bar a leg's top meets runs: its rafter up the tilt, or a sideways row's long bar along it. */
export const barWayOf = (run: Pick<FrameRun, 'table' | 'sideways'>): V3 =>
  run.sideways ? run.table.a : run.table.u;

/** The way the bar a leg's top meets opens, flat: a leg's cleat plate lies on its web's back, the far side. */
export const rafterOpenOf = (run: Pick<FrameRun, 'table' | 'sideways'>): V3 =>
  flat3(cross3(run.table.n, barWayOf(run)));

/** A bar's web this far off upright reads as tilted, a sine (1°: ours, confirm). */
const UPRIGHT_SIN = Math.sin(Math.PI / 180);

/**
 * Whether the bar a leg's top meets stands tilted with the panels — a sideways row's long bar on a
 * tilted table — so no flat plate lies on both its web and the leg's upright back.
 */
export const barTiltedOf = (run: Pick<FrameRun, 'table' | 'sideways'>): boolean =>
  Math.abs(unit3(cross3(run.table.n, barWayOf(run)))[2]) > UPRIGHT_SIN;

/** From the rafter's line to a leg's middle: its back in the rafter web's plane, the cleat plate flat on both. */
export const legOffsetOf = (
  run: Pick<FrameRun, 'table' | 'sideways'>,
  sizes: { readonly leg: SteelSize; readonly rafter: SteelSize },
): V3 => times3(rafterOpenOf(run), (sizeB(sizes.leg) - sizeB(sizes.rafter)) / 2);

/** Where a leg's foot stands, seen from above, for a line at `x`: of the row's sizes, or a leg's own. */
export function footPlace(
  run: FrameRun,
  x: number,
  s: number,
  sizes: { readonly leg: SteelSize; readonly rafter: SteelSize } = run.sizes,
) {
  return plus3(placeOn(run.table, x, s, run.hRaf), legOffsetOf(run, sizes));
}
