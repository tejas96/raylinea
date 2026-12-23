import type { SteelMarketFacts } from '../format/steel-facts';
import type { StudioDocument } from './document';
import type { SteelFrame, SteelFrameId } from './steel';
import { toMm } from './steel-edit';
import { steelFramesChanged } from './steel-edit-rows';
import { railStartM } from './steel-roof-frames';
import { STEEL_RAIL_EVERY_M } from './steel-values';

/**
 * A rail frame's supports: how far apart they stand in the middle of a row and
 * near the roof's edges, where the wind pulls hardest — the frame's rail table, which every row on it
 * reads. The steel maker lays them in the worker; this only writes the table. Each act is one Undo
 * step through the step's one commit; the same document where nothing changes.
 */

/**
 * A rail table's change: a spacing a person set; `everyM` `null`: back to the frame's start; `edgeM`
 * `null`: one spacing everywhere.
 */
export interface RailSpacing {
  readonly everyM?: number | null;
  readonly edgeM?: number | null;
}

const byPerson = (metres: number) => ({
  metres: toMm(Math.min(STEEL_RAIL_EVERY_M.max, Math.max(STEEL_RAIL_EVERY_M.min, metres))),
  setBy: 'person' as const,
});

/** A frame's rail table with `change` in it; the same frame where it has no rails or nothing moves. */
function railSet(frame: SteelFrame, change: RailSpacing, start: number): SteelFrame {
  const { rail } = frame;
  if (rail === null) return frame;
  const everyM =
    change.everyM === undefined
      ? rail.everyM
      : change.everyM === null
        ? { metres: start, setBy: 'system' as const }
        : byPerson(change.everyM);
  const edgeM =
    change.edgeM === undefined ? rail.edgeM : change.edgeM === null ? null : byPerson(change.edgeM);
  const same =
    everyM.metres === rail.everyM.metres &&
    everyM.setBy === rail.everyM.setBy &&
    edgeM?.metres === rail.edgeM?.metres &&
    edgeM?.setBy === rail.edgeM?.setBy;
  return same ? frame : { ...frame, rail: { everyM, edgeM } };
}

/** The design with one frame's rail supports changed; the same document where nothing changes. */
export const steelRailSpacingSet = (
  document: StudioDocument,
  frame: SteelFrameId,
  change: RailSpacing,
  rules: SteelMarketFacts['rules'],
): StudioDocument =>
  steelFramesChanged(document, (each) =>
    each.id === frame ? railSet(each, change, railStartM(each.ready, rules)) : each,
  );
