import type { CableEnd } from './cable-ends';
import { wayThrough } from './cable-grid';
import type { CableNet } from './cable-net';
import type { CableSurfaces } from './cable-surfaces';
import { type CombinerCable, type CombinerStand, wayLengthM } from './cables';
import type { StudioDocument } from './document';
import { meanOf } from './ground';
import type { StudioWiring } from './wiring';
import { boardName, boardsPlaced } from './wiring-boards';
import { placeGone } from './wiring-box-place';
import { combinersOf } from './wiring-combiners';
import { type BoxId, cableNameOf } from './wiring-ids';
import { panelsOfRuns } from './wiring-runs';
import { wiringSiteOf } from './wiring-site';
import { COMBINER_CASE } from './wiring-stand-size';
import { freeStands, type Standing } from './wiring-stands-free';

/** Where the combiners of the central inverters stand, and their cables to them. */

/** Every combiner with its place: where a person put it, else at the edge nearest to where its strings start. */
export function combinerStandsOf(
  document: StudioDocument,
  wiring: StudioWiring,
  surfaces: CableSurfaces,
): readonly CombinerStand[] {
  const all = combinersOf(wiring);
  if (all.length === 0) return [];
  const { spot } = wiringSiteOf(document);
  const byId = new Map(wiring.strings.map((string) => [string.id, string]));
  const moved = new Map((wiring.boards ?? []).map((board) => [boardName(board), board.place]));
  const before: Standing[] = boardsPlaced(wiring.boards).map(({ place: { at }, size }) => ({
    ...{ at, wideM: size.wideM },
  }));
  const free = freeStands({ document, surfaces }, COMBINER_CASE);
  return all.map((combiner): CombinerStand => {
    const { box, nth, strings } = combiner;
    const own = moved.get(boardName({ kind: 'dc', boxes: [box], nth }));
    const starts = strings.flatMap((id) => {
      const [first] = panelsOfRuns(byId.get(id)?.runs ?? []);
      return first === undefined ? [] : [spot(first)];
    });
    const place =
      own !== undefined && !placeGone(surfaces, own) ? own : free({ near: meanOf(starts), before });
    if (place !== null) before.push({ at: place.at, wideM: COMBINER_CASE.wideM });
    return { ...combiner, place };
  });
}

/** The thick cable of each combiner on to its inverter; `ends` in the order of `stands`. */
export function combinerCables(
  net: CableNet,
  stands: readonly CombinerStand[],
  ends: readonly (CableEnd | null)[],
  boxes: ReadonlyMap<BoxId, CableEnd>,
  bends: ReadonlyMap<string, readonly number[]>,
): readonly CombinerCable[] {
  return stands.flatMap(({ box, nth }, i): CombinerCable[] => {
    const [from, to] = [ends[i], boxes.get(box)];
    if (from == null || to === undefined) return [];
    const bent = bends.get(cableNameOf({ of: 'combiner', box, nth })) ?? [];
    const way = wayThrough(net, [from, to], bent);
    return way === null ? [] : [{ box, nth, way, metres: wayLengthM(way) }];
  });
}
