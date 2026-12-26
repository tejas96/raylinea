import {
  type GroundPoint,
  type PanelRow,
  pointInside,
  type Roof,
  type RoofFacts,
  type RoofScene,
  type StudioDocument,
} from '@raylinea/domain';
import { distanceToSegment, sidesIn } from '@raylinea/domain/studio-kernel';
import { STEEL_FALL_ARROW_M, type SteelFallDrawn } from './steel-drawn';
import { inRowOf } from './steel-rod-of';
import { floorUpAt } from './steel-walks-site-of';

/**
 * The floor's fall on the 3D: where a person said a roof's floor falls, arrows
 * on the floor toward its drains, or the way the arrow they turned points; each whole inside the walls,
 * and never under the panels, so no arrow sits over the glass.
 */

/** The arrows stand this far apart, and a roof holds this many at most. */
const EVERY_M = 3;
const MOST = 40;
/** An arrow's middle stands clear of a row's panels by its half length and a little more. */
const CLEAR_M = STEEL_FALL_ARROW_M / 2 + 0.2;
/** Over the floor by this much, so the floor never covers them. */
const LIFT_M = 0.02;
const DEGREES = 180 / Math.PI;

/** Whether a point lies under a row's panels, seen from above, with a little room round them. */
function underPanels(document: StudioDocument, row: PanelRow, at: GroundPoint): boolean {
  const own = inRowOf(document, row, at);
  return own !== null && own.x <= own.wideM / 2 + CLEAR_M && own.y <= own.deepM / 2 + CLEAR_M;
}

/** How far apart two points are, seen from above. */
const offM = (a: GroundPoint, b: GroundPoint): number =>
  Math.hypot(a.east - b.east, a.north - b.north);

/** The compass way from one point to another. */
const wayTo = (from: GroundPoint, to: GroundPoint): number =>
  (Math.atan2(to.east - from.east, to.north - from.north) * DEGREES + 360) % 360;

/** The room an arrow keeps from the wall, or from the roof's edge where none stands: its head is this wide. */
const EDGE_CLEAR_M = 0.3;

/** An arrow's three points on the floor: its tail, its middle and its tip. */
function alongArrow(at: GroundPoint, deg: number): readonly GroundPoint[] {
  const [e, n] = [Math.sin(deg / DEGREES), Math.cos(deg / DEGREES)];
  return [-1, 0, 1].map((k) => ({
    east: at.east + (k * e * STEEL_FALL_ARROW_M) / 2,
    north: at.north + (k * n * STEEL_FALL_ARROW_M) / 2,
  }));
}

/** Whether a point lies on a roof's floor: inside its outline, and clear of the wall on each side of it. */
const onFloor = (at: GroundPoint, corners: readonly GroundPoint[], sideIn: readonly number[]) =>
  pointInside(at, corners) &&
  corners.every(
    (corner, i) =>
      distanceToSegment(at, corner, corners[(i + 1) % corners.length] as GroundPoint) >=
      (sideIn[i] ?? 0) + EDGE_CLEAR_M,
  );

/** One roof the arrows stand on, by its place in the design. */
interface FallRoof {
  readonly roof: Roof;
  readonly index: number;
}

/** The arrows of a roof's floor: on a grid, each whole on the floor and clear of the panels, `degAt` its way there. */
function arrowsOn(
  { document, scene, facts }: FallInput,
  { roof, index }: FallRoof,
  toward: SteelFallDrawn['toward'],
  degAt: (at: GroundPoint) => number,
): SteelFallDrawn[] {
  const { corners } = roof;
  const east = corners.map((c) => c.east);
  const north = corners.map((c) => c.north);
  const [w, e, s, n] = [
    Math.min(...east),
    Math.max(...east),
    Math.min(...north),
    Math.max(...north),
  ];
  const sideIn = sidesIn(document, index, roof, facts);
  const rows = (document.panels?.rows ?? []).filter((row) => row.on === roof.id);
  const out: SteelFallDrawn[] = [];
  for (let y = s + EVERY_M / 2; y < n && out.length < MOST; y += EVERY_M) {
    for (let x = w + EVERY_M / 2; x < e && out.length < MOST; x += EVERY_M) {
      const at = { east: x, north: y };
      const deg = degAt(at);
      if (
        alongArrow(at, deg).every((point) => onFloor(point, corners, sideIn)) &&
        !rows.some((row) => underPanels(document, row, at))
      )
        out.push({ roof: roof.id, at: [x, y, floorUpAt(scene, index, at) + LIFT_M], deg, toward });
    }
  }
  return out;
}

/** What the arrows are worked out from. */
interface FallInput {
  readonly document: StudioDocument;
  readonly scene: RoofScene;
  readonly facts: RoofFacts;
}

/** The fall arrows of every roof whose floor a person said falls; none on a level floor. */
export function steelFallOf(input: FallInput): SteelFallDrawn[] {
  const { document } = input;
  const floors = document.steel?.floors ?? [];
  return document.roofs.flatMap((roof, index) => {
    const floor = floors.find((one) => one.on === roof.id && one.side === undefined);
    if (floor?.fallIn === undefined) return [];
    const to = floor.fallTo;
    if (to !== undefined && to !== 'drains')
      return arrowsOn(input, { roof, index }, 'arrow', () => to.deg);
    // Toward the drains with none marked, there is no way to point.
    const [first, ...more] = floor.drains ?? [];
    if (first === undefined) return [];
    return arrowsOn(input, { roof, index }, 'drains', (at) =>
      wayTo(
        at,
        more.reduce((best, one) => (offM(one, at) < offM(best, at) ? one : best), first),
      ),
    );
  });
}
