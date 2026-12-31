import {
  type PurlinSides,
  purlinSidesOf,
  STEEL_BUILD_PARTS,
  type SteelBuildStep,
  type SteelPartLine,
} from '@raylinea/domain';
import {
  buildDoesOf,
  buildJointsOf,
  buildOrderOf,
  buildPlaceOf,
  fastenedAt,
  jointPartsOf,
  NO_STEP,
  pointOf,
  type SteelAnswered,
  type SteelMade,
  sizeAt,
  steelFastenersOf,
  steelKept,
} from '@raylinea/domain/studio-kernel';
import type { FloatList, SteelPartsDrawn } from './steel-drawn';
import type { SteelBuildView } from './steel-views-view';

/**
 * How the steel is built, as the 3D shows it: each step of the order of work lights
 * its own parts over the steps done, counts them as Parts does — by the lines of Parts themselves,
 * so the two never differ — and says what it tightens with the torque of the pack's table. A step
 * with no part on this roof is left out.
 */

/**
 * The ground every table stands on, whole, and its parts' middle height: each step frames the rows
 * with the parts it puts up among them, never one table close up behind a parapet. `null`: nothing lit.
 */
function nearOf(made: SteelPartsDrawn, lit: SteelPartsDrawn) {
  if (lit.bars.count === 0 && lit.spots.count === 0) return null;
  let [west, east, south, north] = [Infinity, -Infinity, Infinity, -Infinity];
  let [low, high] = [Infinity, -Infinity];
  const take = (list: FloatList, i: number) => {
    const [e, n, u] = pointOf(list, i);
    [west, east, south, north] = [
      Math.min(west, e),
      Math.max(east, e),
      Math.min(south, n),
      Math.max(north, n),
    ];
    [low, high] = [Math.min(low, u), Math.max(high, u)];
  };
  for (let i = 0; i < made.bars.count; i++) {
    take(made.bars.from, i);
    take(made.bars.to, i);
  }
  for (let i = 0; i < made.spots.count; i++) take(made.spots.at, i);
  if (west > east) return null;
  return { box: { west, east, south, north }, upM: (low + high) / 2 };
}

/** The steps done before this one, in zinc, this one's own parts lit, and the ground to frame. */
export function buildDrawnOf(made: SteelMade, step: SteelBuildStep) {
  const now = buildPlaceOf(step);
  const { bars, spots } = buildOrderOf(made);
  const lit = steelKept(
    made,
    (i) => bars[i] === now,
    (i) => spots[i] === now,
  );
  const before = (one: number | undefined) => one !== undefined && one !== NO_STEP && one < now;
  return {
    done: steelKept(
      made,
      (i) => before(bars[i]),
      (i) => before(spots[i]),
    ),
    lit,
    near: nearOf(made, lit),
  };
}

/** How the purlins the answer lists lie: by each one's section (`purlinSidesOf`). */
function purlinsOf({ list, made }: SteelAnswered): PurlinSides | null {
  const shapes = list.pieces.flatMap((piece) => {
    const shape = piece.kind === 'purlin' ? sizeAt(made, piece.size)?.shape : undefined;
    return shape === undefined ? [] : [shape];
  });
  return purlinSidesOf(shapes);
}

/** One step of how it is built: its parts from the lines of Parts (`lines`), bolts and torques. */
export function steelBuildOf(
  answer: SteelAnswered,
  lines: readonly SteelPartLine[],
  steps: readonly SteelBuildStep[],
  at: number,
  facts: { readonly cureDays: number; readonly coat: boolean; readonly weld: string },
): SteelBuildView | null {
  const step = steps[at];
  if (step === undefined) return null;
  const { list } = answer;
  const blocks = step === 'blocks' ? list.civil.blocks : 0;
  const holds = fastenedAt(step);
  return {
    step,
    at,
    of: steps.length,
    parts: [
      ...STEEL_BUILD_PARTS[step].flatMap((part) => lines.filter((line) => line.part === part)),
      ...(holds === null ? [] : steelFastenersOf(answer, holds)),
      ...jointPartsOf(list, step),
    ],
    does: buildDoesOf(answer.made, step),
    panels: null,
    ...buildJointsOf(list, step),
    weld: step === 'legs' && list.plates.length > 0 ? facts.weld : null,
    purlins: step === 'purlins' ? purlinsOf(answer) : null,
    cureDays: blocks > 0 ? facts.cureDays : null,
    coatCuts: blocks > 0 && facts.coat ? blocks : null,
    playing: false,
  };
}
