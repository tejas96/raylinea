import { CABLE_OFF_M, type CableNet, nearestTop } from './cable-net';
import { type CableSurfaces, raised } from './cable-surfaces';
import type { CablePiece, CableWay } from './cables';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { joinedByLeads } from './own-leads';
import { PANEL_THICK_M, rowModelOf } from './panel-model';
import type { PanelLeg, RowModel } from './panel-row-model';
import { panelSizeOf, rowLayOf } from './panel-rows';
import { rowSurfaceOf } from './panel-stand';
import { roofPlaceOf } from './roof-kind';
import type { ModelPoint, RoofScene } from './roof-scene';
import type { PanelAt } from './wiring-runs';

/**
 * The cable under the panels (`T-M05-006`): from a panel's back along the frame to a leg, and down it to
 * the roof. Panels that lie on the roof let it down where they are.
 */

/** A row with the ways off it. */
export interface CableRow {
  readonly model: RowModel;
  readonly spots: ReadonlyMap<number, ModelPoint>;
  readonly sides: ReadonlyMap<number, number>;
  /** The legs under each of its sides: a tent has two, and a cable goes down on its own. */
  readonly legs: readonly (readonly RowLeg[])[];
  /** Where a panel of it that lies on its roof lets a cable down. */
  readonly roof: number;
  /** From one of its places to the next. */
  readonly pitchM: number;
}

interface RowLeg {
  readonly leg: PanelLeg;
  /** The point of the roof its cable comes to; -1 where none is near. */
  readonly node: number;
}

/** The legs of a row as the Structure step made them, by the row's id. */
export type CableLegs = ReadonlyMap<string, readonly PanelLeg[]>;

/** A cable hangs this far under a panel's frame. */
const UNDER_PANEL_M = 0.03;

/** The rows of a design with their legs joined to the net, each worked out when it is first asked for. */
export function cableRowsOf(
  document: StudioDocument,
  scene: RoofScene,
  net: CableNet,
  steel: CableLegs,
): (id: string) => CableRow | null {
  const rows = new Map((document.panels?.rows ?? []).map((row) => [row.id, row]));
  const kinds = new Map((document.panels?.kinds ?? []).map(({ id, spec }) => [id, spec]));
  const held = new Map<string, CableRow | null>();
  const made = (id: string): CableRow | null => {
    const row = rows.get(id);
    const spec = kinds.get(row?.kind ?? '');
    const size = row === undefined || spec === undefined ? null : panelSizeOf(spec, row.way);
    if (row === undefined || size === null) return null;
    const roof = roofPlaceOf(document, row.on);
    const surface = rowSurfaceOf(scene, roof, row.at);
    const lay = rowLayOf(row, size, surface.ground);
    const model = rowModelOf(row, lay, surface);
    const legs = (steel.get(id) ?? model.legs)
      .map((leg) => ({ leg, node: nearestTop(net, roof, leg) ?? -1 }))
      .filter(({ node }) => node >= 0);
    return {
      ...{ model, roof, pitchM: lay.size.alongM + lay.gapM },
      legs: legsBySide(model, legs),
      spots: new Map(model.panels.map(({ cell, at }) => [cell, at])),
      sides: new Map(model.panels.map(({ cell, side }) => [cell, side])),
    };
  };
  return (id) => {
    const kept = held.get(id);
    if (kept !== undefined) return kept;
    const row = made(id);
    held.set(id, row);
    return row;
  };
}

/** A leg this far past a tent's top line still stands under it. */
const AT_TOP_M = 0.1;

/** The legs under each side of a row: a tent's top line parts them. A side with none may use them all. */
function legsBySide(
  { sides, panels }: RowModel,
  legs: readonly RowLeg[],
): readonly (readonly RowLeg[])[] {
  return sides.map(({ up }, nth) => {
    const upTo = (at: GroundPoint) => at.east * up.east + at.north * up.north;
    const own = panels.filter(({ side }) => side === nth).map(({ at }) => upTo(at));
    const other = panels.filter(({ side }) => side !== nth).map(({ at }) => upTo(at));
    if (own.length === 0 || other.length === 0) return legs;
    const top = (Math.max(...own) + Math.min(...other)) / 2;
    const under = legs.filter(({ leg }) => upTo(leg) <= top + AT_TOP_M);
    return under.length === 0 ? legs : under;
  });
}

type Way3 = Pick<ModelPoint, 'east' | 'north' | 'up'>;
const inner = (a: Way3, b: Way3): number => a.east * b.east + a.north * b.north + a.up * b.up;
const moved = (at: ModelPoint, way: Way3, by: number): ModelPoint => ({
  east: at.east + way.east * by,
  north: at.north + way.north * by,
  up: at.up + way.up * by,
});
const turned = (way: Way3): ModelPoint => ({ east: -way.east, north: -way.north, up: -way.up });

/** The back of a panel, where its cable begins, with its row's ways there. */
function backOf(row: CableRow, cell: number) {
  const at = row.spots.get(cell);
  const ways = row.model.sides[row.sides.get(cell) ?? 0];
  if (at === undefined || ways === undefined) return null;
  return { ...ways, at: moved(at, ways.normal, -(PANEL_THICK_M + UNDER_PANEL_M)) };
}

/** A way off a panel to a point of the net, and what it costs to there. */
export interface PanelDown {
  readonly way: CableWay;
  readonly node: number;
}

const LEG_BESIDE_M = 0.04;

function downLeg(back: NonNullable<ReturnType<typeof backOf>>, leg: PanelLeg): CableWay {
  const { at, along, up, normal } = back;
  const head = { east: leg.east - at.east, north: leg.north - at.north, up: leg.headM - at.up };
  const [a, b] = [inner(head, along), inner(head, up)];
  const under = moved(moved(at, up, b), along, a + (a > 0 ? -LEG_BESIDE_M : LEG_BESIDE_M));
  const flat = turned(normal);
  const pieces: CablePiece[] = [
    { to: moved(at, up, b), flat },
    { to: under, flat },
    { to: raised(under, leg.footM + CABLE_OFF_M), flat: { ...along, up: 0 } },
  ];
  return { from: at, pieces };
}

/** The best way off a panel for a cable that goes on as `farOf` counts it. */
export function panelDown(
  net: CableNet,
  surfaces: CableSurfaces,
  row: CableRow,
  { cell }: PanelAt,
  farOf: (node: number) => number,
): PanelDown | null {
  const back = backOf(row, cell);
  if (back === null) return null;
  const legs = row.legs[row.sides.get(cell) ?? 0] ?? [];
  if (legs.length === 0) {
    const node = nearestTop(net, row.roof, back.at);
    const floor = surfaces.floors.find(({ roof }) => roof === row.roof);
    if (node === null || floor === undefined || !Number.isFinite(farOf(node))) return null;
    const under = raised(back.at, floor.upAt(back.at) + CABLE_OFF_M);
    return { node, way: { from: back.at, pieces: [{ to: under, flat: back.up }] } };
  }
  let best: { leg: PanelLeg; node: number; cost: number } | null = null;
  for (const { leg, node } of legs) {
    const { along, up, at } = back;
    const head = { east: leg.east - at.east, north: leg.north - at.north, up: leg.headM - at.up };
    const cost = Math.abs(inner(head, along)) + Math.abs(inner(head, up)) + leg.headM - leg.footM;
    const all = cost + farOf(node);
    if (Number.isFinite(all) && (best === null || all < best.cost)) best = { leg, node, cost: all };
  }
  return best === null ? null : { node: best.node, way: downLeg(back, best.leg) };
}

/** Whether two panels of a row are joined by their own leads; one that is not there is joined by none. */
export function leadsJoin(row: CableRow | null, from: number, to: number): boolean {
  if (row === null) return false;
  const [a, b] = [row.spots.get(from), row.spots.get(to)];
  const along = row.model.sides[row.sides.get(from) ?? 0]?.along;
  if (a === undefined || b === undefined || along === undefined) return false;
  return joinedByLeads(a, b, { along, pitchM: row.pitchM });
}

/**
 * From one panel to another of the same row: to the rail that its legs hold up, along it, and up to the
 * other; straight where they lie on the roof, or stand on two sides of a tent.
 */
export function alongRow(row: CableRow, from: number, to: number): CableWay | null {
  const [a, b] = [backOf(row, from), backOf(row, to)];
  if (a === null || b === null) return null;
  const flat = turned(a.normal);
  const straight: CableWay = { from: a.at, pieces: [{ to: b.at, flat }] };
  const side = row.sides.get(from) ?? 0;
  if ((row.sides.get(to) ?? 0) !== side) return straight;
  const upOf = ({ at, up }: typeof a, { leg }: RowLeg) =>
    inner({ east: leg.east - at.east, north: leg.north - at.north, up: leg.headM - at.up }, up);
  const best = nearestRail((row.legs[side] ?? []).map((leg) => [upOf(a, leg), upOf(b, leg)]));
  if (best === null) return straight;
  const [down, back] = best;
  return {
    from: a.at,
    pieces: [
      { to: moved(a.at, a.up, down), flat },
      { to: moved(b.at, b.up, back), flat },
      { to: b.at, flat },
    ],
  };
}

/** How far each of two panels is from a rail, up its tilt: of the nearest rail to both. */
const nearestRail = (
  rails: readonly (readonly [number, number])[],
): readonly [number, number] | null =>
  rails.reduce<readonly [number, number] | null>((best, rail) => {
    const far = ([a, b]: readonly [number, number]) => Math.abs(a) + Math.abs(b);
    return best === null || far(rail) < far(best) ? rail : best;
  }, null);
