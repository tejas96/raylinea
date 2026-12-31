import { endsApartOf } from './frame-ends';
import { type GroundPoint, savedPoint } from './ground';
import { liesOnSlope } from './panel-holds';
import { rowEndPulled, rowTierLess, rowTurnedTo } from './panel-row-edit';
import {
  cellPlace,
  columnOf,
  filledCells,
  panelSizeOf,
  panelsInRows,
  type RowLay,
  rowCorners,
  rowLayOf,
} from './panel-rows';
import { rowSurfaceOf } from './panel-stand';
import type { RowsSet } from './panel-work-numbers';
import type { HandReady } from './panel-work-ready';
import type { PanelRow } from './panels';
import type { PanelFault } from './panels-cut';
import { panelsOf } from './panels-edit';
import type { RowStop } from './row-hand';
import type { RowChange, RowPiece, RowStart } from './row-pieces';

/**
 * One change for several rows in hand: a quarter turn round the middle of those on
 * one roof, another panel for each, or all of them again beside themselves. Each change fits as a whole.
 */

const QUARTER = 90;

const allOf = ({ row, others }: HandReady): readonly PanelRow[] => [row, ...others];

/** The surface under a row, and the row laid on it; `null` for a panel with no size. */
function layOf({ design, scene }: HandReady, row: PanelRow): RowLay | null {
  const { kinds } = panelsOf(design.document);
  const spec = kinds.find(({ id }) => id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  if (size === null) return null;
  const roof = design.document.roofs.findIndex(({ id }) => id === row.on);
  return rowLayOf(row, size, rowSurfaceOf(scene, roof, row.at).ground);
}

/** The middle of the ground some rows take. */
function middleOf(ready: HandReady, rows: readonly PanelRow[]): GroundPoint {
  const corners = rows.flatMap((row) => {
    const lay = layOf(ready, row);
    return lay === null ? [row.at] : rowCorners(row, lay);
  });
  const mid = (of: (at: GroundPoint) => number) =>
    (Math.min(...corners.map(of)) + Math.max(...corners.map(of))) / 2;
  return { east: mid((at) => at.east), north: mid((at) => at.north) };
}

/** A row a quarter turn round a place, as the compass turns. */
function turnedRound(row: PanelRow, { east, north }: GroundPoint): PanelRow {
  const [e, n] = [row.at.east - east, row.at.north - north];
  return {
    ...rowTurnedTo(row, row.turnDeg + QUARTER),
    at: savedPoint({ east: east + n, north: north - e }),
  };
}

/** Rows changed together, and what each of them became: their strings go by it (`rowsRemade`). */
export interface RowsDrawn extends RowsSet {
  readonly changes: readonly RowChange[];
}

/** The row as it was: where every piece that lost nothing starts. */
const WHOLE: RowStart = { column: 0, tier: 0 };
/** A row that gave its first tier, or so many of its first columns, starts that much further in. */
const pieceFrom = (row: PanelRow, start: Partial<RowStart> = {}): RowPiece => ({
  ...WHOLE,
  ...start,
  row,
});

/** Whether the first or the last tier has no panel left that fits: the places out of it do not count. */
function tierGone(row: PanelRow, lay: RowLay, cells: readonly number[]): boolean {
  const gone = new Set(cells);
  const filled = filledCells(row);
  return [0, row.up - 1].some((tier) => {
    const held = filled.filter((cell) => cellPlace(lay, cell).tier === tier);
    return held.length > 0 && held.every((cell) => gone.has(cell));
  });
}

/**
 * A row with some of its panels that do not fit gone, and how much of its start went with them; `null`
 * where no shorter one would fit either. One that stands out on both sides gives one column, or one tier,
 * and keeps its middle.
 */
function without(row: PanelRow, lay: RowLay, cells: readonly number[]): RowPiece | null {
  const places = cells.map((cell) => {
    const { tier } = cellPlace(lay, cell);
    return { tier, column: columnOf(row, lay, cell) };
  });
  const columns = new Set(places.map(({ column }) => column));
  const last = row.across - 1;
  if (columns.size > last || tierGone(row, lay, cells)) {
    if (row.up === 1) return null;
    const tiers = new Set(places.map(({ tier }) => tier));
    const front = tiers.has(0);
    const less = rowTierLess(row, lay, front ? 'front' : 'back');
    const placed = front && tiers.has(row.up - 1) ? { ...less, at: row.at } : less;
    return pieceFrom(placed, front && less !== row ? { tier: 1 } : {});
  }
  if (columns.has(0) && columns.has(last)) {
    return pieceFrom({ ...rowEndPulled(row, lay, 'last', -1), at: row.at });
  }
  const fromFirst = Math.max(...columns) + 1;
  const fromLast = row.across - Math.min(...columns);
  return fromFirst < fromLast
    ? pieceFrom(rowEndPulled(row, lay, 'first', -fromFirst), { column: fromFirst })
    : pieceFrom(rowEndPulled(row, lay, 'last', -fromLast));
}

/** Rows are drawn in this many times at most; one that still does not fit then stays as it was. */
const ROUNDS = 12;

/** The rows that do not fit, each drawn in once; of two that meet, one gives way. */
function givenWay(
  ready: HandReady,
  pieces: readonly RowPiece[],
  faults: readonly PanelFault[],
): readonly RowPiece[] {
  const was = new Map(allOf(ready).map((row) => [row.id, row]));
  const given = new Set<string>();
  const cellsOf = new Map<string, number[]>();
  for (const fault of faults) {
    if (fault.why === 'row' && fault.with !== undefined && given.has(fault.with)) continue;
    given.add(fault.row);
    cellsOf.set(fault.row, [...(cellsOf.get(fault.row) ?? []), fault.cell]);
  }
  return pieces.map((piece) => {
    const { row, column, tier } = piece;
    const cells = cellsOf.get(row.id);
    const lay = cells === undefined ? null : layOf(ready, row);
    if (cells === undefined || lay === null) return piece;
    const less = without(row, lay, cells);
    if (less === null) return { ...WHOLE, row: was.get(row.id) ?? row };
    return { row: less.row, column: column + less.column, tier: tier + less.tier };
  });
}

/** The rows that changed, each beside the row it was. */
function drawnOf(ready: HandReady, pieces: readonly RowPiece[], stop: RowStop | null): RowsDrawn {
  const was = new Map(allOf(ready).map((row) => [row.id, row]));
  const changes = pieces.flatMap((piece): readonly RowChange[] => {
    const parent = was.get(piece.row.id);
    return parent === undefined ? [] : [{ parent, pieces: [piece] }];
  });
  return { rows: pieces.map(({ row }) => row), stop, changes };
}

/** Rows drawn in lost panels: how many are left says it, before what stood in their way. */
function lessOf(
  ready: HandReady,
  pieces: readonly RowPiece[],
  stop: RowStop | null,
): RowStop | null {
  const of = panelsInRows(allOf(ready));
  const left = panelsInRows(pieces.map(({ row }) => row));
  return left < of ? { why: 'fewer', with: null, left, of } : stop;
}

/**
 * Rows as they are asked for, each drawn in until it fits; one that never does stays as it was. `stop`:
 * why not all of them are as asked, or how many of their panels are left.
 */
function drawnIn(ready: HandReady, wanted: readonly PanelRow[]): RowsDrawn {
  const was = new Set(allOf(ready));
  let pieces: readonly RowPiece[] = wanted.map((row) => ({ ...WHOLE, row }));
  let stop: RowStop | null = null;
  for (let round = 0; round < ROUNDS; round++) {
    const faults = ready.faultsOf(pieces.map(({ row }) => row));
    const [first] = faults;
    if (first === undefined) {
      return drawnOf(
        ready,
        pieces.filter(({ row }) => !was.has(row)),
        lessOf(ready, pieces, stop),
      );
    }
    stop ??= { why: first.why, with: first.with ?? null };
    pieces = givenWay(ready, pieces, faults);
  }
  return drawnOf(ready, [], stop);
}

/** Every row in hand with another panel, which the design already names; each as long as it fits. */
export const rowsWithKind = (ready: HandReady, kind: string): RowsDrawn =>
  drawnIn(
    ready,
    allOf(ready).map((row) => ({ ...row, kind, setBy: 'person' })),
  );

/**
 * The rows a quarter turn round: on a flat roof together, round the middle of those on it; on a sloped
 * side each row's panels the other way up, as long as they fit.
 */
export function rowsQuartered(ready: HandReady): RowsDrawn {
  const { scene, design } = ready;
  const sloped = (row: PanelRow) => {
    const roof = design.document.roofs.findIndex(({ id }) => id === row.on);
    const { slopeDeg } = rowSurfaceOf(scene, roof, row.at).ground;
    return liesOnSlope(row.hold, slopeDeg);
  };
  const rows = allOf(ready);
  if (rows.every(sloped)) {
    return drawnIn(
      ready,
      rows.map((row) => ({
        ...row,
        way: row.way === 'upright' ? 'sideways' : 'upright',
        setBy: 'person',
      })),
    );
  }
  const flat = rows.filter((row) => !sloped(row));
  const middles = new Map(
    [...new Set(flat.map((row) => row.on))].map((on) => [
      on,
      middleOf(
        ready,
        flat.filter((row) => row.on === on),
      ),
    ]),
  );
  const turned = rows.map((row) => {
    const middle = sloped(row) ? undefined : middles.get(row.on);
    return middle === undefined ? row : turnedRound(row, middle);
  });
  const stop = ready.stopsAll(turned);
  const pieces = stop === null ? turned.map((row) => ({ ...WHOLE, row })) : [];
  return drawnOf(ready, pieces, stop);
}

/** How far a copy looks for a free place, in rows. */
const COPY_STEPS = 40;

/** The rows again as they stand, in the nearest free place behind, before or beside; none with no room. */
export function rowsCopyFree(ready: HandReady, newIds: readonly string[]): readonly PanelRow[] {
  const { round, lay, gapM, row } = ready;
  const rows = allOf(ready);
  const { along, back } = round.axes;
  const corners = rows.flatMap((each) => {
    const own = layOf(ready, each);
    return own === null ? [] : rowCorners(each, own);
  });
  const reach = (axis: GroundPoint) => {
    const at = corners.map((c) => c.east * axis.east + c.north * axis.north);
    return Math.max(...at) - Math.min(...at);
  };
  const deep = reach(back) + gapM;
  const wide = reach(along) + endsApartOf(row.gap.metres);
  const pitch = lay.deepM + gapM;
  const moved = (axis: GroundPoint, by: number) =>
    ready.allAt({
      ...row,
      at: savedPoint({ east: row.at.east + axis.east * by, north: row.at.north + axis.north * by }),
    });
  // Three of the rows tell most places that are taken, long before hundreds are read.
  const told = [...new Set([0, Math.floor(rows.length / 2), rows.length - 1])];
  const mayStand = (each: readonly PanelRow[]) =>
    told.every((i) => each[i] === undefined || ready.stopsAll([each[i]]) === null);
  for (let step = 0; step < COPY_STEPS; step++) {
    const [far, off] = [deep + step * pitch, wide + step * lay.size.alongM];
    const places = [moved(back, far), moved(back, -far), moved(along, off), moved(along, -off)];
    const free = places.find((each) => mayStand(each) && ready.stopsAll(each) === null);
    if (free !== undefined) {
      return free.map(({ locked: _free, ...each }, i) => ({
        ...each,
        id: newIds[i] ?? each.id,
        setBy: 'person',
      }));
    }
  }
  return [];
}
