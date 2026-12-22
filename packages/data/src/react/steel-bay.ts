import { type ScreenPoint, tentSideOf } from '@raylinea/domain';
import { barCodeOf, dot3, flat3, minus3, pointOf, type V3 } from '@raylinea/domain/studio-kernel';
import type { SteelPartsDrawn } from './steel-drawn';
import { legsOf, type MarkedLeg } from './steel-legs-of';
import type { SteelBay } from './steel-rows-moves-view';
import type { SteelScreenOf } from './studio-pointing';

/**
 * A finger on an empty bay of the steel (`T-M05-005`): the space between two lines of legs along
 * a row with no brace in it, seen on the screen between the two legs from foot to top. A tap there puts
 * a brace in that bay.
 */

const BRACES = new Set([barCodeOf('brace'), barCodeOf('cross'), barCodeOf('knee')]);
/** A brace this near a line of legs is that line's, front to back: not in the bay beside it. */
const AT_LINE_M = 0.15;

/** Whether a point of the screen lies inside a four-cornered shape on it. */
function inside(at: ScreenPoint, corners: readonly ScreenPoint[]): boolean {
  let hit = false;
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length] as ScreenPoint;
    if (a.y > at.y !== b.y > at.y && at.x < ((b.x - a.x) * (at.y - a.y)) / (b.y - a.y) + a.x)
      hit = !hit;
  });
  return hit;
}

/** Whether a brace already stands between two legs of a table, along the row, on their own side. */
function braced(
  made: SteelPartsDrawn,
  range: readonly [number, number],
  a: MarkedLeg,
  b: MarkedLeg,
) {
  const way = flat3(minus3(b.base, a.base));
  const long = dot3(minus3(b.base, a.base), way);
  for (let i = range[0]; i < range[1]; i++) {
    if (!BRACES.has(made.bars.kind[i] as number) || made.bars.tentSide[i] !== a.side) continue;
    const from = pointOf(made.bars.from, i);
    const to = pointOf(made.bars.to, i);
    const middle: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
    const x = dot3(minus3(middle, a.base), way);
    if (x > AT_LINE_M && x < long - AT_LINE_M) return true;
  }
  return false;
}

/**
 * Each pair of neighbouring legs of a table, on its front, its back and each middle line of legs, of
 * each side of a tent.
 */
function baysOf(made: SteelPartsDrawn, row: SteelPartsDrawn['rows'][number]) {
  const byEnd = new Map<string, MarkedLeg[]>();
  for (const leg of legsOf(made, row)) {
    const key = `${leg.end}|${leg.side}`;
    byEnd.set(key, [...(byEnd.get(key) ?? []), leg]);
  }
  return [...byEnd.values()].flatMap((legs) => {
    const sorted = [...legs].sort((p, q) => p.line - q.line);
    return sorted.slice(1).map((b, k) => [sorted[k] as MarkedLeg, b] as const);
  });
}

/** The empty bay a tap lands in, on any line of a table's legs — front, back or middle; `null` with none. */
export function steelBayTapped(
  made: SteelPartsDrawn,
  screenOf: SteelScreenOf,
  at: ScreenPoint,
): SteelBay | null {
  const seen = (p: V3) => screenOf(p[0], p[1], p[2]);
  for (let table = 0; table < made.rows.length; table++) {
    const row = made.rows[table];
    // Where the frame's own plan places the braces, a hand's brace changes nothing.
    if (row === undefined || !row.handLines) continue;
    for (const [a, b] of baysOf(made, row)) {
      const corners = [seen(a.base), seen(a.top), seen(b.top), seen(b.base)];
      if (corners.some((one) => one === null) || !inside(at, corners as ScreenPoint[])) continue;
      if (braced(made, row.bars, a, b)) return null;
      return { table, line: a.line, side: tentSideOf(a.side) };
    }
  }
  return null;
}
