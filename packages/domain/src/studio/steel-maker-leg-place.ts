import type { LegEnd, LineSlides, PartId, SteelHand, SteelSize } from './steel';
import { toMm } from './steel-edit';
import { footSlideOf } from './steel-edit-legs';
import { handOnSide } from './steel-hand-side';
import {
  cross3,
  flat3,
  placeOn,
  plus3,
  pointOf,
  type SteelMade,
  sizeB,
  sizeH,
  times3,
  type V3,
} from './steel-maker';
import { sizeFor } from './steel-maker-hand';
import { type FrameRun, placeOf } from './steel-maker-run';

/**
 * Where a leg stands: its line along the row and its foot's slide along its rafter, and
 * its place against the bar its top meets — under it, turned web to web with a rafter, so the cleat plate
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

/** The feet of a line that stand on this side: a tent's second side stands on the first's top legs, where they share them (`onOneTop`). */
export const ownLegs = (run: FrameRun) =>
  run.legsAt.filter(({ end }) => !(run.side === 1 && end === 'top'));

/** The way the bar a leg's top meets runs: its rafter up the tilt, or a sideways row's long bar along it. */
export const barWayOf = (run: Pick<FrameRun, 'table' | 'sideways'>): V3 =>
  run.sideways ? run.table.a : run.table.u;

/** The bar over a line's legs: the rafter a hand chose for the line, else the row's; a sideways row's long bar. */
export const barOver = ({ ask, sizes, sideways }: FrameRun, id: PartId | null): SteelSize =>
  sideways ? sizes.rafter : (sizeFor(ask.frame, ask.hand, 'rafter', placeOf(id)) ?? sizes.rafter);

/** How much higher that bar is than the row's. */
const higherBy = (run: FrameRun, bar: SteelSize): number => sizeH(bar) - sizeH(run.sizes.rafter);

/** Its middle line over the panels' back: its top lies under the purlins, however high it is. */
export const barAt = (run: FrameRun, bar: SteelSize): number => run.hRaf - higherBy(run, bar) / 2;

/** How far up the tilt it runs: at a ridge the lower corners of two sawn ends keep apart, so a higher one ends sooner. */
export function barEndOf(run: FrameRun, bar: SteelSize): number {
  const [east, north, up] = run.table.u;
  return run.tent ? run.sR1 - (higherBy(run, bar) * up) / Math.hypot(east, north) : run.sR1;
}

/** What a leg's place against the bar over it reads of its run. */
type Under = Pick<FrameRun, 'table' | 'sideways' | 'side'>;

/** A tent's second side. */
const FAR_SIDE = 1;

/**
 * Whether a side's rafters run from the ridge down: a tent's second side's do, so their webs stand in the
 * plane of the first side's, and one cleat plate at the ridge lies flat on both.
 */
export const fromRidge = (run: Pick<FrameRun, 'sideways' | 'side'>): boolean =>
  run.side === FAR_SIDE && !run.sideways;

/** The two ends of the rafter `bar`, the one low on the tilt first: a tent's second side's run the other way. */
export function rafterUpOf(
  { bars }: Pick<SteelMade, 'bars'>,
  bar: number,
): readonly [low: V3, high: V3] {
  const [from, to] = [pointOf(bars.from, bar), pointOf(bars.to, bar)];
  return bars.tentSide[bar] === FAR_SIDE ? [to, from] : [from, to];
}

/** The way the bar a leg's top meets opens, flat: a leg's cleat plate lies on its web's back, the far side. */
export const rafterOpenOf = (run: Under): V3 =>
  times3(flat3(cross3(run.table.n, barWayOf(run))), fromRidge(run) ? -1 : 1);

/**
 * The way a leg's section opens, flat: as the bar its top meets, so one plate lies on both backs. A sideways
 * row's long bars run across that way and lie at the panels' tilt, so no flat plate lies on both; its legs open
 * as on an upright row: the braces along the row lie on their two closed faces, those front to back on their web.
 */
export const legOpenOf = (run: Under): V3 =>
  run.sideways ? flat3(cross3(run.table.n, run.table.u)) : rafterOpenOf(run);

/** From the rafter's line to a leg's middle: its back in the rafter web's plane, the cleat plate flat on both. */
export const legOffsetOf = (
  run: Under,
  sizes: { readonly leg: SteelSize; readonly rafter: SteelSize },
): V3 => times3(rafterOpenOf(run), (sizeB(sizes.leg) - sizeB(sizes.rafter)) / 2);

/** Where a leg's foot stands, seen from above, for a line at `x`: of the row's sizes, or a leg's own. */
export function footPlace(
  run: FrameRun,
  x: number,
  s: number,
  sizes: { readonly leg: SteelSize; readonly rafter: SteelSize } = run.sizes,
) {
  return plus3(placeOn(run.table, x, s, barAt(run, sizes.rafter)), legOffsetOf(run, sizes));
}
