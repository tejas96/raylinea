import type { StudioDocument } from './document';
import { type GroundPoint, savedPoint } from './ground';
import { insideRings } from './panel-quads';
import {
  PANEL_AREAS_MAX,
  PANEL_LINES_MAX,
  PANEL_RODS_MAX,
  type PanelLine,
  type PanelSafety,
} from './panels';
import { panelsOf } from './panels-edit';
import { cornerAfter, pointInside } from './roof-shape';
import { outlineNearest } from './steel-taps';

/**
 * Safety and free space: the way's least width, rails, lifelines, lightning rods and
 * the areas a person keeps free. Each takes the design and gives the next, one Undo step; `null` past
 * the most a design holds.
 */

/** What a person puts on a roof here, the walkway aside. */
export const SAFETY_KINDS = ['rail', 'lifeline', 'rod', 'area'] as const;
export type SafetyKind = (typeof SAFETY_KINDS)[number];

/** One of them, by its id. */
export interface SafetyItem {
  readonly kind: SafetyKind;
  readonly id: string;
}

const CM = 100;
const toCm = (metres: number) => Math.round(metres * CM) / CM;
const byPerson = (metres: number) => ({ metres: toCm(metres), setBy: 'person' as const });

const withSafety = (
  document: StudioDocument,
  change: (safety: PanelSafety) => PanelSafety,
): StudioDocument => {
  const panels = panelsOf(document);
  return { ...document, panels: { ...panels, safety: change(panels.safety) } };
};

/** The least way: between rows, to a tank and across. */
export const wayWidthSet = (document: StudioDocument, metres: number): StudioDocument =>
  withSafety(document, (safety) => ({ ...safety, wayM: byPerson(metres) }));

/** Rails or lifelines more. */
export function linesAdded(
  document: StudioDocument,
  lines: readonly Pick<PanelLine, 'id' | 'on' | 'kind' | 'from' | 'to'>[],
): StudioDocument | null {
  const held = panelsOf(document).safety.lines;
  if (held.length + lines.length > PANEL_LINES_MAX) return null;
  const saved = lines.map((line) => ({
    ...line,
    from: savedPoint(line.from),
    to: savedPoint(line.to),
  }));
  return withSafety(document, (safety) => ({ ...safety, lines: [...safety.lines, ...saved] }));
}

export function rodAdded(
  document: StudioDocument,
  rod: {
    readonly id: string;
    readonly on: string;
    readonly at: GroundPoint;
    readonly metres: number;
  },
): StudioDocument | null {
  if (panelsOf(document).safety.rods.length >= PANEL_RODS_MAX) return null;
  const { id, on, at, metres } = rod;
  const made = { id, on, at: savedPoint(at), height: byPerson(metres) };
  return withSafety(document, (safety) => ({ ...safety, rods: [...safety.rods, made] }));
}

export function areaAdded(
  document: StudioDocument,
  area: { readonly id: string; readonly on: string; readonly corners: readonly GroundPoint[] },
): StudioDocument | null {
  const panels = panelsOf(document);
  if (panels.keepFree.length >= PANEL_AREAS_MAX) return null;
  const made = { ...area, corners: area.corners.map(savedPoint) };
  return { ...document, panels: { ...panels, keepFree: [...panels.keepFree, made] } };
}

/** The design without one of them. */
export function safetyRemoved(document: StudioDocument, { kind, id }: SafetyItem): StudioDocument {
  const others = <Item extends { readonly id: string }>(items: readonly Item[]) =>
    items.filter((item) => item.id !== id);
  if (kind === 'area') {
    const panels = panelsOf(document);
    return { ...document, panels: { ...panels, keepFree: others(panels.keepFree) } };
  }
  return withSafety(document, (safety) =>
    kind === 'rod'
      ? { ...safety, rods: others(safety.rods) }
      : { ...safety, lines: others(safety.lines) },
  );
}

/** A rod with its roof's corners; `null` where either is gone. */
function rodOnRoof(document: StudioDocument, id: string) {
  const rod = panelsOf(document).safety.rods.find((one) => one.id === id);
  const corners = document.roofs.find((roof) => roof.id === rod?.on)?.corners;
  return rod === undefined || corners === undefined ? null : { rod, corners };
}

/**
 * A rod on its own foot at another place on its roof: the Structure step shows and
 * moves it. The same document where it is gone, or where the place lies off its roof's corners.
 */
export function rodMovedTo(document: StudioDocument, id: string, at: GroundPoint): StudioDocument {
  const on = rodOnRoof(document, id);
  if (on === null || !pointInside(at, on.corners)) return document;
  return withSafety(document, (safety) => ({
    ...safety,
    rods: safety.rods.map((one) => (one.id === id ? { ...one, at: savedPoint(at) } : one)),
  }));
}

/**
 * A rod moved keeps this far inside its floor's edge: a place on the edge itself reads as off the floor,
 * and the save keeps a place to the centimetre, which may carry it up to 7 mm nearer.
 */
const ROD_EDGE_M = 0.02;

/** The floor a rod's foot fits on, clear of its roof's walls, as rings (`rodFloorOf`, the kernel's). */
export type RodFloor = readonly (readonly GroundPoint[])[];

/** Where a rod asked at a place stands: there, or at the nearest place of its floor where a wall stands there. */
export function rodPlaceOn(floor: RodFloor, at: GroundPoint): GroundPoint {
  if (insideRings(at, floor)) return at;
  const offOf = (to: GroundPoint) => Math.hypot(to.east - at.east, to.north - at.north);
  const [edge] = floor.map((ring) => outlineNearest(ring, at)).sort((a, b) => offOf(a) - offOf(b));
  const off = edge === undefined ? 0 : offOf(edge);
  if (edge === undefined || off === 0) return at;
  const go = (off + ROD_EDGE_M) / off;
  return {
    east: at.east + (edge.east - at.east) * go,
    north: at.north + (edge.north - at.north) * go,
  };
}

/**
 * How far a rod may go back (≤ 0) and on (≥ 0) along a way, in whole centimetres as the save keeps a
 * place, and still stand on its floor (`E24`): a drag stops at the wall or the roof's edge, never past
 * it. A rod that stands in a wall may go anywhere on its roof: its move puts it on the floor. `[0, 0]`
 * where it is gone or already off.
 */
export function rodRoomOf(
  document: StudioDocument,
  id: string,
  way: GroundPoint,
  floor: RodFloor,
): readonly [number, number] {
  const on = rodOnRoof(document, id);
  const long = Math.hypot(way.east, way.north);
  if (on === null || long === 0 || !pointInside(on.rod.at, on.corners)) return [0, 0];
  const [we, wn] = [way.east / long, way.north / long];
  const { at } = on.rod;
  let back = Number.NEGATIVE_INFINITY;
  let ahead = Number.POSITIVE_INFINITY;
  // Where the way's line crosses each edge: `s` along the way, `t` along the edge.
  for (const ring of insideRings(at, floor) ? floor : [on.corners])
    ring.forEach((a, i) => {
      const b = cornerAfter(ring, i);
      const [ee, en] = [b.east - a.east, b.north - a.north];
      const cross = we * en - wn * ee;
      if (cross === 0) return;
      const [de, dn] = [a.east - at.east, a.north - at.north];
      const s = (de * en - dn * ee) / cross;
      const t = (de * wn - dn * we) / cross;
      if (t < 0 || t > 1) return;
      if (s > 0) ahead = Math.min(ahead, s);
      else back = Math.max(back, s);
    });
  return [
    Math.min(0, Math.ceil((back + ROD_EDGE_M) * CM) / CM),
    Math.max(0, Math.floor((ahead - ROD_EDGE_M) * CM) / CM),
  ];
}

/**
 * A rod moved by this much — an arrow's nudge or a drag let go —, as far as its floor lets it: at the
 * edge it stops there. The same document where it cannot go that way at all.
 */
export function rodMovedBy(
  document: StudioDocument,
  id: string,
  by: GroundPoint,
  floor: RodFloor,
): StudioDocument {
  const on = rodOnRoof(document, id);
  const long = Math.hypot(by.east, by.north);
  if (on === null || long === 0) return document;
  const go = Math.min(long, rodRoomOf(document, id, by, floor)[1]);
  if (go <= 0) return document;
  const { at } = on.rod;
  const to = { east: at.east + (by.east / long) * go, north: at.north + (by.north / long) * go };
  return rodMovedTo(document, id, rodPlaceOn(floor, to));
}

/** A rail, a lifeline or a rod at another height. */
export const safetyHeightSet = (
  document: StudioDocument,
  { id }: SafetyItem,
  metres: number,
): StudioDocument => {
  const height = byPerson(metres);
  return withSafety(document, (safety) => ({
    ...safety,
    lines: safety.lines.map((line) => (line.id === id ? { ...line, height } : line)),
    rods: safety.rods.map((rod) => (rod.id === id ? { ...rod, height } : rod)),
  }));
};

/**
 * How far a rod's top stands over the highest panel of its roof (`rodsOverPanels`), below 0 when lower.
 * `low`: it does stand lower, to the cm it is said in, so the panel would be struck first.
 */
export interface RodOver {
  readonly m: number;
  readonly low: boolean;
}
/** The same from that length; `null` where its roof has no panel. */
export const rodOverOf = (m: number | null | undefined): RodOver | null =>
  m == null ? null : { m, low: toCm(m) < 0 };

/** A lightning rod that stands. */
export interface RodStands {
  readonly id: string;
  /** Its number among all of the design, from 1; `null` for the only one. */
  readonly nth: number | null;
  /** Its roof, by id; `null` on the ground. */
  readonly on: string | null;
  readonly at: GroundPoint;
  /** Over the floor it stands on. */
  readonly highM: number;
}

/** Every lightning rod of a design: a thing of its own first, then those put up with the panels' safety. */
export const rodsOf = ({
  objects = [],
  panels,
}: Pick<StudioDocument, 'objects' | 'panels'>): readonly RodStands[] => {
  const all = [
    ...objects.filter(({ kind }) => kind === 'lightning_arrester'),
    ...(panels?.safety?.rods ?? []),
  ];
  return all.map(({ id, on = null, at, height }, i) => ({
    ...{ id, on, at, highM: height.metres },
    nth: all.length === 1 ? null : i + 1,
  }));
};

/** The number of each lightning rod by its id, the same one in the 3D and on every paper; `null` for the only one. */
export const rodNumbersOf = (
  document: Pick<StudioDocument, 'objects' | 'panels'>,
): ReadonlyMap<string, number | null> => new Map(rodsOf(document).map(({ id, nth }) => [id, nth]));
