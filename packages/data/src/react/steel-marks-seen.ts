import type { ScreenPoint } from '@raylinea/domain';
import type { SteelSizeMark, WorldPoint } from './steel-sizes-view';

/**
 * Which sizes the eye sees (`T-M05-005`): mark by mark, or a table at a time — how far off it stands
 * and its longest size first, so of a big site only the tables near enough to open are read size by size.
 */

/** Where a world point stands on the screen, and how far from the eye; `null` behind it. */
export type SizeScreenOf = (point: WorldPoint) => (ScreenPoint & { readonly far: number }) | null;

/** The screen's room, px. */
type Room = { readonly w: number; readonly h: number };
/** A screen and its lens: a metre straight ahead, one metre off, stands `focalPx` wide on it. */
type Lens = Room & { readonly focalPx: number };

export interface Seen {
  readonly mark: SteelSizeMark;
  readonly a: ScreenPoint & { readonly far: number };
  readonly b: ScreenPoint | null;
}

/** A size's length on the screen; 0 for a point. */
export const lengthPx = ({ a, b }: Seen) => (b === null ? 0 : Math.hypot(b.x - a.x, b.y - a.y));

/** Each size whose points the eye sees, with at least one of them on the screen. */
export function seenOf(marks: readonly SteelSizeMark[], screenOf: SizeScreenOf, screen: Room) {
  const inside = (p: ScreenPoint) => p.x >= 0 && p.y >= 0 && p.x <= screen.w && p.y <= screen.h;
  return marks.flatMap((mark): Seen[] => {
    const a = screenOf(mark.a);
    const b = mark.b === undefined ? null : screenOf(mark.b);
    if (a === null || (mark.b !== undefined && b === null)) return [];
    return inside(a) || (b !== null && inside(b)) ? [{ mark, a, b }] : [];
  });
}

/** A table's marks, its own row marks among them, the box round all of them, and its longest size. */
interface TableMarks {
  readonly marks: readonly SteelSizeMark[];
  readonly rows: readonly SteelSizeMark[];
  readonly middle: WorldPoint;
  /** From the box's middle to its corner, m. */
  readonly reachM: number;
  /** The longest size of it that has two ends, m; with none, the box from corner to corner. */
  readonly longM: number;
}

const apart = (a: WorldPoint, b: WorldPoint) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Each table's marks and box, worked out once for a list of marks. */
const tablesKnown = new WeakMap<readonly SteelSizeMark[], readonly TableMarks[]>();
function tablesOf(marks: readonly SteelSizeMark[]): readonly TableMarks[] {
  const known = tablesKnown.get(marks);
  if (known !== undefined) return known;
  const by = new Map<number, SteelSizeMark[]>();
  for (const mark of marks) {
    const own = by.get(mark.table);
    if (own === undefined) by.set(mark.table, [mark]);
    else own.push(mark);
  }
  const tables = [...by.values()].map((own): TableMarks => {
    const points = own.flatMap((mark) => (mark.b === undefined ? [mark.a] : [mark.a, mark.b]));
    const end = (k: 0 | 1 | 2, of: (a: number, b: number) => number) =>
      points.map((p) => p[k]).reduce((a, b) => of(a, b));
    const lo: WorldPoint = [end(0, Math.min), end(1, Math.min), end(2, Math.min)];
    const hi: WorldPoint = [end(0, Math.max), end(1, Math.max), end(2, Math.max)];
    const middle: WorldPoint = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
    const sizes = own.flatMap(({ kind, a, b }) =>
      b === undefined || kind === 'row' ? [] : [apart(a, b)],
    );
    return {
      marks: own,
      rows: own.filter((mark) => mark.kind === 'row'),
      middle,
      reachM: apart(middle, hi),
      longM: sizes.length === 0 ? apart(lo, hi) : Math.max(...sizes),
    };
  });
  tablesKnown.set(marks, tables);
  return tables;
}

/**
 * The sizes seen, a table at a time: a table so far off that its longest size, turned full to the eye
 * at its nearest corner, stands narrower than a row opens says only its row marks; the others say each
 * size, as `seenOf`. The same marks stand as with `seenOf` of all of them.
 */
export function seenByTable(
  marks: readonly SteelSizeMark[],
  screenOf: SizeScreenOf,
  screen: Lens,
  /** The widest a table may stand and say only its row. */
  shutPx: number,
) {
  // The lens draws a thing at the screen's corner wider than one in its middle, by this at most.
  const corner = 1 + (screen.w ** 2 + screen.h ** 2) / (2 * screen.focalPx) ** 2;
  return tablesOf(marks).flatMap((table) => {
    const at = screenOf(table.middle);
    const near = at === null ? 0 : at.far - table.reachM;
    const shut = near > 0 && (table.longM / near) * screen.focalPx * corner < shutPx;
    return seenOf(shut ? table.rows : table.marks, screenOf, screen);
  });
}
