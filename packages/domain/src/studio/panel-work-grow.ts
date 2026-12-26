import { savedPoint } from './ground';
import type { RowDraft } from './panel-layout';
import { standingIn } from './panel-offers-work';
import { insideRings } from './panel-quads';
import {
  panelMiddle,
  type RowGround,
  type RowLay,
  type RowSide,
  rowCorners,
  rowLayOf,
} from './panel-rows';
import { rowsWithout } from './panel-rows-cut';
import { rowSunsOf, sunWithRows, underSun } from './panel-sun';
import type { Read } from './panel-work-read';
import { standingOf } from './panel-work-room';
import { PANELS_ACROSS_MAX } from './panels';

/** One panel put down, made as long a row as its place takes. */

/** The steps a full row is slid in, to see if what is left at both its ends holds one more, in metres. */
const SLIDE_M = 0.05;

/** A row as it grows: how many panels stand before and after the first one. */
interface Grown {
  readonly first: number;
  readonly last: number;
  readonly row: RowDraft;
}

/**
 * The longest of the rows grown one after another that leaves every way open. A longer row closes more, so
 * the last is walked first, then only those that halve what is left: a walk of a big roof is slow.
 */
function longestOpen(grown: readonly Grown[], opens: (row: RowDraft) => boolean): Grown | null {
  const last = grown.at(-1);
  if (last === undefined || opens(last.row)) return last ?? null;
  let [open, shut] = [-1, grown.length - 1];
  while (shut - open > 1) {
    const half = Math.floor((open + shut) / 2);
    if (opens((grown[half] as Grown).row)) open = half;
    else shut = half;
  }
  return grown[open] ?? null;
}

/** The panel with as many beside it, in one row, as stand there and leave open what a person walks to now. */
export function rowAround(
  one: RowDraft,
  lay: RowLay,
  ground: RowGround,
  asked: {
    readonly stands: (row: RowDraft, lay: RowLay) => boolean;
    readonly opens: (row: RowDraft, lay: RowLay) => boolean;
  },
): RowDraft {
  const { along } = lay.sides[0] as RowSide;
  const pitch = lay.size.alongM + lay.gapM;
  const layOf = (row: RowDraft) => rowLayOf(row, lay.size, ground);
  const opens = (row: RowDraft) => asked.opens(row, layOf(row));
  const reached = (first: number, last: number, byM = 0): Grown | null => {
    const across = one.across + first + last;
    if (across > PANELS_ACROSS_MAX) return null;
    const by = ((last - first) * pitch) / 2 + byM;
    const at = savedPoint({
      east: one.at.east + along.east * by,
      north: one.at.north + along.north * by,
    });
    const row = { ...one, across, at };
    return asked.stands(row, layOf(row)) ? { first, last, row } : null;
  };
  /** The row made longer to one end for as long as it stands. */
  const longer = (from: Grown, first: 0 | 1): Grown => {
    const grown: Grown[] = [];
    for (let now: Grown | null = from; now !== null; ) {
      now = reached(now.first + first, now.last + 1 - first);
      if (now !== null) grown.push(now);
    }
    return longestOpen(grown, opens) ?? from;
  };
  const both = longer(longer({ first: 0, last: 0, row: one }, 1), 0);
  for (let byM = SLIDE_M; byM < pitch; byM += SLIDE_M) {
    const slid = reached(both.first, both.last + 1, -byM);
    if (slid !== null) return opens(slid.row) ? slid.row : both.row;
  }
  return both.row;
}

const far = (a: { east: number; north: number }, b: { east: number; north: number }) =>
  Math.hypot(a.east - b.east, a.north - b.north);

/**
 * The part of a row round the place pressed whose panels all get the sun the market asks, each read for
 * itself; or, where the panel there gets less, its share.
 */
export function sunnyPart(read: Read, row: RowDraft, lay: RowLay): RowDraft | number {
  const { work, asked, room, rows } = read;
  if (asked.ask.shady === true) return row;
  const { blockers, panel } = work.input;
  const beside = rows.flatMap((each) => standingOf(work, each, asked.kinds) ?? []);
  const [sun] = rowSunsOf(
    [standingIn(work, room, row, lay.size)],
    ...([blockers, work.samples, work.planeShare, beside] as const),
  );
  const panels = [...(sun?.panels ?? [])].sort(
    (a, b) =>
      far(panelMiddle(row, lay, a.cell), asked.at) - far(panelMiddle(row, lay, b.cell), asked.at),
  );
  const under = panels.filter((each) => underSun(sunWithRows(each), panel.shadeLimitPercent));
  const [there] = panels;
  if (there === undefined || under.length === 0) return row;
  if (under.includes(there)) return sunWithRows(there);
  const left = rowsWithout(row, lay, new Set(under.map(({ cell }) => cell)), 1);
  const middle = panelMiddle(row, lay, there.cell);
  const hasIt = (part: RowDraft) =>
    insideRings(middle, [rowCorners(part, rowLayOf(part, lay.size, room.ground))]);
  return left.find(hasIt) ?? row;
}
