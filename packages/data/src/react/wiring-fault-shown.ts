import {
  cableNamed,
  type FaultKind,
  faultTone,
  type ModelId,
  type WiringFault,
} from '@raylinea/domain';
import type { WiringWorks } from './use-wiring-works';
import { inverterNamed } from './wiring-inverter-name';
import type { FaultShown } from './wiring-parts-shown';

/** A fault with its tone, for the page that says it. */
export const faultShown = (fault: WiringFault): FaultShown => ({
  fault,
  tone: faultTone(fault),
  all: false,
  many: 1,
  of: null,
});

/** What strings may have in the same way, inverters, or combiner boxes; `null` for a fault of anything else. */
const likeOf = (fault: WiringFault): string | null => {
  if ('box' in fault) return fault.kind;
  if (fault.kind === 'string') return fault.fault;
  if (fault.kind === 'shaded') return fault.kind;
  if (fault.kind !== 'loses') return null;
  if (fault.string !== null) return fault.kind;
  return cableNamed(fault.cable)?.of === 'combiner' ? 'combiner_loses' : null;
};
/** So many strings with one fault are one line, and so are so many inverters or combiner boxes. */
const LIKE_FROM = 3;

/** What every inverter may have in the same way: it is one thing to look at then, not one for each. */
const SHARED: readonly FaultKind[] = [
  'three_phase',
  'one_phase',
  'other_volts',
  'full',
  'big',
  'too_big',
];

/** The missing number is one of a model, so each model says it once; with several of them each is named. */
function guessedOnce({ faults, read }: Pick<WiringWorks, 'faults' | 'read'>) {
  const first = new Map<ModelId, WiringFault>();
  for (const fault of faults) {
    const model = fault.kind === 'guessed' ? read.boxes[fault.box - 1]?.model : undefined;
    if (model !== undefined && !first.has(model.id)) first.set(model.id, fault);
  }
  return (fault: Extract<WiringFault, { readonly kind: 'guessed' }>): FaultShown[] => {
    const model = read.boxes[fault.box - 1]?.model;
    if (model === undefined) return [faultShown(fault)];
    if (first.get(model.id) !== fault) return [];
    return [{ ...faultShown(fault), of: first.size > 1 ? inverterNamed(model) : null }];
  };
}

/** All that is wrong, as a person counts it. */
export function faultsShown({ faults, read }: Pick<WiringWorks, 'faults' | 'read'>) {
  const boxes = read.boxes.length;
  const guessed = guessedOnce({ faults, read });
  const all = SHARED.filter(
    (kind) => boxes > 1 && faults.filter((fault) => fault.kind === kind).length === boxes,
  );
  return faults.flatMap((fault, i): FaultShown[] => {
    if (fault.kind === 'guessed') return guessed(fault);
    if (all.includes(fault.kind)) {
      const first = faults.findIndex(({ kind }) => kind === fault.kind) === i;
      return first ? [{ ...faultShown(fault), all: true }] : [];
    }
    const like = likeOf(fault);
    const many = like === null ? 1 : faults.filter((each) => likeOf(each) === like).length;
    if (many < LIKE_FROM) return [faultShown(fault)];
    const first = faults.findIndex((each) => likeOf(each) === like) === i;
    return first ? [{ ...faultShown(fault), many }] : [];
  });
}
