import {
  type GroundPoint,
  type PanelRow,
  pointInside,
  type RoofScene,
  type StudioDocument,
} from '@raylinea/domain';
import { STEEL_FALL_ARROW_M, type SteelFallDrawn } from './steel-drawn';
import { inRowOf } from './steel-rod-of';
import { floorUpAt } from './steel-walks-site-of';

/**
 * The floor's fall on the 3D: where a person said a roof's floor falls, arrows
 * on the floor toward its drains, or the way the arrow they turned points; never under the panels,
 * so no arrow sits over the glass.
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

/** The compass way from one point to another. */
const wayTo = (from: GroundPoint, to: GroundPoint): number =>
  (Math.atan2(to.east - from.east, to.north - from.north) * DEGREES + 360) % 360;

/** The places on a roof's floor the arrows stand at: a grid inside its outline, clear of the panels. */
function placesOn(document: StudioDocument, roof: { id: string; corners: readonly GroundPoint[] }) {
  const { corners } = roof;
  const east = corners.map((c) => c.east);
  const north = corners.map((c) => c.north);
  const [w, e, s, n] = [
    Math.min(...east),
    Math.max(...east),
    Math.min(...north),
    Math.max(...north),
  ];
  const rows = (document.panels?.rows ?? []).filter((row) => row.on === roof.id);
  const out: GroundPoint[] = [];
  for (let y = s + EVERY_M / 2; y < n && out.length < MOST; y += EVERY_M) {
    for (let x = w + EVERY_M / 2; x < e && out.length < MOST; x += EVERY_M) {
      const at = { east: x, north: y };
      if (pointInside(at, corners) && !rows.some((row) => underPanels(document, row, at)))
        out.push(at);
    }
  }
  return out;
}

/** The fall arrows of every roof whose floor a person said falls; none on a level floor. */
export function steelFallOf(document: StudioDocument | null, scene: RoofScene): SteelFallDrawn[] {
  if (document === null) return [];
  const floors = document.steel?.floors ?? [];
  return document.roofs.flatMap((roof, index) => {
    const floor = floors.find((one) => one.on === roof.id && one.side === undefined);
    if (floor?.fallIn === undefined) return [];
    const to = floor.fallTo;
    const drains = floor.drains ?? [];
    if (to !== undefined && to !== 'drains') {
      return placesOn(document, roof).map((at) =>
        arrowAt(scene, index, roof.id, at, to.deg, 'arrow'),
      );
    }
    // Toward the drains with none marked, there is no way to point.
    if (drains.length === 0) return [];
    return placesOn(document, roof).map((at) => {
      const near = drains.reduce((best, one) =>
        Math.hypot(one.east - at.east, one.north - at.north) <
        Math.hypot(best.east - at.east, best.north - at.north)
          ? one
          : best,
      );
      return arrowAt(scene, index, roof.id, at, wayTo(at, near), 'drains');
    });
  });
}

function arrowAt(
  scene: RoofScene,
  index: number,
  roof: string,
  at: GroundPoint,
  deg: number,
  toward: SteelFallDrawn['toward'],
): SteelFallDrawn {
  return { roof, at: [at.east, at.north, floorUpAt(scene, index, at) + LIFT_M], deg, toward };
}
