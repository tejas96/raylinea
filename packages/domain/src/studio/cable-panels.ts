import { CABLE_OFF_M, type CableNet, nearestTop } from './cable-net';
import { type CableSurfaces, raised } from './cable-surfaces';
import type { CablePiece, CableWay } from './cables';
import type { StudioDocument } from './document';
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
  readonly legs: readonly RowLeg[];
  /** Where a panel of it that lies on its roof lets a cable down. */
  readonly roof: number;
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
    const model = rowModelOf(row, rowLayOf(row, size, surface.ground), surface);
    const legs = (steel.get(id) ?? model.legs).map((leg) => ({
      leg,
      node: nearestTop(net, roof, leg) ?? -1,
    }));
    return {
      model,
      roof,
      legs: legs.filter(({ node }) => node >= 0),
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
  if (row.legs.length === 0) {
    const node = nearestTop(net, row.roof, back.at);
    const floor = surfaces.floors.find(({ roof }) => roof === row.roof);
    if (node === null || floor === undefined || !Number.isFinite(farOf(node))) return null;
    const under = raised(back.at, floor.upAt(back.at) + CABLE_OFF_M);
    return { node, way: { from: back.at, pieces: [{ to: under, flat: back.up }] } };
  }
  let best: { leg: PanelLeg; node: number; cost: number } | null = null;
  for (const { leg, node } of row.legs) {
    const { along, up, at, normal } = back;
    const head = { east: leg.east - at.east, north: leg.north - at.north, up: leg.headM - at.up };
    // A leg of a tent's other side: no way to it under these panels.
    if (Math.abs(inner(head, normal)) > OFF_PLANE_M) continue;
    const cost = Math.abs(inner(head, along)) + Math.abs(inner(head, up)) + leg.headM - leg.footM;
    const all = cost + farOf(node);
    if (Number.isFinite(all) && (best === null || all < best.cost)) best = { leg, node, cost: all };
  }
  return best === null ? null : { node: best.node, way: downLeg(back, best.leg) };
}

const OFF_PLANE_M = 0.4;

/** From one panel to another of the same row: straight along its frame. */
export function alongRow(row: CableRow, from: number, to: number): CableWay | null {
  const [a, b] = [backOf(row, from), backOf(row, to)];
  return a === null || b === null
    ? null
    : { from: a.at, pieces: [{ to: b.at, flat: turned(a.normal) }] };
}
