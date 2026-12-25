import { lossMeant } from '../format/digits';
import type { ItemDraft, ItemDraftEvent, ItemFieldFailure } from './item-draft-shapes';
import { brokenOrders, PANEL_SIDE_ENDS, sidesPastEnds } from './spec-orders';
import { specFieldNamed } from './specs';

/**
 * What the add sheet reads of a draft beside the route's own judge: a loss typed without its minus, a
 * size no design takes, figures of one datasheet that do not agree, and which failures a change takes away.
 */

/** A figure as its field means it. A phone's number keys have no minus, so a loss is typed without it. */
export function specFigureMeant(path: string, typed: number): number {
  return specFieldNamed(path)?.belowZero ? lossMeant(typed) : typed;
}

/** The sides a design cannot take, each with its ends; an empty one, or one of 0, fails its own gate. */
export function sideFailures({ kind, spec }: ItemDraft): readonly ItemFieldFailure[] {
  return sidesPastEnds({ ...spec, kind }).map((side) => ({
    path: `spec.${side}`,
    issue: 'range',
    ends: PANEL_SIDE_ENDS,
  }));
}

/**
 * The inverter's volts window typed the wrong way round. Each of its ends is kept as its box is left, so
 * it is said at once, not at the next press.
 */
export function windowFailures({ kind, spec }: ItemDraft): readonly ItemFieldFailure[] {
  const typed = { kind, mppt: { minV: spec['mppt.minV'], maxV: spec['mppt.maxV'] } };
  return brokenOrders(typed)
    .filter(({ field }) => field === 'mppt.maxV')
    .map(({ field, than }) => ({ path: `spec.${field}`, issue: 'exceeds', than }));
}

/** How far a panel's volts times amps may be from its watts, as a share: past it one of them is wrong. Ours. */
const POWER_OFF_SHARE = 0.1;

export interface PanelPowerOff {
  readonly volts: number;
  readonly amps: number;
  /** What the two make, and what was given. */
  readonly makes: number;
  readonly given: number;
}

/** A panel whose volts and amps at full power do not make its watts; `null` where they do, or one is not typed. */
export function panelPowerOff({ kind, spec }: ItemDraft): PanelPowerOff | null {
  const { vmpV: volts, impA: amps, watt: given } = spec;
  if (kind !== 'panel') return null;
  if (typeof volts !== 'number' || typeof amps !== 'number' || typeof given !== 'number')
    return null;
  const makes = Math.round(volts * amps);
  if (volts <= 0 || amps <= 0 || given <= 0) return null;
  return Math.abs(makes - given) > given * POWER_OFF_SHARE ? { volts, amps, makes, given } : null;
}

/** The body's path an event changes; `null` for one that changes no field. */
function pathOf(event: ItemDraftEvent): string | null {
  switch (event.type) {
    case 'brand':
    case 'model':
      return event.type;
    case 'spec':
      return `spec.${event.path}`;
    case 'scheme':
    case 'reference':
      return `certifications.${event.scheme}`;
    case 'price':
      return 'rate.amount';
    case 'kind':
    case 'unfold':
      return null;
  }
}

/**
 * The failures a change leaves: the ones of the field that changed go, and those that compare another
 * field with it; the next press judges them again. Another kind has other fields: all of its spec's go.
 */
export function failuresAfter(
  failures: readonly ItemFieldFailure[],
  event: ItemDraftEvent,
): readonly ItemFieldFailure[] {
  if (event.type === 'kind') return failures.filter(({ path }) => !path.startsWith('spec.'));
  const changed = pathOf(event);
  return failures.filter(({ path, than }) => path !== changed && `spec.${than}` !== changed);
}
