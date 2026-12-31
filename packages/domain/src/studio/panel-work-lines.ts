import type { StudioDocument } from './document';
import { endsApartOf } from './frame-ends';
import { type GroundPoint, savedPoint } from './ground';
import { alongOf, backOf, type FillFrame, fillFrame, groundAt } from './panel-fill-ground';
import { rowIsOwn } from './panel-kept';
import type { RowDraft } from './panel-layout';
import { panelSizeOf, type RowGround, type RowLay, rowLayOf } from './panel-rows';
import { savedRound } from './panel-settle';
import type { PanelKind, PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import { type RoofFacts, roofSloped } from './roof-levels';

/** Rows of one roof one behind the other: how far each stands from the next, and moved to a gap. */

export interface RowInLine {
  readonly row: PanelRow;
  /** Its ends along the rows, and its front and back edges. */
  readonly from: number;
  readonly to: number;
  readonly front: number;
  readonly deepM: number;
}

const HALF_TURN = 180;
const FULL_TURN = 360;
/** Rows within this of one line run side by side. */
const SAME_LINE_DEG = 2;
/** Rows that pass each other by less than this do not stand one behind the other, in metres. */
const PASS_M = 0.1;
/** A move shorter than this is none, in metres. */
export const MOVED_M = 0.005;
export const sameLine = (a: number, b: number): boolean => {
  const apart = Math.abs(a - b) % HALF_TURN;
  return Math.min(apart, HALF_TURN - apart) <= SAME_LINE_DEG;
};
/** Whether two rows look the same way. */
export const sameTurn = (a: number, b: number): boolean => {
  const apart = Math.abs(a - b) % FULL_TURN;
  return Math.min(apart, FULL_TURN - apart) <= SAME_LINE_DEG;
};

/** Whether two rows stand one behind the other: they pass each other along their lines. */
export const passes = (a: RowInLine, b: RowInLine): boolean =>
  Math.min(a.to, b.to) - Math.max(a.from, b.from) > PASS_M;

/**
 * How far each row moves back where the `stays`-th one stays: those behind it back, those before it on,
 * until each stands at least `gapM` from the one before it — or exactly that.
 */
export function movesFrom(
  rows: readonly RowInLine[],
  stays: number,
  gapM: number,
  exact: boolean,
): readonly number[] {
  const at = rows.map(({ front }) => front);
  const reach = (i: number, others: readonly number[], placeOf: (j: number) => number) => {
    const row = rows[i] as RowInLine;
    return others.filter((j) => passes(row, rows[j] as RowInLine)).map(placeOf);
  };
  for (let i = stays + 1; i < rows.length; i++) {
    const before = Array.from({ length: i }, (_, j) => j);
    const places = reach(i, before, (j) => (at[j] as number) + (rows[j] as RowInLine).deepM + gapM);
    if (places.length === 0) continue;
    at[i] = Math.max(...places, ...(exact ? [] : [at[i] as number]));
  }
  for (let i = stays - 1; i >= 0; i--) {
    const behind = Array.from({ length: rows.length - i - 1 }, (_, j) => i + 1 + j);
    const { deepM } = rows[i] as RowInLine;
    const places = reach(i, behind, (j) => (at[j] as number) - deepM - gapM);
    if (places.length === 0) continue;
    at[i] = Math.min(...places, ...(exact ? [] : [at[i] as number]));
  }
  return at.map((front, i) => front - (rows[i] as RowInLine).front);
}

/** The rows on their own axes, the front one first; one whose panel has no size is left out. */
export const rowsInLine = (
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
  frame: FillFrame,
): readonly RowInLine[] =>
  rows
    .flatMap((row): RowInLine[] => {
      const spec = kinds.find((kind) => kind.id === row.kind)?.spec;
      const size = spec === undefined ? null : panelSizeOf(spec, row.way);
      if (size === null) return [];
      const { wideM, deepM } = rowLayOf(row, size);
      const [u, v] = [alongOf(frame, row.at), backOf(frame, row.at)];
      return [{ row, from: u - wideM / 2, to: u + wideM / 2, front: v - deepM / 2, deepM }];
    })
    .sort((a, b) => a.front - b.front);

/** Rows this much nearer than a way is wide keep it still: they are saved to the centimetre. */
export const WAY_SLACK_M = 0.02;

/**
 * Whether the rows that stand as they were laid keep a way this wide from one to the next, on the flat roofs:
 * the design keeps no width for them, so it is read from where they stand. Rows that touch are one table.
 */
export function rowsKeepWay(document: StudioDocument, facts: RoofFacts, wayM: number): boolean {
  const { rows, kinds } = panelsOf(document);
  const flat = new Set(
    document.roofs.filter((roof) => !roofSloped(roof, facts)).map(({ id }) => id),
  );
  const lines = new Map<string, PanelRow[]>();
  for (const row of rows) {
    if (!flat.has(row.on) || rowIsOwn(row)) continue;
    const line = `${row.on}:${row.turnDeg}`;
    lines.set(line, [...(lines.get(line) ?? []), row]);
  }
  return [...lines.values()].every((line) => {
    const lined = rowsInLine(line, kinds, fillFrame(line[0]?.turnDeg ?? 0));
    return lined.every((ahead, i) =>
      lined.slice(i + 1).every((behind) => {
        const gapM = behind.front - ahead.front - ahead.deepM;
        const touches = gapM <= ahead.row.gap.metres + WAY_SLACK_M;
        return touches || gapM >= wayM - WAY_SLACK_M || !passes(ahead, behind);
      }),
    );
  });
}

/** The rows each moved back by its own step: a person's, where it moved. */
export const rowsShifted = (
  rows: readonly RowInLine[],
  by: readonly number[],
  { back }: FillFrame,
): readonly PanelRow[] =>
  rows.map(({ row }, i) => {
    const step = by[i] as number;
    if (Math.abs(step) <= MOVED_M) return row;
    const at = { east: row.at.east + back.east * step, north: row.at.north + back.north * step };
    return { ...row, at: savedPoint(at), setBy: 'person' };
  });

/** A row whose end is this near along another's line stands beside it, in metres. */
const BESIDE_M = 3;
/** How far along that line a free place is looked for, and in which steps, in metres. */
const ALONG_M = 1.2;
const ALONG_STEP_M = 0.1;
/** Two tables measure the same within this, in metres. */
const SAME_SIZE_M = 0.01;

/** What a row put down is lined up with: the rows of its roof, and the ground it stands on. */
export interface LinedWith {
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  readonly ground: RowGround;
}

/**
 * The places that bring a row put down in line with the rows of its own size it stands beside, its low
 * edge on the line of theirs: for each of those rows, the nearest place first. None where it stands in
 * line already.
 */
export function placesInLine(
  row: RowDraft,
  lay: RowLay,
  { rows, kinds, ground }: LinedWith,
): readonly (readonly GroundPoint[])[] {
  const frame = fillFrame(row.turnDeg);
  const [u, v] = [alongOf(frame, row.at), backOf(frame, row.at)];
  const beside = rows.flatMap((other) => {
    if (other.form !== row.form || !sameTurn(other.turnDeg, row.turnDeg)) return [];
    const off = backOf(frame, other.at) - v;
    const spec = kinds.find((kind) => kind.id === other.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, other.way);
    if (Math.abs(off) > lay.deepM / 2 || size === null) return [];
    const its = rowLayOf(other, size, ground);
    const alike =
      Math.abs(its.deepM - lay.deepM) < SAME_SIZE_M &&
      Math.abs(its.size.alongM - lay.size.alongM) < SAME_SIZE_M;
    const along = alongOf(frame, other.at) - u;
    const apart = Math.abs(along) - (its.wideM + lay.wideM) / 2;
    if (!alike || apart > BESIDE_M) return [];
    // Against its end, with the room two frame ends need.
    return [{ off, touch: Math.sign(along) * (apart - endsApartOf(row.gap.metres)) }];
  });
  if (beside.some(({ off }) => Math.abs(off) < SAME_SIZE_M)) return [];
  const steps = Math.round(ALONG_M / ALONG_STEP_M);
  const evenly = Array.from({ length: 2 * steps + 1 }, (_, i) => (i - steps) * ALONG_STEP_M);
  return beside
    .sort((a, b) => Math.abs(a.off) - Math.abs(b.off))
    .map(({ off, touch }) =>
      [...evenly, ...(Math.abs(touch) <= ALONG_M ? [touch] : [])]
        .sort((a, b) => Math.abs(a) - Math.abs(b))
        .flatMap((step) => {
          const at = groundAt(frame, u + step, v + off);
          // Against that end the save may bring it too near: then the next centimetre.
          return step === touch ? savedRound(at) : [savedPoint(at)];
        }),
    );
}
