import { LEAK_GUARDS } from './device-sheets';
import type { ChecksAsk, WiringCheck } from './wiring-check-kinds';
import { acSurgeWaysOf, dcBoxesOf, leakBoardsOf, leakGuardOf, surgeInside } from './wiring-guards';
import { surgeAskedOf } from './wiring-protect';

type ChecksMade = NonNullable<ChecksAsk['made']>;

/** The lines of *Checks* on what guards the wiring: its SPDs, its DC boxes and isolators, and what opens on a leak. */

/**
 * The panels' side. A DC box holds the isolator and the SPD, so an inverter with one has no line for its own
 * isolator; and a combiner holds those of its strings, which its own line says.
 */
export function dcGuardChecks(
  { read, rules }: ChecksAsk,
  { cables, worked }: ChecksMade,
): readonly WiringCheck[] {
  const boxed = new Set(dcBoxesOf({ read, cables, worked }).map(({ load }) => load.box.id));
  const combined = new Set(cables.combinerStands.map(({ box }) => box));
  const strung = new Set(
    read.boxes.flatMap(({ box, strings }) => (strings.length > 0 ? box.id : [])),
  );
  const fed = worked.boxes.filter(({ box }) => strung.has(box));
  const alone = fed.filter(({ box }) => !combined.has(box));
  const open = alone.filter(({ box }) => !boxed.has(box));
  const surge: WiringCheck = {
    kind: 'surge_dc',
    type: surgeAskedOf(worked),
    pastM: rules.facts.surge.bothEndsPastM,
    bothEnds: alone.some(({ surgeDcBoth }) => surgeDcBoth),
    // With no DC box before them, what the inverters have inside is enough.
    inside: boxed.size === 0,
  };
  return [
    ...(alone.length > 0 ? [surge] : []),
    ...(boxed.size > 0 ? [{ kind: 'dc_box', count: boxed.size } as const] : []),
    ...(open.length > 0
      ? [{ kind: 'dc_switch', beside: open.filter(({ dcSwitch }) => dcSwitch).length } as const]
      : []),
    ...(fed.some(({ insideSwitch }) => insideSwitch) ? [{ kind: 'dc_inside' } as const] : []),
  ];
}

/** The SPDs of the grid's side. */
export function acSurgeCheck(
  { read, wiring, rules }: ChecksAsk,
  { worked }: ChecksMade,
): WiringCheck {
  const asked = surgeAskedOf(worked);
  const specs = new Map(read.boxes.map(({ box, spec }) => [box.id, spec]));
  const { far, unknown } = acSurgeWaysOf(wiring, worked, rules.facts);
  const boxes = worked.boxes.filter(({ box }) => far.has(box));
  const inside = boxes.every(({ box }) => surgeInside(specs.get(box)?.surgeAc, asked));
  const own = inside ? 'inside' : 'beside';
  const farEnd = boxes.length === 0 ? 'board' : own;
  return {
    kind: 'surge_ac',
    type: asked,
    pastM: rules.facts.surge.bothEndsPastM,
    at: wiring.grid === 'none' ? 'board' : 'meter',
    inverter: far.size > 0 ? farEnd : null,
    unknown,
  };
}

/** What opens on a leak to earth in the ACDBs, each kind once: an RCCB, and past its largest a relay. */
export function leakChecks({ wiring, rules }: ChecksAsk): readonly WiringCheck[] {
  const guards = new Set(
    leakBoardsOf(wiring, rules.facts).map((from) => leakGuardOf(wiring, rules.facts, from)),
  );
  return LEAK_GUARDS.flatMap((guard) =>
    guards.has(guard) ? [{ kind: 'leak', guard } as const] : [],
  );
}
