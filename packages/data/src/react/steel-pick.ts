import { type ScreenPoint, type SteelPick, type TentSide, tentSideOf } from '@raylinea/domain';
import { legEndCode, legEndOf, NO_LINE, spotCodeOf } from '@raylinea/domain/studio-kernel';
import type { SteelPartsDrawn, WholeList } from './steel-drawn';
import type { SteelScreenOf } from './studio-pointing';

/**
 * A finger on the steel (`T-M05-005`): a bar is thinner than a finger, so the nearest part — a bar or
 * a long bar's join — within `STEEL_FINGER_PX` on the screen is found by the maths, never by the
 * meshes; a second tap takes the next one under it. A pick names its part by its table, line, end and
 * kind, so it stays on the same part when the steel is made again.
 */

/** Half a finger and more, in CSS pixels: a bar this near a tap is under it. */
export const STEEL_FINGER_PX = 22;

interface Listed {
  readonly kind: WholeList;
  readonly row: WholeList;
  readonly line: WholeList;
  readonly end: WholeList;
}

/** The pick a part of a list makes; `nth` counts the parts of its kind before it at its place. */
function pickIn(list: Listed, i: number, from: number, part: SteelPick['part']): SteelPick {
  const kind = list.kind[i] as number;
  const line = list.line[i] as number;
  const end = list.end[i] as number;
  let nth = 0;
  for (let j = from; j < i; j++) {
    if (list.kind[j] === kind && list.line[j] === line && list.end[j] === end) nth += 1;
  }
  const leg = legEndOf(end);
  return {
    row: list.row[i] as number,
    line: line === NO_LINE ? null : line,
    end: leg?.end ?? null,
    mid: leg?.mid ?? 0,
    part,
    kind,
    ...(nth > 0 && { nth }),
  };
}

/** The pick of bar `i`. */
export function steelPickOfBar(made: SteelPartsDrawn, i: number): SteelPick {
  const from = made.rows[made.bars.row[i] as number]?.bars[0] ?? 0;
  return pickIn(made.bars, i, from, 'bar');
}

/** The pick of small part `i`. */
export function steelPickOfSpot(made: SteelPartsDrawn, i: number): SteelPick {
  const from = made.rows[made.spots.row[i] as number]?.spots[0] ?? 0;
  return pickIn(made.spots, i, from, 'spot');
}

/** The part of the lists a pick names; `null` where the steel holds it no more. */
export function steelPartAt(made: SteelPartsDrawn, pick: SteelPick): number | null {
  const range = made.rows[pick.row]?.[pick.part === 'bar' ? 'bars' : 'spots'];
  if (range === undefined) return null;
  const list = pick.part === 'bar' ? made.bars : made.spots;
  const line = pick.line ?? NO_LINE;
  const end = legEndCode(pick.end, pick.mid);
  let left = pick.nth ?? 0;
  for (let i = range[0]; i < range[1]; i++) {
    if (list.kind[i] !== pick.kind || list.line[i] !== line || list.end[i] !== end) continue;
    if (left === 0) return i;
    left -= 1;
  }
  return null;
}

/** The side of a tent a picked part stands on. */
export function pickSideOf(made: SteelPartsDrawn, pick: SteelPick): TentSide {
  const at = steelPartAt(made, pick);
  return tentSideOf(at === null ? 0 : (pick.part === 'bar' ? made.bars : made.spots).tentSide[at]);
}

/**
 * A part as its pick names it — its table, line, end, place along, kind and which of several — never by
 * its place in the maker's lists, which a steel made again may shift.
 */
export const pickKeyOf = (pick: SteelPick): string =>
  [pick.row, pick.line, pick.end, pick.mid, pick.part, pick.kind, pick.nth ?? 0].join('|');

/** Two picks name the same part. */
export const samePick = (a: SteelPick, b: SteelPick): boolean => pickKeyOf(a) === pickKeyOf(b);

/**
 * A bar's ends this far in, on the screen, belong to the joint, not to the bar: a brace or a rafter
 * ends at a leg, so a finger on the leg's body reads the leg, not the bar that meets it there.
 */
const JOINT_PX = 8;

/** How far a point stands from a bar between two points on the screen, its ends at a joint left out. */
export function pxFromLine(at: ScreenPoint, a: ScreenPoint, b: ScreenPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const long = dx * dx + dy * dy;
  // A bar short on the screen keeps its whole length: it has no body apart from its joints.
  const cut = long > (4 * JOINT_PX) ** 2 ? JOINT_PX / Math.sqrt(long) : 0;
  const t =
    long === 0
      ? 0
      : Math.max(cut, Math.min(1 - cut, ((at.x - a.x) * dx + (at.y - a.y) * dy) / long));
  return Math.hypot(at.x - (a.x + dx * t), at.y - (a.y + dy * t));
}

const XYZ = 3;
/** A long bar's join, a small part a finger takes in place of the bars it joins. */
const SPLICE = spotCodeOf('splice');

/** Each bar within a finger of a point of the screen, with how far, in no order. */
function barsWithin(
  made: SteelPartsDrawn,
  screenOf: SteelScreenOf,
  at: ScreenPoint,
  reach: number,
): [number, number][] {
  const { from, to, count } = made.bars;
  const near: [number, number][] = [];
  const point = (list: SteelPartsDrawn['bars']['from'], i: number) =>
    screenOf(list[XYZ * i] as number, list[XYZ * i + 1] as number, list[XYZ * i + 2] as number);
  for (let i = 0; i < count; i++) {
    const a = point(from, i);
    const b = a === null ? null : point(to, i);
    if (a === null || b === null) continue;
    const px = pxFromLine(at, a, b);
    if (px <= reach) near.push([px, i]);
  }
  return near;
}

/** The bars within a finger of a point of the screen, the nearest first. */
export function steelBarsNear(
  made: SteelPartsDrawn,
  screenOf: SteelScreenOf,
  at: ScreenPoint,
  reach = STEEL_FINGER_PX,
): number[] {
  return barsWithin(made, screenOf, at, reach)
    .sort((p, q) => p[0] - q[0])
    .map(([, i]) => i);
}

/**
 * The parts within a finger of a point of the screen, the nearest first, as picks: the bars, and the
 * joins of long bars — a join is a point where two bars meet, so a finger on it reads the join.
 */
export function steelPartsNear(
  made: SteelPartsDrawn,
  screenOf: SteelScreenOf,
  at: ScreenPoint,
  reach = STEEL_FINGER_PX,
): SteelPick[] {
  const near: [number, SteelPick][] = barsWithin(made, screenOf, at, reach).map(([px, i]) => [
    px,
    steelPickOfBar(made, i),
  ]);
  const { spots } = made;
  for (let i = 0; i < spots.count; i++) {
    if (spots.kind[i] !== SPLICE) continue;
    const p = screenOf(
      spots.at[XYZ * i] as number,
      spots.at[XYZ * i + 1] as number,
      spots.at[XYZ * i + 2] as number,
    );
    const px = p === null ? Infinity : Math.hypot(at.x - p.x, at.y - p.y);
    // A join is drawn smaller than the bars it joins: it wins them inside its own few pixels.
    if (px <= reach) near.push([px - JOINT_PX, steelPickOfSpot(made, i)]);
  }
  return near.sort((p, q) => p[0] - q[0]).map(([, pick]) => pick);
}

/** The part a tap picks: the nearest, or after the one picked under it, the next; `null` with none. */
export function steelPartTapped(
  near: readonly SteelPick[],
  picked: SteelPick | null,
): SteelPick | null {
  if (near.length === 0) return null;
  const at = picked === null ? -1 : near.findIndex((one) => samePick(one, picked));
  return near[(at + 1) % near.length] ?? null;
}
