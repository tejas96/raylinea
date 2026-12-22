import { type FaultKind, faultTone, type WiringFault } from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import type { FaultShown } from './wiring-parts-shown';

/** A fault with its tone, for the page that says it. */
export const faultShown = (fault: WiringFault): FaultShown => ({
  fault,
  tone: faultTone(fault),
  all: false,
});

/** What every inverter may have in the same way: it is one thing to look at then, not one for each. */
const SHARED: readonly FaultKind[] = ['three_phase', 'one_phase', 'other_volts', 'full', 'big'];

/** All that is wrong, as a person counts it. */
export function faultsShown({ faults, read }: Pick<WiringWorks, 'faults' | 'read'>) {
  const boxes = read.boxes.length;
  const all = SHARED.filter(
    (kind) => boxes > 1 && faults.filter((fault) => fault.kind === kind).length === boxes,
  );
  return faults.flatMap((fault, i): FaultShown[] => {
    if (!all.includes(fault.kind)) return [faultShown(fault)];
    const first = faults.findIndex(({ kind }) => kind === fault.kind) === i;
    return first ? [{ ...faultShown(fault), all: true }] : [];
  });
}
