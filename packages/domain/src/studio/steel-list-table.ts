import { sameContent } from '../format/same-content';
import type { SteelFrame } from './steel';
import { barKg, spotKg } from './steel-list';
import { barCodeOf, type SteelMade, type SteelRowMade } from './steel-maker';

/**
 * One table of the steel as its lists count it: its kilos, each bar at its section's
 * weight and each small part at its own, as the whole steel's list counts them, so the rows' kilos and
 * the steel's are one sum; the rails a frame lying on its roof takes, where it has no legs to count; and
 * whether two steels' tables are one.
 */

/** The rails that lie on a roof: on its feet, under them, and short ones across two ribs. */
const LYING_RAILS: ReadonlySet<number> = new Set(
  (['roof_rail', 'under_rail', 'short_rail'] as const).map(barCodeOf),
);

/**
 * A table's kilos: its bars and its small parts. A roof's share is its own tables' kilos summed, then
 * rounded once, so another roof's tables never move it by a kilo.
 */
export function tableKgOf(made: SteelMade, row: SteelRowMade): number {
  let kg = 0;
  for (let i = row.bars[0]; i < row.bars[1]; i++) kg += barKg(made, i);
  for (let i = row.spots[0]; i < row.spots[1]; i++) kg += spotKg(made, i);
  return kg;
}

/**
 * Each table's kilos, whole, by its place in the answer: together they make the steel's own kilos
 * rounded once, as its bar says them, so the rows of a list add up to it. Each is rounded down, and
 * the kilos left go one each to the tables with the largest rest.
 */
export function tablesKgOf(made: SteelMade): number[] {
  const kg = made.rows.map((row) => tableKgOf(made, row));
  const whole = kg.map(Math.floor);
  const sum = (list: readonly number[]) => list.reduce((total, one) => total + one, 0);
  const left = Math.round(sum(kg)) - sum(whole);
  const rests = kg.map((one, i) => ({ i, rest: one - Math.floor(one) }));
  for (const { i } of rests.sort((a, b) => b.rest - a.rest).slice(0, left))
    whole[i] = (whole[i] ?? 0) + 1;
  return whole;
}

/** The rail pieces of a table that lies on its roof; 0 for a table on legs. */
export function tableRailsOf(made: SteelMade, row: SteelRowMade): number {
  let rails = 0;
  for (let i = row.bars[0]; i < row.bars[1]; i++) {
    if (LYING_RAILS.has(made.bars.kind[i] as number)) rails += 1;
  }
  return rails;
}

/** A made steel and the frames it was made on. */
export interface SteelMadeOn {
  readonly made: SteelMade;
  readonly frames: readonly SteelFrame[];
}

/** A leg line this near where it stands stands there: the maker places the same lines the same. */
const LINE_NEAR_M = 0.001;

/** A frame's make, its id and the legs apart at most a person set aside. */
const makeOf = (frame: SteelFrame) => ({ ...frame, id: null, spanM: null });

/**
 * Two steels' tables are one, table by table: each on the same rows, on a frame of the same make, with
 * as many legs, each where it stands, and the same kilos to the kilo — a spacing set that moves no leg
 * on any table changes nothing. Never by the totals: one table's legs moved apart and another's closer
 * can leave them as they were.
 */
export function steelTablesSame(a: SteelMadeOn, b: SteelMadeOn): boolean {
  if (a.made.rows.length !== b.made.rows.length) return false;
  const framesA = new Map(a.frames.map((frame) => [frame.id, frame]));
  const framesB = new Map(b.frames.map((frame) => [frame.id, frame]));
  const stands = new Map(b.made.rows.map((table) => [table.rows.join(' '), table]));
  return a.made.rows.every((table) => {
    const was = stands.get(table.rows.join(' '));
    const frame = framesA.get(table.frame);
    const wasFrame = was === undefined ? undefined : framesB.get(was.frame);
    return (
      was !== undefined &&
      frame !== undefined &&
      wasFrame !== undefined &&
      table.legs === was.legs &&
      table.lines.length === was.lines.length &&
      table.lines.every((at, i) => Math.abs(at - (was.lines[i] ?? Number.NaN)) < LINE_NEAR_M) &&
      Math.abs(tableKgOf(a.made, table) - tableKgOf(b.made, was)) < 0.5 &&
      sameContent(makeOf(frame), makeOf(wasFrame))
    );
  });
}
