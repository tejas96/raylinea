import { equatorBearing } from './compass';
import type { GroundPoint } from './ground';
import { holdAt, risesOver } from './panel-holds';
import {
  panelToggled,
  ROW_ACROSS_MAX,
  type RowEnd,
  rowEndMoved,
  rowMovedTo,
  rowTurnedTo,
} from './panel-row-edit';
import { columnOf } from './panel-rows';
import { savedRound } from './panel-settle';
import { type HandSegment, rowPulledAt } from './panel-work-hand';
import type { HandReady } from './panel-work-ready';
import type { PanelRow } from './panels';
import { lowOver } from './panels-cut';
import type { RowStop } from './row-hand';

/**
 * What a hand does to a row, each kept to where the row fits: it goes as far
 * as it may, and says what stopped it. Nothing here changes the design; the release does.
 */

/** A row after a move of the hand: how it stands now, the lines that pulled it, what stopped it. */
export interface RowHeld {
  readonly row: PanelRow;
  readonly lines: readonly HandSegment[];
  readonly stop: RowStop | null;
}

const NO_LINES: readonly HandSegment[] = [];
/** A row this near the place asked for has got there. */
const THERE_M = 0.02;

const dot = (a: GroundPoint, b: GroundPoint) => a.east * b.east + a.north * b.north;

/**
 * The row dragged with its middle to `to`, from where it stands now: pulled to a line near it, else
 * there, else along what stops it.
 */
export function rowSlid(
  ready: HandReady,
  from: PanelRow,
  to: GroundPoint,
  reachM: number,
): RowHeld {
  const { round, stops } = ready;
  const pulled = rowPulledAt(round, to, reachM);
  const there = rowMovedTo(from, pulled.at);
  const stop = stops(there);
  if (stop === null) return { row: there, lines: pulled.lines, stop: null };
  const step = { east: to.east - from.at.east, north: to.north - from.at.north };
  const onAxis = (axis: GroundPoint): GroundPoint => {
    const by = dot(step, axis);
    return { east: from.at.east + axis.east * by, north: from.at.north + axis.north * by };
  };
  const { along, back } = round.axes;
  const ways = [to, onAxis(along), onAxis(back)]
    .map((at) => rowMovedTo(from, at))
    .filter((row) => stops(row) === null);
  const far = (row: PanelRow) => Math.hypot(row.at.east - to.east, row.at.north - to.north);
  const best = ways.sort((a, b) => far(a) - far(b))[0] ?? from;
  return { row: best, lines: NO_LINES, stop: far(best) <= THERE_M ? null : stop };
}

/** A turn this near one of the roof's own ways, or of the sun's, is pulled to it. */
const TURN_PULL_DEG = 3;
const QUARTER = 90;
const FULL_TURN = 360;
const turnsApart = (a: number, b: number) => {
  const off = Math.abs((((a - b) % FULL_TURN) + FULL_TURN) % FULL_TURN);
  return Math.min(off, FULL_TURN - off);
};

/** The ways a row is pulled to as it turns: along each side of its roof, and to the equator. */
function waysOfRoof({ design, row }: HandReady): readonly number[] {
  const roof = design.document.roofs.find(({ id }) => id === row.on);
  const corners = roof?.corners ?? [];
  const sides = corners.flatMap((from, i) => {
    const to = corners[(i + 1) % corners.length] as GroundPoint;
    const bearing = (Math.atan2(to.east - from.east, to.north - from.north) * 180) / Math.PI;
    return [0, 1, 2, 3].map((quarter) => (bearing + quarter * QUARTER + FULL_TURN) % FULL_TURN);
  });
  return [equatorBearing(design.place.latitude), ...sides];
}

/** The row turned on its middle: in whole degrees, pulled to its roof's ways and to the sun's. */
export function rowTurning(ready: HandReady, from: PanelRow, turnDeg: number): RowHeld {
  const near = waysOfRoof(ready)
    .filter((way) => turnsApart(way, turnDeg) <= TURN_PULL_DEG)
    .sort((a, b) => turnsApart(a, turnDeg) - turnsApart(b, turnDeg))[0];
  const there = rowTurnedTo(from, near ?? Math.round(turnDeg));
  const stop = ready.stops(there);
  return stop === null
    ? { row: there, lines: NO_LINES, stop: null }
    : { row: from, lines: NO_LINES, stop };
}

/** A row on the nearest centimetre where nothing stops it; `null` where there is none. */
const rowFitted = ({ stops }: HandReady, there: PanelRow): PanelRow | null =>
  savedRound(there.at)
    .map((at) => rowMovedTo(there, at))
    .find((each) => stops(each) === null) ?? null;

/**
 * The row with the panel at a spot gone or back, `null` where its last one went, and what stops it. Kept to
 * the centimetre a shorter row's middle may bring its other end nearer a neighbour: it then takes the next.
 */
export function rowToggled(
  ready: HandReady,
  cell: number,
): { readonly row: PanelRow | null; readonly stop: RowStop | null } {
  const row = panelToggled(ready.row, ready.lay, cell);
  const stop = row === null ? null : ready.stops(row);
  if (row === null || stop === null) return { row, stop };
  const fits = rowFitted(ready, row);
  return fits === null ? { row, stop } : { row: fits, stop: null };
}

/**
 * The row with `more` columns at an end, fewer when negative, or why not. The panels that stood there
 * already stop it nowhere: where its middle, kept to the centimetre, would bring one of them too near a
 * thing, the next centimetre is taken. So what stops it is what an added panel meets, and that is named.
 */
function rowLonger(ready: HandReady, end: RowEnd, more: number) {
  const { row, lay, stops, faultsOf } = ready;
  const there = rowEndMoved(row, lay, end, more);
  const stop = stops(there);
  if (stop === null) return { row: there, stop };
  const longer = { ...lay, across: there.across };
  const added = there.across - row.across;
  const isAdded = (cell: number) => {
    const column = columnOf(there, longer, cell);
    return end === 'first' ? column < added : column >= row.across;
  };
  const met = faultsOf([there]).find(({ cell }) => isAdded(cell));
  if (met !== undefined) return { row: null, stop: { why: met.why, with: met.with ?? null } };
  const fits = rowFitted(ready, there);
  return fits === null ? { row: null, stop } : { row: fits, stop: null };
}

/** The row with as many of the columns asked for at an end as fit there. */
export function rowPulling(ready: HandReady, end: RowEnd, by: number): RowHeld {
  const { row } = ready;
  const step = Math.sign(by);
  let stop: RowStop | null = null;
  for (let more = Math.trunc(by); more !== 0; more -= step) {
    const read = rowLonger(ready, end, more);
    if (read.row !== null && read.stop === null) return { row: read.row, lines: NO_LINES, stop };
    stop ??= read.stop;
  }
  return { row, lines: NO_LINES, stop };
}

/** A raised row is pulled to a line this near, as one under a finger is. */
const RAISE_REACH_M = 0.4;
/** Less far on than this, raising it has gained nothing. */
const RAISE_GAINS_M = 0.1;

/**
 * *Raise the row*: from where it stopped on towards the place it was asked to stand, high enough to go
 * over the thing that stopped it; `null` where it may not, or where that brings it no further.
 */
export function rowRaisedAt(
  ready: HandReady,
  from: PanelRow,
  to: GroundPoint,
  thing: string,
): PanelRow | null {
  const lowM = lowOver(ready.design.document, thing, ready.design.panel);
  if (lowM === null || lowM <= from.low.metres || !risesOver(from.hold)) return null;
  const lifted: PanelRow = {
    ...from,
    hold: holdAt(from.hold, lowM),
    low: { metres: lowM, setBy: 'person' },
    setBy: 'person',
  };
  const { row } = rowSlid(ready, lifted, to, RAISE_REACH_M);
  const far = (at: GroundPoint) => Math.hypot(at.east - to.east, at.north - to.north);
  const gains = far(from.at) - far(row.at) > RAISE_GAINS_M;
  return gains && ready.stops(row) === null ? row : null;
}

/** Whether one more column fits at an end. */
export const rowEndFits = (ready: HandReady, end: RowEnd): boolean =>
  ready.row.across < ROW_ACROSS_MAX && rowLonger(ready, end, 1).row !== null;
