import {
  STEEL_BUILD_PARTS,
  STEEL_BUILD_STEPS,
  STEEL_FASTENED_STEP,
  type SteelBuildStep,
} from './steel-build';
import { fastenedOf } from './steel-fastened';
import { castAnchorsOf } from './steel-list-feet';
import { BAR_PART, SPOT_PART } from './steel-list-lines';
import { barKindOf, type SteelMade, type SteelSpotKind, spotKindOf } from './steel-maker';
import type { SteelBarKind, SteelPartName } from './steel-parts';

/**
 * Which step of how it is built puts up each part the maker made: the app's 3D and the crew's paper read it
 * here, so the two never differ. A step with no part on a roof is left out.
 */

/** The step each line of Parts goes up in. */
const PART_STEP = new Map<SteelPartName, SteelBuildStep>(
  STEEL_BUILD_STEPS.flatMap((step) => STEEL_BUILD_PARTS[step].map((part) => [part, step] as const)),
);

/** The bars Parts counts in metres apart, by the line they stand on there. */
const BAR_METRES: Partial<Record<SteelBarKind, SteelPartName>> = { rod: 'rod', shield: 'shield' };

/**
 * The small parts Parts counts from the list rather than one by one: a plate comes welded to its leg,
 * an anchor is set in the slab under it as the leg stands — a J-bolt is cast in its block — a leg's
 * bolt goes up with the rafter it holds, a bolt through a panel with the clamps, a hanger bolt and a
 * fixing of a rail's foot with its foot. A clamp point with no rib is a mark, never built.
 */
const SPOT_LISTED: Partial<Record<SteelSpotKind, SteelBuildStep>> = {
  plate: 'legs',
  anchor: 'legs',
  bolt: 'rafters',
  brace_bolt: 'braces',
  panel_bolt: 'clamps',
  screw: 'feet',
  hanger: 'feet',
  purlin_screw: 'feet',
  j_hook: 'feet',
  coach_screw: 'feet',
};

/** A step's place in the order of work. */
export const buildPlaceOf = (step: SteelBuildStep): number => STEEL_BUILD_STEPS.indexOf(step);

/** The line of Parts that a kind of bar stands on; `null`: on none. */
export const barPartOf = (kind: SteelBarKind): SteelPartName | null =>
  BAR_PART[kind] ?? BAR_METRES[kind] ?? null;

/** The step that puts up a kind of bar; `null`: none of the order of work. */
export function barStepOf(kind: SteelBarKind): SteelBuildStep | null {
  const part = barPartOf(kind);
  return part === null ? null : (PART_STEP.get(part) ?? null);
}

/** The step that puts up a kind of small part: the legs for each anchor. `buildOrderOf` moves a J-bolt cast in its block to the blocks. */
export function spotStepOf(kind: SteelSpotKind): SteelBuildStep | null {
  const part = SPOT_PART[kind];
  return part === null ? (SPOT_LISTED[kind] ?? null) : (PART_STEP.get(part) ?? null);
}

/** A part no step of the order of work puts up. */
export const NO_STEP = -1;

/** Each bar's and each small part's step, by its place in the order of work (`buildPlaceOf`). */
export interface BuildOrder {
  readonly bars: Int8Array;
  readonly spots: Int8Array;
}

/** Worked out once a steel. */
const stepsKnown = new WeakMap<SteelMade, BuildOrder>();
export function buildOrderOf(made: SteelMade): BuildOrder {
  const known = stepsKnown.get(made);
  if (known !== undefined) return known;
  const at = (step: SteelBuildStep | null) => (step === null ? NO_STEP : buildPlaceOf(step));
  const bars = Int8Array.from({ length: made.bars.count }, (_, i) => {
    const kind = barKindOf(made.bars.kind[i] as number);
    return at(kind === null ? null : barStepOf(kind));
  });
  const spots = Int8Array.from({ length: made.spots.count }, (_, i) => {
    const kind = spotKindOf(made.spots.kind[i] as number);
    return at(kind === null ? null : spotStepOf(kind));
  });
  // The anchors that are J-bolts cast in their block stand with it.
  for (const i of castAnchorsOf(made)) spots[i] = at('blocks');
  // A cleat, a joint plate and an inner sleeve go up with the bar they hold.
  for (const row of made.rows) {
    const holdsOf = fastenedOf(made, row);
    for (let i = row.spots[0]; i < row.spots[1]; i++) {
      const holds = holdsOf(i);
      if (holds !== null) spots[i] = at(STEEL_FASTENED_STEP[holds]);
    }
  }
  const steps = { bars, spots };
  stepsKnown.set(made, steps);
  return steps;
}

/** The steps this steel has, in the order of work: the panels always last. */
export function buildStepsOf(made: SteelMade): readonly SteelBuildStep[] {
  const { bars, spots } = buildOrderOf(made);
  const has = new Set<number>([buildPlaceOf('panels')]);
  for (const one of bars) has.add(one);
  for (const one of spots) has.add(one);
  return STEEL_BUILD_STEPS.filter((step) => has.has(buildPlaceOf(step)));
}
