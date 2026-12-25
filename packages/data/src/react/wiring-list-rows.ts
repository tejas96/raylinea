import { wiringChecksOf } from '@raylinea/domain';
import type { WiringFacts } from './use-wiring-facts';
import type { WiringWorks } from './use-wiring-works';
import { faultsShown } from './wiring-fault-shown';
import { footOpens } from './wiring-foot-of';
import { footOfCheck, footOfFault, footOfOffered } from './wiring-open-acts';
import type { CheckRow } from './wiring-screen-view';

/** What the lists of the step are read from. */
interface ListFrom {
  readonly works: WiringWorks;
  readonly facts: WiringFacts;
  readonly editable: boolean;
  /** The wiring that stands is on the screen, and not an offer. */
  readonly stands: boolean;
}

/** Every fault with where a press on it leads, for this person now. */
export function faultRowsOf({ works, stands, editable }: ListFrom) {
  const leads = stands ? footOfFault : footOfOffered;
  const faults = faultsShown(works).map((shown) => ({
    ...shown,
    leads: editable && leads(shown, works) !== null,
  }));
  return { faults, count: works.wiring.boxes.length };
}

/** Every number an engineer looks at, with where a press on it leads. */
export function checkRowsOf({ works, facts, stands, editable }: ListFrom): readonly CheckRow[] {
  const { document, wiring, read, worked, cables } = works;
  const { saltKm, supply, airOurs, rules } = facts;
  return wiringChecksOf({
    ...{ document, wiring, read, saltKm, supply, airOurs, rules },
    made: cables === null || worked === null ? null : { cables, worked },
  }).map((check): CheckRow => {
    const leads = footOfCheck(check, works);
    const tone = check.kind === 'cold' && check.ours !== null ? 'amber' : null;
    return { check, tone, leads: leads !== null && footOpens(leads, { stands, editable }) };
  });
}

/**
 * The air a person typed, for the list of what is wrong: it may be what made a string too long, and while
 * something is red the list of checks, where it is typed, is not on the screen.
 */
export function typedAirOf(from: ListFrom): readonly CheckRow[] {
  if (from.works.wiring.air.from !== 'typed') return [];
  return checkRowsOf(from).filter(({ check }) => check.kind === 'cold');
}
