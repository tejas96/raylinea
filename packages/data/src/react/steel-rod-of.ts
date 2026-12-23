import {
  type GroundPoint,
  PANEL_ROD_LEAST_M,
  PANEL_ROD_MAX_M,
  type PanelRow,
  panelSizeOf,
  rodRoomOf,
  rowLayOf,
  type StructureFoot,
  type StudioDocument,
} from '@raylinea/domain';
import { steelLengthIn } from './steel-length-typing';
import type { SteelRodActs } from './steel-rod-view';

/**
 * A lightning rod as the Structure step shows it: the Panels step's
 * rod, on its own foot beside the row, never on the frame; its height and how far it stands from the
 * nearest row's footprint.
 */

/**
 * A point in a row's own measure, seen from above: how far it stands along the row and across it from
 * the row's middle, and the row's width and depth; `null` without the panel's size.
 */
export function inRowOf(document: StudioDocument, row: PanelRow, at: GroundPoint) {
  const spec = document.panels?.kinds.find((kind) => kind.id === row.kind)?.spec;
  const size = spec === undefined ? null : panelSizeOf(spec, row.way);
  if (size === null) return null;
  const lay = rowLayOf(row, size);
  const along = lay.sides[0]?.along ?? { east: 1, north: 0 };
  const flat = Math.hypot(along.east, along.north) || 1;
  const u = { east: along.east / flat, north: along.north / flat };
  const off = { east: at.east - row.at.east, north: at.north - row.at.north };
  return {
    x: Math.abs(off.east * u.east + off.north * u.north),
    y: Math.abs(off.east * -u.north + off.north * u.east),
    wideM: lay.wideM,
    deepM: lay.deepM,
  };
}

/**
 * A rod's height: what may be typed is what a reader takes — never less than the Panels step sets —
 * and the slider runs its usual stretch.
 */
const ROD_HEIGHT = { min: PANEL_ROD_LEAST_M, max: PANEL_ROD_MAX_M } as const;
const ROD_SLIDE = { min: 1, max: 5 } as const;

/** How far a point stands from a row's footprint seen from above; `null` without the panel's size. */
function fromRowM(document: StudioDocument, row: PanelRow, at: GroundPoint): number | null {
  const own = inRowOf(document, row, at);
  if (own === null) return null;
  return Math.hypot(Math.max(0, own.x - own.wideM / 2), Math.max(0, own.y - own.deepM / 2));
}

/** The rod open at the foot, with its own acts; `null` while none is. */
export function rodActsOf(
  document: StudioDocument | null,
  foot: StructureFoot | null,
): SteelRodActs | null {
  if (foot?.kind !== 'rod' || document === null) return null;
  const rods = document.panels?.safety.rods ?? [];
  const at = rods.findIndex((one) => one.id === foot.id);
  const rod = rods[at];
  if (rod === undefined) return null;
  const rows = (document.panels?.rows ?? []).filter((row) => row.on === rod.on);
  const far = rows.flatMap((row) => {
    const metres = fromRowM(document, row, rod.at);
    return metres === null ? [] : [metres];
  });
  const [south, north] = rodRoomOf(document, rod.id, { east: 0, north: 1 });
  const [west, east] = rodRoomOf(document, rod.id, { east: 1, north: 0 });
  return {
    kind: 'rod',
    id: rod.id,
    height: steelLengthIn(rod.height.metres, false, ROD_HEIGHT, ROD_SLIDE),
    fromRowM: far.length === 0 ? null : Math.min(...far),
    n: rods.length > 1 ? at + 1 : null,
    free: { north: north > 0, south: south < 0, east: east > 0, west: west < 0 },
  };
}

/** The first rod of a design, by id; `null` with none. */
export const firstRodOf = (document: StudioDocument | null): string | null =>
  document?.panels?.safety.rods[0]?.id ?? null;
