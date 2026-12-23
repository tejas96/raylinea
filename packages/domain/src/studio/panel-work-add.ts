import { equatorBearing } from './compass';
import { type GroundPoint, savedPoint } from './ground';
import { wayOf } from './panel-cross-ways';
import { rowsCheckOf } from './panel-faults';
import { houseTurnOf, lowOf } from './panel-holds';
import { tiltOf } from './panel-lay';
import type { RowDraft } from './panel-layout';
import { meetsShape } from './panel-quads';
import { startHoldOf } from './panel-room';
import { panelSizeOf, rowCorners, rowLayOf } from './panel-rows';
import { SETTLED_NEARER_M } from './panel-settle';
import { type RowSurface, rowSurfaceOf } from './panel-stand';
import { roundRows } from './panel-stays';
import { shadesSunThing } from './panel-sun-side';
import { winterShadeAmong } from './panel-winter-clear';
import { keepsWinterGap, winterThrowsOf } from './panel-winter-gap';
import { handRoundOf, rowPulledAt } from './panel-work-hand';
import { placesInLine } from './panel-work-lines';
import type { HandDesign } from './panel-work-ready';
import type { PanelKind, PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import { roofSceneOf } from './roof-scene-build';
import { roofsWorked } from './roof-worked';

/**
 * One panel or a block of them where a person taps: as the rows beside it stand, else
 * as the roof holds its panels, and in the free place nearest to the tap: one that keeps the winter gap to
 * each row — a person's own way where the rows stand closer — and to a thing that needs the sun, in line
 * with the rows beside it. It asks no map, so it still works where a layout could not be had.
 */

export interface AddAsk {
  readonly on: string;
  readonly at: GroundPoint;
  readonly kind: PanelKind;
  readonly way: PanelRow['way'];
  readonly across: number;
  readonly up: number;
}

/** A line of another row this near pulls it, as one under a hand is. */
const PULL_M = 0.6;
/** How far from the tap a free place is looked for, and in which steps, in metres. */
const ROUND_M = 2;
const STEP_M = 0.2;
const ADDED = 'added';

/** The steps round the tap, the nearest first. */
const STEPS: readonly GroundPoint[] = (() => {
  const most = Math.round(ROUND_M / STEP_M);
  const line = Array.from({ length: 2 * most + 1 }, (_, i) => (i - most) * STEP_M);
  const far = ({ east, north }: GroundPoint) => Math.hypot(east, north);
  return line
    .flatMap((east) => line.map((north) => ({ east, north })))
    .filter((step) => far(step) <= ROUND_M + 1e-9)
    .sort((a, b) => far(a) - far(b));
})();

type Manner = Pick<PanelRow, 'turnDeg' | 'tilt' | 'low' | 'gap' | 'hold'>;

/** How the row nearest to a place stands, of those on the same surface; `null` with none. */
function asBeside(rows: readonly PanelRow[], at: GroundPoint): Manner | null {
  const far = (row: PanelRow) => Math.hypot(row.at.east - at.east, row.at.north - at.north);
  const [near] = [...rows].sort((a, b) => far(a) - far(b));
  if (near === undefined) return null;
  const { turnDeg, tilt, low, gap, hold } = near;
  return { turnDeg, tilt, low, gap, hold };
}

/** How the roof holds a row of its own; `null` where it takes no panel. */
function asRoof(design: HandDesign, on: string, { side, ground }: RowSurface): Manner | null {
  const { document, panel, place } = design;
  const sloped = side !== null;
  const roof = document.roofs.find(({ id }) => id === on);
  const hold = startHoldOf(document, on, sloped);
  if (roof === undefined || hold === null) return null;
  const flatOn = hold === 'flat_on';
  const start = { setBy: 'system' as const };
  return {
    turnDeg: sloped ? ground.downDeg : houseTurnOf(roof.corners, equatorBearing(place.latitude)),
    tilt: { degrees: tiltOf({ flatOn, lie: 'house', facts: panel }), ...start },
    low: { metres: lowOf(hold, panel), ...start },
    gap: { metres: panel.gapM, ...start },
    hold,
  };
}

export function rowAddedNear(design: HandDesign, ask: AddAsk): RowDraft | null {
  const { facts, panel, place } = design;
  const before = panelsOf(design.document);
  const known = before.kinds.some(({ id }) => id === ask.kind.id);
  const document = known
    ? design.document
    : { ...design.document, panels: { ...before, kinds: [...before.kinds, ask.kind] } };
  const index = document.roofs.findIndex(({ id }) => id === ask.on);
  const size = panelSizeOf(ask.kind.spec, ask.way);
  if (index < 0 || size === null) return null;
  const scene = roofSceneOf(document, facts, roofsWorked(document, facts, place.latitude));
  const surface = rowSurfaceOf(scene, index, ask.at);
  const { ground, side } = surface;
  const beside = before.rows.filter(
    (row) => row.on === ask.on && rowSurfaceOf(scene, index, row.at).side === side,
  );
  const manner = asBeside(beside, ask.at) ?? asRoof(design, ask.on, surface);
  if (manner === null) return null;
  const { across, up, way } = ask;
  const row: PanelRow = {
    ...{ ...manner, id: ADDED, on: ask.on, kind: ask.kind.id, form: 'row', across, up, way },
    ...{ out: [], at: savedPoint(ask.at), setBy: 'person' },
  };
  const check = rowsCheckOf({ document, facts, panel, scene }, new Set([ADDED]), SETTLED_NEARER_M);
  const lay = rowLayOf(row, size, ground);
  const { kinds, setups } = panelsOf(document);
  const wayM = wayOf(document, panel);
  const keepsGap = keepsWinterGap(setups.find(({ on }) => on === ask.on) ?? {});
  // On a slope the panels lie in one plane: none shades the next.
  const level = side === null ? beside : [];
  const winter = winterShadeAmong(
    winterThrowsOf(place, panel, design.year)(row.turnDeg),
    keepsGap ? level : [],
    kinds,
  );
  // Rows a person has closer still leave a way between them.
  const ways = roundRows(keepsGap ? [] : level, kinds, ground, wayM, panel.gapM);
  const onSunSide = side === null ? shadesSunThing({ ...design, document })(row, lay) : () => false;
  const fits = (at: GroundPoint) => {
    const there = { ...row, at };
    const corners = rowCorners(there, lay);
    if (winter.meets(there, lay) || ways.some(({ ring }) => meetsShape(corners, ring)))
      return false;
    return !onSunSide(at) && check([there]).length === 0;
  };
  const groundUnder = () => ground;
  const round = handRoundOf({ document, facts, groundUnder, wayM, beside: new Set() }, row);
  const pulled = round === null ? ask.at : rowPulledAt(round, ask.at, PULL_M).at;
  const steps = STEPS.map(({ east, north }) =>
    savedPoint({ east: ask.at.east + east, north: ask.at.north + north }),
  );
  const first = [pulled, ...steps].find(fits);
  if (first === undefined) return null;
  const { id: _none, ...draft } = row;
  const lines = placesInLine({ ...draft, at: first }, lay, { rows: beside, kinds, ground });
  const [inLine] = lines.flatMap((line) => line.find(fits) ?? []);
  return { ...draft, at: inLine ?? first };
}
