import {
  filledCells,
  type StudioDocument,
  type WiringFoot,
  type WiringStepState,
} from '@raylinea/domain';
import type { WiringChanged } from './use-wiring-changed';
import type { WiringWorks } from './use-wiring-works';
import { wiringBarOf } from './wiring-bar-view';
import { faultsShown } from './wiring-fault-shown';
import type { WiringFootShown, WiringSaid, WiringScreen } from './wiring-screen-view';

/** The Wiring step's foot (`T-M05-006`): what stands at rest, what is in hand over it, and what Esc closes. */

/** The panels of a design. */
export const panelsIn = (document: StudioDocument | null): number =>
  (document?.panels?.rows ?? []).reduce((sum, row) => sum + filledCells(row).length, 0);

interface RestAt {
  readonly wired: boolean;
  readonly offering: boolean;
  readonly editable: boolean;
}

/** What the step says in the bar's place: no wiring and no offer, or what the panels did to it. */
function saidOf(
  panels: number,
  { wired, offering, editable }: RestAt,
  changed: WiringChanged | null,
): WiringSaid | null {
  if (panels === 0) return { kind: 'no_panels' };
  if (offering) return null;
  if (wired) return changed === null ? null : { kind: 'changed', ...changed };
  return { kind: 'none', panels, choose: editable };
}

/** What stands while no part is open: the bar, the line without a wiring, and what waits for a look. */
export function restOf(
  at: RestAt & {
    readonly here: boolean;
    readonly works: WiringWorks | null;
    readonly panels: number;
    readonly changed: WiringChanged | null;
  },
  foot: WiringFootShown | null,
): Pick<WiringScreen, 'bar' | 'said' | 'toCheck'> {
  const { here, wired, offering, works, panels, changed } = at;
  const bar = here && wired && foot === null && works !== null;
  return {
    bar: bar ? wiringBarOf(works) : null,
    said: here ? saidOf(panels, at, changed) : null,
    toCheck: offering ? 0 : works === null ? 0 : faultsShown(works).length,
  };
}

/** What stands at the foot over the bar; the string in it, the cable, the number: what the acts change. */
export const inHandOf = (foot: WiringFoot | null) => ({
  thing: foot?.kind === 'move' ? foot.thing : null,
  string: foot?.kind === 'string' ? foot.string : null,
  cable: foot?.kind === 'cable' ? foot.cable : null,
  number: foot?.kind === 'number' ? foot.number : null,
  place: foot?.kind === 'place' ? foot.to : null,
});

/** What Esc and the phone's back do: a new offer closes, a part closes, or the way leads back. */
export function backOf(state: WiringStepState, foot: WiringFoot | null, leadsBack: boolean) {
  if (foot === null) return state.renewing ? 'offer' : null;
  return state.feet.length === 1 && leadsBack ? 'rest' : 'close';
}
