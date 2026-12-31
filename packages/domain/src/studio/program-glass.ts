import type { TablePlaced } from './drawing-placed';
import type { PlanAsk } from './drawing-plan';
import { grouped } from './grouped';
import { planeOfNormal } from './panel-energy';
import { filledCells } from './panel-rows';
import { rowSurfaceOf } from './panel-stand';
import type { PanelRow } from './panels';
import type { ActiveFace } from './program-parts';
import { rowCornersUp } from './rod-stand';
import { upOn } from './roof-cuts';
import type { ModelPoint } from './roof-scene';
import { cross3, minus3, type V3 } from './steel-maker';

/** The glass of a design as the faces that PVsyst makes its tables of: each a rectangle, as large as its row lets it be. */

export interface GlassFace {
  readonly row: PanelRow;
  /** The number of its table. */
  readonly table: number;
  /** A tent has two, back to back. */
  readonly side: number;
  readonly corners: ActiveFace['corners'];
  readonly panels: number;
  readonly tiltDeg: number;
  readonly facingDeg: number;
  /** How far it lies from the roof where it lies nearest, square to it. */
  readonly overRoofM: number;
}

/** Neighbours in a tier, and as many tiers as have the same ones. */
interface Patch {
  readonly from: number;
  readonly to: number;
  readonly low: number;
  readonly high: number;
}

/** The places of one side as rectangles with no hole in them. */
function patchesOf(cells: readonly number[], across: number): readonly Patch[] {
  const runs = [...grouped(cells, (cell) => Math.floor(cell / across))].flatMap(([tier, held]) => {
    const places = held.map((cell) => cell - tier * across).sort((a, b) => a - b);
    const starts = places.filter((place, i) => places[i - 1] !== place - 1);
    const ends = places.filter((place, i) => places[i + 1] !== place + 1);
    return starts.map((from, i): Patch => ({ from, to: ends[i] as number, low: tier, high: tier }));
  });
  const patches: Patch[] = [];
  for (const run of runs) {
    const under = patches.findIndex(
      ({ from, to, high }) => from === run.from && to === run.to && high === run.low - 1,
    );
    if (under < 0) patches.push(run);
    else patches[under] = { ...(patches[under] as Patch), high: run.high };
  }
  return patches;
}

/** A panel's corners as the row draws them, seen by the sun: near and far along the row, at its low edge and its high one. */
const [LOW_NEAR, LOW_FAR, HIGH_FAR, HIGH_NEAR] = [0, 1, 2, 3] as const;
const CORNERS = 4;

type Planned = Pick<PlanAsk, 'document' | 'scene'>;

function facesOf({ document, scene }: Planned, table: TablePlaced): readonly GlassFace[] {
  const { row, roof, number } = table;
  const points = rowCornersUp(document, scene, roof, row);
  if (points === null) return [];
  const cells = filledCells(row);
  const nth = new Map(cells.map((cell, i) => [cell, i]));
  const perSide = row.across * row.up;
  const { deck, ground } = rowSurfaceOf(scene, roof, row.at);
  const square = Math.cos((ground.slopeDeg * Math.PI) / 180);
  const overRoof = (point: ModelPoint): number => (point.up - upOn(deck, point)) * square;
  const sides = grouped(cells, (cell) => Math.floor(cell / perSide));
  return [...sides].flatMap(([side, held]) => {
    const from = side * perSide;
    return patchesOf(
      held.map((cell) => cell - from),
      row.across,
    ).map((patch): GlassFace => {
      const cornerOf = (tier: number, place: number, corner: number): ModelPoint =>
        points[
          (nth.get(from + tier * row.across + place) as number) * CORNERS + corner
        ] as ModelPoint;
      const round = [
        cornerOf(patch.low, patch.from, LOW_NEAR),
        cornerOf(patch.low, patch.to, LOW_FAR),
        cornerOf(patch.high, patch.to, HIGH_FAR),
        cornerOf(patch.high, patch.from, HIGH_NEAR),
      ];
      const [a, b, c, d] = round.map(({ east, north, up }): V3 => [east, north, up]) as [
        V3,
        V3,
        V3,
        V3,
      ];
      const out = cross3(minus3(b, a), minus3(d, a));
      const isUp = out[2] > 0;
      const [east, north, up] = isUp ? out : ([-out[0], -out[1], -out[2]] as const);
      return {
        ...{ row, side, table: number },
        corners: isUp ? [a, b, c, d] : [a, d, c, b],
        panels: (patch.to - patch.from + 1) * (patch.high - patch.low + 1),
        ...planeOfNormal({ east, north, up }),
        overRoofM: Math.min(...round.map(overRoof)),
      };
    });
  });
}

/** The glass of every table, in the order of their numbers. */
export const glassOf = (plan: Planned & Pick<PlanAsk, 'tables'>): readonly GlassFace[] =>
  plan.tables.flatMap((table) => facesOf(plan, table));
