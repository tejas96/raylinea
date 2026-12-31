import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { rowModelOf } from './panel-model';
import { type Quad, squareRound } from './panel-quads';
import { panelSizeOf, panelsIn, rowLayOf } from './panel-rows';
import { rowSurfaceOf } from './panel-stand';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import type { RodFloor } from './panels-safety';
import { movedIn, upOn } from './roof-cuts';
import type { RoofFacts } from './roof-levels';
import type { ModelPoint, RoofScene } from './roof-scene';
import { ROD_FOOT_HALF_M, sidesIn } from './steel-maker-site';

/**
 * A lightning rod against what stands round it: the floor its foot fits on, and how its top stands to
 * the panels. What a rod protects is not said here: no source in the app gives its angle or its sphere.
 */

/** The ground a rod's own foot covers. */
export const rodFootOf = (at: GroundPoint): Quad => squareRound(at, ROD_FOOT_HALF_M);

/** A roof's floor for a rod's foot, clear of its walls; the whole outline where it is too small for one. */
export function rodFloorOf(document: StudioDocument, facts: RoofFacts, on: string): RodFloor {
  const index = document.roofs.findIndex((roof) => roof.id === on);
  const roof = document.roofs[index];
  if (roof === undefined) return [];
  const walls = sidesIn(document, index, roof, facts);
  const floor = movedIn(
    roof.corners,
    walls.map((inM) => inM + ROD_FOOT_HALF_M),
  );
  return floor.length > 0 ? floor : [roof.corners];
}

type Drawn = Pick<RoofScene, 'faces' | 'levels'>;

/** The corners of a row's panels in the model; `null` without the panel's size. */
export function rowCornersUp(
  document: StudioDocument,
  scene: Drawn,
  roof: number,
  row: PanelRow,
): readonly ModelPoint[] | null {
  const kind = panelsOf(document).kinds.find((each) => each.id === row.kind);
  const size = kind === undefined ? null : panelSizeOf(kind.spec, row.way);
  if (size === null) return null;
  const surface = rowSurfaceOf(scene, roof, row.at);
  const { sides, panels } = rowModelOf(row, rowLayOf(row, size, surface.ground), surface);
  return panels.flatMap(({ side, at }) => {
    const lies = sides[side];
    if (lies === undefined) return [];
    return CORNERS.map(([right, high]) => {
      const [along, up] = [(right * size.alongM) / 2, (high * size.upM) / 2];
      return {
        east: at.east + lies.along.east * along + lies.up.east * up,
        north: at.north + lies.along.north * along + lies.up.north * up,
        up: at.up + lies.along.up * along + lies.up.up * up,
      };
    });
  });
}
/** From a panel's middle to its corners, in halves of its sides. */
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** How high a row's highest panel edge stands over the datum: none without a panel, `null` without its size. */
function rowTopUp(
  document: StudioDocument,
  scene: Drawn,
  roof: number,
  row: PanelRow,
): readonly (number | null)[] {
  const corners = rowCornersUp(document, scene, roof, row);
  if (corners === null) return panelsIn(row) === 0 ? [] : [null];
  let top = Number.NEGATIVE_INFINITY;
  for (const { up } of corners) top = Math.max(top, up);
  return corners.length === 0 ? [] : [top];
}

/**
 * How far the top of each of these rods stands over the highest panel of its roof, below 0 when it stands
 * lower; `null` on a roof with no panel, or with one whose size is not known.
 */
export function rodsOverPanels(
  document: StudioDocument,
  scene: Drawn,
  rods: readonly {
    readonly on: string;
    readonly at: GroundPoint;
    readonly height: { readonly metres: number };
  }[],
): readonly (number | null)[] {
  const { rows } = panelsOf(document);
  const roofs = new Map(
    [...new Set(rods.map(({ on }) => on))].map((on) => {
      const roof = document.roofs.findIndex(({ id }) => id === on);
      const tops = rows
        .filter((row) => row.on === on)
        .flatMap((row) => rowTopUp(document, scene, roof, row));
      const known = tops.filter((top) => top !== null);
      const all = known.length > 0 && known.length === tops.length;
      return [on, { roof, topUp: all ? Math.max(...known) : null }];
    }),
  );
  return rods.map(({ on, at, height }) => {
    const { roof = -1, topUp = null } = roofs.get(on) ?? {};
    if (topUp === null) return null;
    return upOn(rowSurfaceOf(scene, roof, at).deck, at) + height.metres - topUp;
  });
}
