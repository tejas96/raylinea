import { type GroundPoint, ringBox } from './ground';
import { lowOf } from './panel-holds';
import { type OfferWork, sunMapOf } from './panel-offers-work';
import type { PanelRoom } from './panel-room';
import type { Plane } from './roof-cuts';

/**
 * *Whole roof*: the sun every place of a roof keeps at the height a panel would
 * stand, before any panel stands on it, as a plain grid the page draws on the roof.
 */

export interface RoofSunMap {
  /** The roof, by id, and the ground on it panels may use, its rings and their holes. */
  readonly on: string;
  readonly rings: readonly (readonly GroundPoint[])[];
  /** How high the roof stands at a place. */
  readonly deck: Plane;
  readonly west: number;
  readonly south: number;
  readonly stepM: number;
  readonly cols: number;
  readonly rows: number;
  /** The share of its sun each cell keeps, 0 to 1, from the south-west corner on. */
  readonly shares: Float32Array;
}

const STEP_M = 0.5;
/** A wide roof is read a little coarser. */
const CELLS_MAX = 60_000;

function mapOf(work: OfferWork, on: string, room: PanelRoom): RoofSunMap | null {
  const points = room.usable.flat();
  if (points.length === 0) return null;
  const { panel } = work.input;
  const map = sunMapOf(work, room, lowOf(room.side === null ? 'blocks' : 'flat_on', panel));
  const box = ringBox(points, STEP_M);
  const [wide, deep] = [box.east - box.west, box.north - box.south];
  const stepM = Math.max(STEP_M, Math.sqrt((wide * deep) / CELLS_MAX));
  const cols = Math.ceil(wide / stepM) + 1;
  const rows = Math.ceil(deep / stepM) + 1;
  const shares = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      shares[r * cols + c] = map.at({ east: box.west + c * stepM, north: box.south + r * stepM });
    }
  }
  return {
    ...{ on, rings: room.usable, deck: room.deck, west: box.west, south: box.south },
    ...{ stepM, cols, rows, shares },
  };
}

/** The sun map of every roof, and of each side of a sloped one, that panels may stand on. */
export const roofSunMapsOf = (work: OfferWork): readonly RoofSunMap[] =>
  work.roofs.flatMap((roof) => roof.rooms.flatMap((room) => mapOf(work, roof.on, room) ?? []));

/** The share at a place of a map; `null` off it. */
export function roofSunAt(map: RoofSunMap, at: GroundPoint): number | null {
  const c = Math.round((at.east - map.west) / map.stepM);
  const r = Math.round((at.north - map.south) / map.stepM);
  if (c < 0 || r < 0 || c >= map.cols || r >= map.rows) return null;
  return map.shares[r * map.cols + c] ?? null;
}
