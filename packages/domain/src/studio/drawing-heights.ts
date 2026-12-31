import { type ProvenanceTier, weakestTier } from '../format/qualified';
import type { StudioDocument } from './document';
import { roofHeightOf } from './roof-height';
import { standsOn } from './roof-kind';
import type { ModelPoint, RoofScene } from './roof-scene';

/** How high a roof stands over the ground, and where on it: on a slope one number would say too little. */

type Line = readonly [ModelPoint, ModelPoint];

export interface RoofHeights {
  /** Its floor, which is its low edge where it slopes. */
  readonly lowM: number;
  /** Its highest line, as a ridge is; its floor again where it is flat. */
  readonly topM: number;
  /** Where the two stand, a peak as a line of no length; none where the roof is flat. */
  readonly lows: readonly Line[];
  readonly tops: readonly Line[];
}

/** Two heights nearer than this are one, in metres. */
const SAME_M = 0.01;

/** A roof's heights; `null` for a roof that the 3D does not have. */
export function roofHeights(
  { levels, faces }: Pick<RoofScene, 'levels' | 'faces'>,
  index: number,
): RoofHeights | null {
  const level = levels[index];
  if (level === undefined) return null;
  const lowM = level.topM;
  const lines = faces
    .filter(({ roof }) => roof === index)
    .flatMap(({ corners }) =>
      corners.map((from, i): Line => [from, corners[(i + 1) % corners.length] ?? from]),
    );
  const topM = Math.max(lowM, ...lines.map(([from]) => from.up));
  if (topM - lowM < SAME_M) return { lowM, topM: lowM, lows: [], tops: [] };
  const at = (metres: number): readonly Line[] => {
    const is = ({ up }: ModelPoint) => Math.abs(up - metres) < SAME_M;
    const along = lines.filter((line) => line.every(is));
    return along.length > 0
      ? along
      : lines.filter(([from]) => is(from)).map(([from]): Line => [from, from]);
  };
  return { lowM, topM, lows: at(lowM), tops: at(topM) };
}

/** Who knows how high a roof stands: it is no surer than any of the roofs under it. */
export function heightTier(document: StudioDocument, index: number): ProvenanceTier {
  // Links stored in a ring end where they began.
  const seen = new Set<number>();
  const tiers: ProvenanceTier[] = [];
  let at: number | null = index;
  while (at !== null && !seen.has(at)) {
    seen.add(at);
    const roof: StudioDocument['roofs'][number] | undefined = document.roofs[at];
    if (roof === undefined) break;
    tiers.push(roofHeightOf(roof, 0).tier);
    at = standsOn(document, roof);
  }
  return weakestTier(tiers) ?? 'measured';
}

/** Whether a person measured a roof's height, or a scan, and that of each roof under it. */
export const heightKnown = (document: StudioDocument, index: number): boolean =>
  heightTier(document, index) !== 'assumed';
