import { type WiringCheck, wiringChecksOf } from '@raylinea/domain';
import type { WiringFacts } from './use-wiring-facts';
import type { WiringWorks } from './use-wiring-works';
import type { CheckRow, ChecksView } from './wiring-checks-shown';
import { faultsShown } from './wiring-fault-shown';
import { footOpens } from './wiring-foot-of';
import { footOfCheck, footOfFault, footOfOffered } from './wiring-open-acts';

/** What the lists of the step are read from. */
interface ListFrom {
  readonly works: WiringWorks;
  readonly facts: Pick<WiringFacts, 'saltKm' | 'overRod' | 'supply' | 'airOurs' | 'rules'>;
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

/** Amber where a person must look at it, though nothing holds the way on. */
function toneOf(check: WiringCheck): CheckRow['tone'] {
  switch (check.kind) {
    case 'cold':
      return check.ours === null ? null : 'amber';
    case 'input':
    case 'small':
      return check.over === null ? null : 'amber';
    case 'battery_cable':
      return check.askPort ? 'amber' : null;
    case 'la_low':
      return 'amber';
    default:
      return null;
  }
}

/** The load is a fact of the site, so it is told there; another number leads to its own part, where it has one. */
function leadsOf(check: WiringCheck, { works, stands, editable }: ListFrom): CheckRow['leads'] {
  if (check.kind === 'no_load') return editable ? 'site' : null;
  const foot = footOfCheck(check, works);
  return foot !== null && footOpens(foot, { stands, editable }) ? 'step' : null;
}

/** Every number an engineer looks at, with where a press on it leads. */
export function checkRowsOf(from: ListFrom): readonly CheckRow[] {
  const { works, facts } = from;
  const { document, wiring, read, worked, cables } = works;
  const { saltKm, overRod, supply, airOurs, rules } = facts;
  return wiringChecksOf({
    ...{ document, wiring, read, saltKm, overRod, supply, airOurs, rules },
    made: cables === null || worked === null ? null : { cables, worked },
  }).map((check): CheckRow => ({ check, tone: toneOf(check), leads: leadsOf(check, from) }));
}

/** Whether the lines on the cables and what guards them are still worked out, or could not be. */
export function waitsOf({ works }: ListFrom): ChecksView['waits'] {
  if (works.failed) return 'failed';
  return works.worked === null ? 'coming' : null;
}

/**
 * The air a person typed, for the list of what is wrong: it may be what made a string too long, and while
 * something is red the list of checks, where it is typed, is not on the screen.
 */
export function typedAirOf(from: ListFrom): readonly CheckRow[] {
  if (from.works.wiring.air.from !== 'typed') return [];
  return checkRowsOf(from).filter(({ check }) => check.kind === 'cold');
}
