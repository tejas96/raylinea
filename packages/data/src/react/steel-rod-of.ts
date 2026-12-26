import {
  type GroundPoint,
  PANEL_ROD_LEAST_M,
  PANEL_ROD_MAX_M,
  PANEL_ROD_SLIDE_M,
  type PanelRow,
  panelSizeOf,
  type RodFloor,
  type RoofFacts,
  type RoofScene,
  rodOverOf,
  rodRoomOf,
  rowLayOf,
  type StructureFoot,
  type StudioDocument,
  walkRunsInto,
} from '@raylinea/domain';
import { rodFloorOf, rodFootOf, rodsOverPanels } from '@raylinea/domain/studio-kernel';
import { steelLengthIn } from './steel-length-typing';
import type { SteelRodActs } from './steel-rod-view';
import { walkNumberOf } from './steel-walks-shown';
import { steelChosen } from './use-steel-made';

/**
 * A lightning rod as the Structure step shows it: the Panels step's
 * rod, on its own foot beside the row, never on the frame; its height, how far it stands from the
 * nearest row's footprint, and how its top stands to the roof's highest panel.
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
const ROD_SLIDE = { min: PANEL_ROD_LEAST_M, max: PANEL_ROD_SLIDE_M } as const;

/** How far a point stands from a row's footprint seen from above; `null` without the panel's size. */
function fromRowM(document: StudioDocument, row: PanelRow, at: GroundPoint): number | null {
  const own = inRowOf(document, row, at);
  if (own === null) return null;
  return Math.hypot(Math.max(0, own.x - own.wideM / 2), Math.max(0, own.y - own.deepM / 2));
}

/** The floor the rod open at the foot may move on; none while none is. */
export function openRodFloorOf(
  document: StudioDocument | null,
  facts: RoofFacts,
  foot: StructureFoot | null,
): RodFloor {
  if (foot?.kind !== 'rod' || document === null) return [];
  const rod = document.panels?.safety.rods.find((one) => one.id === foot.id);
  return rod === undefined ? [] : rodFloorOf(document, facts, rod.on);
}

/** The rod open at the foot, with its own acts; `null` while none is. */
export function rodActsOf(
  { document, scene }: { readonly document: StudioDocument | null; readonly scene: RoofScene },
  foot: StructureFoot | null,
  floor: RodFloor,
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
  const walk = document.steel?.walks?.find(
    (one) => one.on === rod.on && walkRunsInto(one, rodFootOf(rod.at)),
  );
  const [over] = rodsOverPanels(document, scene, [rod]);
  const [south, north] = rodRoomOf(document, rod.id, { east: 0, north: 1 }, floor);
  const [west, east] = rodRoomOf(document, rod.id, { east: 1, north: 0 }, floor);
  return {
    kind: 'rod',
    id: rod.id,
    height: steelLengthIn(rod.height.metres, false, ROD_HEIGHT, ROD_SLIDE),
    fromRowM: far.length === 0 ? null : Math.min(...far),
    over: rodOverOf(over),
    n: rods.length > 1 ? at + 1 : null,
    walk: walk === undefined ? null : walkNumberOf(walk.id),
    free: { north: north > 0, south: south < 0, east: east > 0, west: west < 0 },
  };
}

const NO_RODS: readonly string[] = [];

/**
 * The rods whose top stands lower than the panels of their roof, by id: each waits for a look in the
 * Structure step. None before the design has steel, for that step has no list to find them in.
 */
export function rodsLowOf(document: StudioDocument | null, scene: RoofScene): readonly string[] {
  const rods = document?.panels?.safety.rods ?? [];
  if (document === null || rods.length === 0 || !steelChosen(document)) return NO_RODS;
  const over = rodsOverPanels(document, scene, rods);
  return rods.flatMap(({ id }, at) => (rodOverOf(over[at])?.low === true ? [id] : []));
}

/** The first rod of a design, by id; `null` with none. */
export const firstRodOf = (document: StudioDocument | null): string | null =>
  document?.panels?.safety.rods[0]?.id ?? null;
