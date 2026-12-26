import {
  type FoundObject,
  OBJECT_KIND_FACTS,
  type ObjectsStepState,
  objectFoundGroup,
  objectKindOf,
  type SiteObject,
} from '@raylinea/domain';
import type { ObjectsNote } from './objects-note-view';
import type { FoundRead } from './objects-screen-of';
import type { ObjectPicked } from './objects-screen-view';

/** What the foot says in the Objects step: one note at a time, or none. */

/** Check one by one says a found thing's height roughly: to a tenth of a metre. */
const TENTHS = 10;

/** The note the job in hand or the picked thing gives: placing, the design full, a roof part, check one by one. */
function noteInHand(
  state: ObjectsStepState,
  offered: readonly FoundObject[],
  full: boolean,
  picked: ObjectPicked | null,
  checkTotal: number,
  bumpKey: string | null,
): ObjectsNote | null {
  if (full) return { kind: 'full' };
  if (state.job?.kind === 'placing') return { kind: 'placing', what: state.job.what };
  if (state.said === 'no_copy') return { kind: 'no_copy' };
  if (state.said === 'locked' && picked?.locked === true) return { kind: 'locked' };
  if (picked?.found !== true) return null;
  if (OBJECT_KIND_FACTS[picked.kind].inRoofStep === true) {
    return { kind: 'roof_part', what: picked.kind };
  }
  if (bumpKey !== null && picked.id === `found:${bumpKey}`) {
    const { kind, width, height } = picked;
    return { kind: 'bump', what: kind, widthM: width.metres, heightM: height.metres };
  }
  if (!state.checking) return null;
  const thing = offered.find((each) => `found:${each.key}` === picked.id);
  // Each answer takes one from the offered: the one in hand is the next of the total.
  const of = Math.max(checkTotal, offered.length);
  return thing === undefined
    ? null
    : {
        kind: 'checking',
        at: of - offered.length + 1,
        of,
        what: thing.kind,
        heightM: Math.round(thing.height * TENTHS) / TENTHS,
        check: !thing.sure,
      };
}

/**
 * The note the finder gives once, when the step opens: what it found, nothing, or no data. `flat`: the
 * finder never sees old panels, as they lie flat, and none is on the design yet.
 */
function noteOfFinds(
  offered: readonly FoundObject[],
  found: FoundRead,
  flat: boolean,
): ObjectsNote | null {
  if (found.kind === 'empty') return { kind: 'no_height_data', flat };
  if (found.kind !== 'ready') return null;
  const real = offered.filter((thing) => OBJECT_KIND_FACTS[thing.kind].inRoofStep !== true);
  if (real.length === 0) return found.value.length === 0 ? { kind: 'nothing_found', flat } : null;
  const counts = { trees: 0, neighbours: 0, tanks: 0, others: 0 };
  for (const thing of real) counts[objectFoundGroup(thing.kind)] += 1;
  return { kind: 'found', counts, flat };
}

/** The foot's one note in the Objects step; `null` with nothing to say. */
export function noteOf(input: {
  state: ObjectsStepState;
  offered: readonly FoundObject[];
  found: FoundRead;
  full: boolean;
  picked: ObjectPicked | null;
  /** How many found things Check one by one started with. */
  checkTotal: number;
  /** The finder's key of the bump a tap named (frame 8); `null` with none. */
  bumpKey: string | null;
  /** The design holds as many things as it can (`OBJECTS_MAX`): nothing found is offered to add. */
  atCap: boolean;
  /** The things on the design: once one is old panels, nobody is asked about them. */
  placed: readonly SiteObject[];
}): ObjectsNote | null {
  const { state, offered, found, full, picked, checkTotal, bumpKey, atCap, placed } = input;
  // At the cap a found thing picked says so at once, never offering a Keep that cannot keep.
  const fullNow = full || (atCap && picked?.found === true);
  const inHand = noteInHand(state, offered, fullNow, picked, checkTotal, bumpKey);
  if (inHand !== null || state.foundSeen) return inHand;
  // The Found note counts what the finder found: a bump a tap named is not among it. At the cap
  // the note says the design is full in its place, so Add all is never offered to fail.
  const finds = noteOfFinds(
    offered.filter((thing) => thing.key !== bumpKey),
    found,
    !atCap && !placed.some((thing) => objectKindOf(thing.kind) === 'old_panels'),
  );
  return atCap && finds?.kind === 'found' ? { kind: 'full' } : finds;
}
