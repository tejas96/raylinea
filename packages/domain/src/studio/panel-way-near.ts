import type { Roof } from './document';
import { boxHolds, type GroundBox, type GroundPoint, ringBox } from './ground';
import type { Quad } from './panel-quads';
import type { RoomInput } from './panel-room-blocks';
import { panelSizeOf, rowLayOf } from './panel-rows';
import { panelWayOf, type WayRead } from './panel-way';
import { waysOnto } from './panel-way-edges';
import {
  besidePanel,
  besideServed,
  cellsWalked,
  floorFor,
  PANEL_REACH_M,
  START_REACH_M,
  servedOn,
  startsOf,
  type WayFloor,
} from './panel-way-floor';
import { areaOf, besideOf, isWide, openAt, panelOn, type WayGrid } from './panel-way-grid';
import type { PanelKind, PanelRow } from './panels';

/**
 * Whether panels put beside the rows that stand close off what a person can reach now. On a
 * wide roof that is read on the ground round them alone: where every way through it still joins the same
 * ways, nothing past it has changed.
 */

/** The panels that stand on a flat roof, and where people walk beside them. */
export interface StandingOn {
  readonly input: RoomInput;
  readonly roof: number;
  /** The rows a person walks beside. */
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
  /** The way a layout keeps to each thing people serve: it stays as wide; absent, a person's own width is asked. */
  readonly thingWayM?: number;
}

/** The ground first read past the new panels, in metres. */
const NEAR_M = 8;
/** Read past a way across, so the way round the end of a row lies in it. */
const PAST_WAY_M = 5;

const roofBoxOf = ({ input, roof }: StandingOn): GroundBox =>
  ringBox((input.document.roofs[roof] as Roof).corners);

/** The rows that may stand in a piece of ground. */
export function rowsInPart(
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
  part: GroundBox,
): readonly PanelRow[] {
  return rows.filter((row) => {
    const spec = kinds.find(({ id }) => id === row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    if (size === null) return false;
    const { wideM, deepM } = rowLayOf(row, size);
    const { west, east, south, north } = ringBox([row.at], Math.hypot(wideM, deepM) / 2);
    return west < part.east && east > part.west && south < part.north && north > part.south;
  });
}

/** The squares on the rim of a piece of ground: a person goes on from there to the rest of the roof. */
function rimOf({ cols, rows }: WayGrid): number[] {
  const across = Array.from({ length: cols }, (_, c) => [c, (rows - 1) * cols + c]);
  const up = Array.from({ length: rows }, (_, r) => [r * cols, r * cols + cols - 1]);
  return [...across, ...up].flat();
}

const NO_PART = -1;

/** Each square a person gets to from some others, by the first of them it is joined to; −1 for the rest. */
function partsFrom(grid: WayGrid, from: readonly number[], stands: (panel: number) => boolean) {
  const part = new Int32Array(grid.shut.length).fill(NO_PART);
  for (const start of from) {
    if (part[start] !== NO_PART || !openAt(grid, start, stands)) continue;
    part[start] = start;
    const next = [start];
    for (let i = next.pop(); i !== undefined; i = next.pop()) {
      for (const beside of besideOf(grid, i)) {
        if (part[beside] !== NO_PART || !openAt(grid, beside, stands)) continue;
        part[beside] = start;
        next.push(beside);
      }
    }
  }
  return part;
}

const reachedIn = (part: Int32Array) => (goal: readonly number[]) =>
  goal.some((square) => part[square] !== NO_PART);

/** Whether the ways out of a piece of ground that were joined still are. */
function stillJoined(outs: readonly number[], was: Int32Array, is: Int32Array): boolean {
  const now = new Map<number, number>();
  return outs.every((out) => {
    const before = was[out] as number;
    if (before === NO_PART) return true;
    const then = now.get(before) ?? (is[out] as number);
    now.set(before, then);
    return then !== NO_PART && is[out] === then;
  });
}

/** What a person steps onto in a piece of ground, its rim and near it left to the rim's own squares. */
function startsIn(on: StandingOn, floor: WayFloor, part: GroundBox, old: number) {
  const inside = (at: GroundPoint) => boxHolds(part, ringBox([at], START_REACH_M));
  const places = waysOnto(on.input, on.roof).filter(({ at }) => inside(at));
  return startsOf(floor, places, (panel) => panel < old);
}

/**
 * Whether everything in a piece of ground, and every way through it, is reached as before with the new
 * panels there, and each of those too; `wideM`: on a way so wide, to the things people serve alone.
 */
function staysIn(
  on: StandingOn,
  added: readonly Quad[],
  part: GroundBox,
  wideM: number | null,
): boolean {
  const { input, roof } = on;
  const wayM = wideM ?? input.panel.personM;
  const floor = floorFor(input, roof, wayM, part);
  const served = servedOn(input, input.document.roofs[roof] as Roof)
    .map((object) => besideServed(floor, object, wayM))
    .filter((goal) => goal.length > 0);
  if (wideM !== null && served.length === 0) return true;
  const { grid, halfM } = floor;
  const old = cellsWalked(
    rowsInPart(on.rows, on.kinds, ringBox(corners(part), PANEL_REACH_M)),
    on.kinds,
  ).map(({ quad }) => quad);
  [...old, ...added].forEach((quad, i) => {
    panelOn(grid, i, quad, halfM);
  });
  const outs = [...rimOf(grid), ...startsIn(on, floor, part, old.length)];
  const was = partsFrom(grid, outs, (panel) => panel < old.length);
  const is = partsFrom(grid, outs, () => true);
  if (!stillJoined(outs, was, is)) return false;
  const [before, now] = [reachedIn(was), reachedIn(is)];
  const stays = (goal: readonly number[]) => !before(goal) || now(goal);
  if (!served.every(stays)) return false;
  return (
    wideM !== null ||
    (old.every((quad) => stays(besidePanel(floor, quad))) &&
      added.every((quad) => now(besidePanel(floor, quad))))
  );
}

const corners = ({ west, east, south, north }: GroundBox): readonly GroundPoint[] => [
  { east: west, north: south },
  { east, north },
];

/** A roof over this, in square metres, is never walked whole for a panel or two: it takes a person's time. */
const WHOLE_MOST_M2 = 10_000;

/** The whole roof walked as it stands, when it is first asked for. */
function walkedNow({ input, roof, rows, kinds }: StandingOn) {
  let now: { readonly old: readonly Quad[]; readonly way: WayRead } | null = null;
  return () => {
    if (now === null) {
      const old = cellsWalked(rows, kinds).map(({ quad }) => quad);
      now = { old, way: panelWayOf({ ...input, roof, panels: old }, 0) };
    }
    return now;
  };
}

/**
 * Asked of new panels on a wide roof: whether they close nothing off, read on the ground round them;
 * `false` too where that ground does not say it, and on a roof read whole as soon. A person must get to
 * each of their places now: floor the rows had closed off before joins nothing.
 */
export function stayingNear(
  on: StandingOn,
  now = walkedNow(on),
): (added: readonly Quad[]) => boolean {
  const whole = roofBoxOf(on);
  const { thingWayM } = on;
  const gotTo = (quad: Quad) => {
    const { grid, seen } = now().way.walked;
    return besidePanel({ grid, halfM: 0 }, quad).some((square) => seen[square] === 1);
  };
  return (added) => {
    if (!isWide(whole) || added.length === 0) return false;
    const round = added.flat();
    const stays = [NEAR_M, on.input.panel.crossWayM.along + PAST_WAY_M].some((metres) => {
      const part = ringBox(round, metres);
      return (
        !boxHolds(part, whole) &&
        staysIn(on, added, part, null) &&
        (thingWayM === undefined || staysIn(on, added, part, thingWayM))
      );
    });
    return stays && (areaOf(whole) > WHOLE_MOST_M2 || added.every(gotTo));
  };
}

/** Asked of one panel after another: whether it closes nothing off that a person can reach now. */
export function closesNothing(on: StandingOn): (quad: Quad) => boolean {
  const { input, roof } = on;
  const now = walkedNow(on);
  const near = stayingNear(on, now);
  return (quad) => {
    if (near([quad])) return true;
    if (areaOf(roofBoxOf(on)) > WHOLE_MOST_M2) return false;
    const { old, way } = now();
    const then = panelWayOf({ ...input, roof, panels: [...old, quad] }, 0);
    return (
      then.shut.every((i) => way.shut.includes(i)) &&
      then.shutThings.every((id) => way.shutThings.includes(id))
    );
  };
}
