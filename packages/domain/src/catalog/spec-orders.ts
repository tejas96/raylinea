import { PANEL_SIDE_MAX_MM, PANEL_SIDE_MIN_MM } from '../studio/panels';
import type { SpecPath } from './spec-shapes';
import type { ComponentKind } from './vocabulary';

/**
 * A gate between two fields, filed on the one that must be the larger: it `exceeds` the other, or
 * is `atLeast` it, where an equal value passes.
 */
interface FieldOrder<Path extends SpecPath = SpecPath> {
  readonly field: Path;
  readonly rule: 'exceeds' | 'atLeast';
  readonly than: Path;
}

const ORDERS: { readonly [Kind in ComponentKind]: readonly FieldOrder<SpecPath<Kind>>[] } = {
  panel: [
    { field: 'lengthMm', rule: 'exceeds', than: 'widthMm' },
    { field: 'vocV', rule: 'exceeds', than: 'vmpV' },
    { field: 'iscA', rule: 'exceeds', than: 'impA' },
  ],
  inverter: [
    { field: 'mppt.maxV', rule: 'exceeds', than: 'mppt.minV' },
    { field: 'maxDcV', rule: 'atLeast', than: 'mppt.maxV' },
    { field: 'fullPowerMaxV', rule: 'exceeds', than: 'fullPowerMinV' },
    // With none of them big, they are the `mppt` themselves.
    { field: 'mppt.count', rule: 'exceeds', than: 'smallInputs.count' },
    { field: 'battery.maxV', rule: 'exceeds', than: 'battery.minV' },
  ],
  battery: [{ field: 'maxV', rule: 'exceeds', than: 'minV' }],
  micro_inverter: [
    { field: 'maxV', rule: 'exceeds', than: 'minV' },
    { field: 'maxPanelW', rule: 'atLeast', than: 'minPanelW' },
  ],
  optimiser: [
    { field: 'maxV', rule: 'exceeds', than: 'minV' },
    { field: 'maxInString', rule: 'atLeast', than: 'minInString' },
  ],
};

/** What a spec says at a dotted path; `undefined` where it says nothing. */
export function specValueAt(spec: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (value === null || typeof value !== 'object') return undefined;
    return Object.entries(value).find(([name]) => name === key)?.[1];
  }, spec);
}

const isQuantity = (value: unknown): value is number => typeof value === 'number' && value > 0;

/**
 * The orders a spec breaks, also one not read whole: an order holds until both its facts are told.
 * A value that is no quantity fails its own gate, and says nothing of the other field.
 */
export function brokenOrders(spec: { readonly kind: ComponentKind }): readonly FieldOrder[] {
  return ORDERS[spec.kind].filter(({ field, rule, than }) => {
    const larger = specValueAt(spec, field);
    const smaller = specValueAt(spec, than);
    if (!isQuantity(larger) || !isQuantity(smaller)) return false;
    return rule === 'exceeds' ? larger <= smaller : larger < smaller;
  });
}

/** A panel's side, from the first length a design lays to the last: past them it could never be used. */
export const PANEL_SIDE_ENDS = { min: PANEL_SIDE_MIN_MM, max: PANEL_SIDE_MAX_MM };
const PANEL_SIDES = ['lengthMm', 'widthMm'] as const;

/** The sides of a panel no design can lay. One of 0 or less, or not told, fails its own gate. */
export function sidesPastEnds(spec: {
  readonly kind: ComponentKind;
}): readonly (typeof PANEL_SIDES)[number][] {
  if (spec.kind !== 'panel') return [];
  return PANEL_SIDES.filter((side) => {
    const mm = specValueAt(spec, side);
    return isQuantity(mm) && (mm < PANEL_SIDE_ENDS.min || mm > PANEL_SIDE_ENDS.max);
  });
}
