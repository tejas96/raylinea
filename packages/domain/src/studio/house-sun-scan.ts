import type { GroundBox, GroundPoint } from './ground';
import type { ScanCasters, SunHourAt } from './house-sun-read';
import type { OfferWork } from './panel-offers-work';
import { type RowStanding, rowsNearOf } from './panel-sun';
import type { HeightGrid } from './site-data';
import { ringBox } from './site-grid';
import { layerAt, SUN_REACH_M } from './site-skyline';
import { drawnTopOver, type SunBlockers } from './site-sun-blockers';

/**
 * What the scan sees that can throw a shadow on a panel: the cells of the shade model that stand high enough, near
 * enough. A picture casts them as they are, so its shadows are those the numbers count.
 */

const RADIANS = Math.PI / 180;
/** A cell this little over a drawn part is that part itself, as the model holds it. */
const OVER_DRAWN_M = 0.1;

/** How far a spot lies from a box; 0 in it. */
const offBox = (box: GroundBox, at: GroundPoint) =>
  Math.hypot(
    Math.max(box.west - at.east, 0, at.east - box.east),
    Math.max(box.south - at.north, 0, at.north - box.north),
  );

/** The panels' ground in the shade model, and their lowest edge there. */
function panelsAt(rows: readonly RowStanding[]) {
  const nearOf = rowsNearOf(rows);
  const read = rows.map(({ lay }, r) => ({ lay, middle: nearOf(r).middle }));
  const reach = Math.max(0, ...read.map(({ lay }) => Math.hypot(lay.wideM, lay.deepM) / 2));
  return {
    box: ringBox(
      read.map(({ middle }) => middle),
      reach,
    ),
    lowM: Math.min(...read.map(({ middle, lay }) => middle.up - lay.riseM / 2)),
  };
}

/** The roof with the most rows: the picture is lined up with it. */
function chiefStep(rows: readonly RowStanding[]): RowStanding['step'] {
  const counts = new Map<string, { count: number; step: RowStanding['step'] }>();
  for (const { row, step } of rows) {
    const known = counts.get(row.on);
    counts.set(row.on, { count: (known?.count ?? 0) + 1, step });
  }
  const [chief] = [...counts.values()].sort((one, other) => other.count - one.count);
  return chief?.step ?? { by: { east: 0, north: 0 }, liftM: 0 };
}

/** The cells of one grid of the model that can shade a panel, told one by one. */
function eachCaster(
  blockers: SunBlockers,
  layer: HeightGrid,
  { box, lowM }: ReturnType<typeof panelsAt>,
  steepness: number,
  met: (at: GroundPoint, topM: number) => void,
): void {
  const { drawn } = blockers;
  const corners = [
    ...drawn.prisms.flatMap(({ outer }) => outer),
    ...drawn.faces.flatMap((face) => face.corners),
  ];
  const own = ringBox(corners);
  layer.heights.forEach((topM, i) => {
    if (!(topM > lowM)) return;
    const col = i % layer.cols;
    const row = Math.floor(i / layer.cols);
    const at = {
      east: layer.west + (col + 0.5) * layer.stepM,
      north: layer.south + (row + 0.5) * layer.stepM,
    };
    const off = offBox(box, at);
    if (off > SUN_REACH_M || topM - lowM < off * steepness) return;
    // A sharper grid that holds the spot is the one the model reads there.
    if (layerAt(blockers, at) !== layer) return;
    if (offBox(own, at) === 0 && topM <= drawnTopOver(drawn, at) + OVER_DRAWN_M) return;
    met(at, topM);
  });
}

export function scanCastersOf(
  { input: { blockers } }: OfferWork,
  rows: readonly RowStanding[],
  hours: readonly SunHourAt[],
): ScanCasters | null {
  if (blockers === null || rows.length === 0) return null;
  const panels = panelsAt(rows);
  const { by, liftM } = chiefStep(rows);
  const lowest = Math.min(...hours.map(({ elevationDeg }) => elevationDeg));
  const cells: number[] = [];
  for (const layer of blockers.layers) {
    eachCaster(blockers, layer, panels, Math.tan(lowest * RADIANS), (at, topM) => {
      cells.push(at.east - by.east, at.north - by.north, topM - liftM, layer.stepM);
    });
  }
  return cells.length === 0 ? null : { cells: new Float32Array(cells) };
}
