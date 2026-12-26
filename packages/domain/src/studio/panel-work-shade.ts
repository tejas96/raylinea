import { laidIn, shadesHeater } from './panel-sun-side';
import { winterShadeOf } from './panel-winter-gap';
import { passes, type RowInLine, sameTurn } from './panel-work-lines';
import { likeRows, STEP } from './panel-work-numbers';
import type { HandReady } from './panel-work-ready';
import { cm, inLine, SLACK_M, withMates } from './panel-work-tables';
import type { PanelRow } from './panels';
import type { RowShade } from './row-hand';

/** The shade of one row on the next at midwinter, for the rows in hand. */

/** The first step of the gap's slider that `rowsShadeOf` takes for clear. */
const gapAskedFor = (neededM: number): number =>
  cm(Math.ceil((neededM - SLACK_M) / STEP.between) * STEP.between);

/** Rows of one roof that look one way share their lines. */
const lineKey = ({ on, turnDeg }: PanelRow) => `${on}:${turnDeg}`;

/** Two rows, one behind the other, and how far apart they stand, read to the centimetre as the slider shows it. */
interface Pair {
  readonly front: PanelRow;
  readonly behind: PanelRow;
  readonly gapM: number;
}

/** A row of a line with the nearest one behind it and the nearest before it; `lined` starts at the front. */
function pairsAt(lined: readonly RowInLine[], at: number): readonly Pair[] {
  const own = lined[at] as RowInLine;
  const gapOf = (front: RowInLine, behind: RowInLine) =>
    cm(behind.front - front.front - front.deepM);
  const clears = (front: RowInLine, behind: RowInLine) =>
    behind.front - front.front - front.deepM >= -SLACK_M && passes(front, behind);
  const behind = lined.slice(at + 1).find((one) => clears(own, one));
  const before = lined.slice(0, at).findLast((one) => clears(one, own));
  return [
    ...(behind === undefined ? [] : [{ front: own, behind }]),
    ...(before === undefined ? [] : [{ front: before, behind: own }]),
  ].map((pair) => ({
    front: pair.front.row,
    behind: pair.behind.row,
    gapM: gapOf(pair.front, pair.behind),
  }));
}

/**
 * Every pair one of the `own` rows is in: a row moved off the next comes nearer to the one before it. A
 * tent's back side shades by its own rule.
 */
function pairsOf(ready: HandReady, own: readonly PanelRow[], rows: readonly PanelRow[]) {
  const ids = new Set(own.map(({ id }) => id));
  const lines = new Map(own.map((row) => [lineKey(row), row]));
  const pairs = [...lines.values()].flatMap((one) => {
    const lined = inLine({ ...ready, row: one }, rows).filter(({ row }) =>
      sameTurn(row.turnDeg, one.turnDeg),
    );
    return lined.flatMap(({ row }, at) => (ids.has(row.id) ? pairsAt(lined, at) : []));
  });
  const plain = pairs.filter(({ front }) => front.form !== 'tent');
  // Two rows in hand find each other, and so do two lines that turn a degree apart: each pair is said once.
  return [...new Map(plain.map((pair) => [`${pair.front.id}:${pair.behind.id}`, pair])).values()];
}

/**
 * Whether the rows in hand shade the one behind them at midwinter, in the hours the market counts, or stand
 * in the shade of the one before them, and whether one shades a water heater; `null` where it has no
 * meaning: on a slope, and for an east and west pair that shades none. `forAll`: the numbers are every like
 * row's, so it speaks of them all.
 */
export function rowsShadeOf(
  ready: HandReady,
  rows: readonly PanelRow[],
  forAll: boolean,
): (RowShade & { readonly heater: boolean }) | null {
  const { design, sloped, row } = ready;
  if (sloped) return null;
  // Each table whole: the row at its back is the one that shades the next.
  const own = withMates(ready, [row, ...ready.others, ...(forAll ? likeRows(ready, true) : [])]);
  const ids = new Set(own.map(({ id }) => id));
  const asked = rows.filter(({ id }) => ids.has(id));
  const heater = shadesHeater(ready, asked);
  if (row.form === 'tent' && !heater) return null;
  // The whole of the shade, not the gap a layout keeps: where that is cut short, the next row is shaded.
  const reachOf = winterShadeOf(design.place, design.panel, design.year);
  const needs = pairsOf(ready, asked, rows).flatMap(({ front, behind, gapM }) => {
    const [laid] = laidIn(design.document, [front]);
    if (laid === undefined) return [];
    const riseM = front.low.metres + laid.lay.riseM - behind.low.metres;
    const needed = reachOf(riseM, front.turnDeg);
    return gapM >= needed - SLACK_M ? [] : [{ front: front.id, askedM: gapAskedFor(needed) }];
  });
  const shading = needs.filter(({ front }) => ids.has(front));
  const before = needs.filter(({ front }) => !ids.has(front));
  const widest = (some: typeof needs) => Math.max(0, ...some.map(({ askedM }) => askedM));
  return {
    rows: new Set(shading.map(({ front }) => front)).size,
    needsM: widest(shading),
    beforeNeedsM: before.length === 0 ? null : widest(before),
    heater,
  };
}
