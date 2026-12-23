import type { StudioDocument } from './document';
import { panelFaultsOf } from './panel-faults';
import { fillFrame } from './panel-fill-ground';
import { highestLowOf, holdAt, liesOnSlope, risesOver } from './panel-holds';
import { startHoldOf } from './panel-room';
import { rowSurfaceOf } from './panel-stand';
import { laidIn, shadesHeater } from './panel-sun-side';
import { winterShadeOf } from './panel-winter-gap';
import {
  movesFrom,
  passes,
  type RowInLine,
  rowsInLine,
  rowsShifted,
  sameLine,
} from './panel-work-lines';
import type { HandReady } from './panel-work-ready';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import type { RowNumber, RowNumberShown, RowShade, RowStop } from './row-hand';

/**
 * A row's numbers: its tilt, how high its low edge stands, the gap to the next row
 * and the gap between its panels. Each goes as far as the rows still fit, for one row or for every row
 * that stands as it does.
 */

const TILT_MAX_DEG = 45;
const LOW_MIN_M = 0.05;
const GAP_MAX_M = 0.1;
const BETWEEN_MAX_M = 5;
const STEP = { tilt: 1, low: 0.05, lowLying: 0.01, between: 0.05, gap: 0.005 } as const;

/** A row's place on the lines of the row in hand. */
function inLine(ready: HandReady, rows: readonly PanelRow[]): readonly RowInLine[] {
  const { row, design } = ready;
  const like = rows.filter((each) => each.on === row.on && sameLine(each.turnDeg, row.turnDeg));
  return rowsInLine(like, panelsOf(design.document).kinds, fillFrame(row.turnDeg));
}

/** The row the gap is read to: the one behind it, which it shades, else the one in front; `null` with none. */
function nextTo(ready: HandReady, row: PanelRow) {
  const { document } = ready.design;
  const others = panelsOf(document).rows.filter((each) => each.id !== row.id);
  const lined = inLine(ready, [...others, row]);
  const own = lined.find((each) => each.row.id === row.id);
  if (own === undefined) return null;
  const near = lined.filter((each) => each !== own && passes(each, own));
  const ahead = near
    .map((each) => own.front - each.front - each.deepM)
    .filter((gap) => gap >= -SLACK_M);
  const behind = near
    .map((each) => each.front - own.front - own.deepM)
    .filter((gap) => gap >= -SLACK_M);
  if (behind.length > 0) return { gapM: Math.max(0, Math.min(...behind)), way: -1 } as const;
  if (ahead.length > 0) return { gapM: Math.max(0, Math.min(...ahead)), way: 1 } as const;
  return null;
}
const SLACK_M = 0.02;

const cm = (metres: number) => Math.round(metres * 100) / 100;

/**
 * The row at another height: too tall for its blocks it is bolted down, and low again it stands on blocks
 * as its roof's rows do.
 */
function atHeight({ design }: HandReady, row: PanelRow, low: PanelRow['low']): PanelRow {
  const hold = boltedForBlocks(design.document, row) ? 'blocks' : row.hold;
  return { ...row, ...person, hold: holdAt(hold, low.metres), low };
}

/** Bolts hold the row where its roof's rows start on blocks. */
const boltedForBlocks = (document: StudioDocument, { hold, on }: PanelRow): boolean =>
  hold === 'bolted' && startHoldOf(document, on, false) === 'blocks';

/** Whether bolts hold the row because it stands too high for the blocks its roof's rows start on. */
export const tooHighForBlocks = (document: StudioDocument, row: PanelRow): boolean =>
  boltedForBlocks(document, row) && holdAt('blocks', row.low.metres) !== 'blocks';

/** The numbers of a row as it stands now. A row flat on a slope has no tilt of its own, and touches the next. */
export function rowNumbersOf(ready: HandReady, row: PanelRow): readonly RowNumberShown[] {
  const { sloped, design } = ready;
  const next = sloped ? null : nextTo(ready, row);
  const low = row.low.metres;
  const tilt = row.tilt.degrees;
  const numbers: (RowNumberShown | null)[] = [
    sloped
      ? null
      : { key: 'tilt', value: tilt, min: 0, max: Math.max(TILT_MAX_DEG, tilt), step: STEP.tilt },
    {
      key: 'low',
      value: low,
      min: Math.min(LOW_MIN_M, low),
      max: Math.max(highestLowOf(row.hold, design.panel), low),
      step: row.hold === 'flat_on' ? STEP.lowLying : STEP.low,
    },
    next === null
      ? null
      : {
          key: 'between',
          value: cm(next.gapM),
          min: 0,
          max: Math.max(BETWEEN_MAX_M, cm(next.gapM)),
          step: STEP.between,
        },
    {
      key: 'gap',
      value: row.gap.metres,
      min: 0,
      max: Math.max(GAP_MAX_M, row.gap.metres),
      step: STEP.gap,
    },
  ];
  return numbers.filter((number) => number !== null);
}

const person = { setBy: 'person' } as const;

/** A row with one of its own numbers changed, its middle where it was. */
function withNumber(
  ready: HandReady,
  row: PanelRow,
  key: Exclude<RowNumber, 'between'>,
  value: number,
): PanelRow {
  if (key === 'tilt') return { ...row, ...person, tilt: { degrees: value, ...person } };
  const metres = { metres: Math.round(value * 1000) / 1000, ...person };
  if (key !== 'low') return { ...row, ...person, gap: metres };
  return atHeight(ready, row, metres);
}

/** The row in hand with a number changed, wherever that brings it. */
function changedAlone(ready: HandReady, key: RowNumber, value: number): PanelRow {
  const { row } = ready;
  if (key !== 'between') return withNumber(ready, row, key, value);
  const next = nextTo(ready, row);
  if (next === null) return row;
  const { back } = fillFrame(row.turnDeg);
  const by = (value - next.gapM) * next.way;
  const at = { east: row.at.east + back.east * by, north: row.at.north + back.north * by };
  return { ...row, ...person, at: { east: cm(at.east), north: cm(at.north) } };
}

/**
 * The rows that take the number with the one in hand: those in hand with it, or every row of the design;
 * each on the same kind of ground and held as it is — on a frame, by weights, or lying on its roof; none
 * locked.
 */
function likeRows(ready: HandReady, forAll: boolean): readonly PanelRow[] {
  const { design, scene, sloped, row: own, others } = ready;
  const { document } = design;
  const roofOf = new Map(document.roofs.map((roof, i) => [roof.id, i]));
  const rows = forAll ? panelsOf(document).rows : [own, ...others];
  return rows.filter((row) => {
    const alike = risesOver(row.hold) ? risesOver(own.hold) : row.hold === own.hold;
    if (row.locked === true || !alike) return false;
    const { slopeDeg } = rowSurfaceOf(scene, roofOf.get(row.on) ?? -1, row.at).ground;
    return liesOnSlope(row.hold, slopeDeg) === sloped;
  });
}

/** Every such row with the number changed: each roof's rows at one gap, round its middle one. */
function changedAll(
  ready: HandReady,
  key: RowNumber,
  value: number,
  forAll: boolean,
): readonly PanelRow[] {
  const rows = likeRows(ready, forAll);
  if (key !== 'between') return rows.map((row) => withNumber(ready, row, key, value));
  const { kinds } = panelsOf(ready.design.document);
  const groups = new Map<string, PanelRow[]>();
  for (const row of rows) {
    const line = Math.round(row.turnDeg % 180);
    const name = `${row.on}:${line}`;
    groups.set(name, [...(groups.get(name) ?? []), row]);
  }
  return [...groups.values()].flatMap((group) => {
    const frame = fillFrame(group[0]?.turnDeg ?? 0);
    const lined = rowsInLine(group, kinds, frame);
    const stays = Math.floor((lined.length - 1) / 2);
    return rowsShifted(lined, movesFrom(lined, stays, value, true), frame);
  });
}

/** Rows after a number was set, as far as they still fit; what stopped them. */
export interface RowsSet {
  readonly rows: readonly PanelRow[];
  readonly stop: RowStop | null;
}

/** The parts a number is kept in. */
const WHOLE: Readonly<Record<RowNumber, number>> = {
  tilt: 1,
  low: 0.01,
  between: 0.01,
  gap: 0.001,
};

/** The number set on the rows in hand, or on every row like them: the nearest to it that fits. */
export function rowsNumberSet(
  ready: HandReady,
  key: RowNumber,
  value: number,
  forAll: boolean,
): RowsSet {
  const many = forAll || ready.others.length > 0;
  const changed = (to: number) =>
    many ? changedAll(ready, key, to, forAll) : [changedAlone(ready, key, to)];
  const stopOf = many
    ? stopOfAll(ready)
    : ([row]: readonly PanelRow[]) => ready.stops(row as PanelRow);
  const wanted = changed(value);
  const stop = stopOf(wanted);
  if (stop === null) return { rows: wanted, stop: null };
  const from = rowNumbersOf(ready, ready.row).find((number) => number.key === key)?.value ?? value;
  // The last whole degree, centimetre or millimetre that fits, looked for by halves.
  const way = Math.sign(value - from) * WHOLE[key];
  const at = (steps: number) => changed(from + steps * way);
  let [fits, far] = [0, Math.ceil(Math.abs(value - from) / WHOLE[key] - 1e-6)];
  while (far - fits > 1) {
    const middle = Math.floor((fits + far) / 2);
    if (stopOf(at(middle)) === null) fits = middle;
    else far = middle;
  }
  return { rows: fits === 0 ? [] : at(fits), stop };
}

/** Every row like the one in hand with its tilt, its height and its panels' gap; none where not all fit. */
export function rowsMadeAlike(ready: HandReady): RowsSet {
  const { tilt, low, gap } = ready.row;
  const rows = likeRows(ready, true).filter(
    (row) =>
      row.tilt.degrees !== tilt.degrees ||
      row.low.metres !== low.metres ||
      row.gap.metres !== gap.metres,
  );
  const alike = rows.map((row) => atHeight(ready, { ...row, tilt, gap }, low));
  const stop = alike.length === 0 ? null : stopOfAll(ready)(alike);
  return { rows: stop === null ? alike : [], stop };
}

/** The number set on the rows in hand, or on every row like them, while it slides: not checked yet. */
export const rowsNumberHeld = changedAll;

/** Why every row as it is asked about does not fit any better than now; `null` where it does. */
function stopOfAll({ design, scene }: HandReady) {
  const { document, facts, panel } = design;
  const before = panelFaultsOf({ document, facts, panel, scene }).length;
  return (rows: readonly PanelRow[]): RowStop | null => {
    const now = new Map(rows.map((row) => [row.id, row]));
    const panels = panelsOf(document);
    const next = panels.rows.map((row) => now.get(row.id) ?? row);
    const faults = panelFaultsOf({
      ...{ facts, panel, scene },
      document: { ...document, panels: { ...panels, rows: next } },
    });
    const [first] = faults;
    if (first === undefined || faults.length <= before) return null;
    return { why: first.why, with: first.with ?? null };
  };
}

/** Rows of one roof that look one way share their lines. */
const lineKey = ({ on, turnDeg }: PanelRow) => `${on}:${turnDeg}`;

/**
 * Whether the rows in hand shade the one behind them at midwinter, in the hours the market counts, and
 * whether one shades a water heater; `null` where it has no meaning: on a slope, and for an east and west
 * pair that shades none. `forAll`: the numbers are every like row's, so it speaks of them all.
 */
export function rowsShadeOf(
  ready: HandReady,
  rows: readonly PanelRow[],
  forAll: boolean,
): (RowShade & { readonly heater: boolean }) | null {
  const { design, sloped, row } = ready;
  if (sloped) return null;
  const own = [row, ...ready.others, ...(forAll ? likeRows(ready, true) : [])];
  const ids = new Set(own.map(({ id }) => id));
  const asked = rows.filter(({ id }) => ids.has(id));
  const hand = laidIn(design.document, asked);
  const heater = shadesHeater(ready, asked);
  if (row.form === 'tent' && !heater) return null;
  // The whole of the shade, not the gap a layout keeps: where that is cut short, the next row is shaded.
  const reachOf = winterShadeOf(design.place, design.panel, design.year);
  const firsts = new Map(hand.map((each) => [lineKey(each.row), each.row]));
  const lines = new Map(
    [...firsts].map(([key, one]) => [key, inLine({ ...ready, row: one }, rows)]),
  );
  const needs = hand.flatMap((each): number[] => {
    const lined = lines.get(lineKey(each.row)) ?? [];
    const front = lined.find((one) => one.row.id === each.row.id);
    if (front === undefined || each.row.form === 'tent') return [];
    const back = front.front + front.deepM;
    const behind = lined.find((one) => one.front >= back - SLACK_M && passes(one, front));
    if (behind === undefined) return [];
    const riseM = front.row.low.metres + each.lay.riseM - behind.row.low.metres;
    const needed = reachOf(riseM, front.row.turnDeg);
    return behind.front - back >= needed - SLACK_M ? [] : [Math.ceil(needed * 20) / 20];
  });
  return { rows: needs.length, needsM: Math.max(0, ...needs), heater };
}
