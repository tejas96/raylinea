import {
  type FaultKind,
  filledCells,
  optimisedPanels,
  panelKey,
  type StringId,
  type StudioDocument,
  type WiringFoot,
  type WiringStepState,
} from '@raylinea/domain';
import type { WiringChanged } from './use-wiring-changed';
import type { WiringWorks } from './use-wiring-works';
import { chipOf, wiringBarOf } from './wiring-bar-view';
import { faultsShown } from './wiring-fault-shown';
import type { FaultShown } from './wiring-parts-shown';
import type {
  WiringFootShown,
  WiringNewsRead,
  WiringSaid,
  WiringScreen,
} from './wiring-screen-view';

/** The Wiring step's foot: what stands at rest, what is in hand over it, and what Esc closes. */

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
  news: WiringNewsRead | null,
  won: Extract<WiringSaid, { readonly kind: 'parts' }> | null,
): WiringSaid | null {
  if (panels === 0) return { kind: 'no_panels' };
  if (offering) return null;
  if (wired && won !== null) return won;
  if (wired && changed !== null) return { kind: 'changed', ...changed };
  if (wired) return news === null ? null : { kind: 'news', ...news };
  return { kind: 'none', panels, choose: editable };
}

/** The parts under a string's panels, said once after they went there; `null` where an Undo took them. */
function wonOf(works: WiringWorks | null, won: StringId | null) {
  const mine = works?.read.strings.find(({ string }) => string.id === won);
  if (works === null || mine === undefined) return null;
  const under = optimisedPanels(works.wiring);
  const count = mine.panels.filter((panel) => under.has(panelKey(panel))).length;
  return count === 0 ? null : { kind: 'parts' as const, count, string: chipOf(mine) };
}

/** The red faults: what holds the way on. */
export const redOf = (works: WiringWorks): number =>
  faultsShown(works).filter(({ tone }) => tone === 'red').length;

/** The site's own warnings: what the power company, the meter or an engineer must still settle. */
const SITE_WARNS: ReadonlySet<FaultKind> = new Set([
  ...(['over_load', 'one_phase_meter', 'phase_gap', 'transformer'] as const),
]);

/** Those a person may go past: they show in the steps after Wiring too, so nobody forgets them. */
export const siteWarnsOf = (works: WiringWorks): readonly FaultShown[] =>
  faultsShown(works).filter(({ fault, tone }) => tone !== 'red' && SITE_WARNS.has(fault.kind));

/** What stands while no part is open: the bar, the line without a wiring, and what waits for a look. */
export function restOf(
  at: RestAt & {
    readonly here: boolean;
    readonly works: WiringWorks | null;
    readonly panels: number;
    readonly changed: WiringChanged | null;
    readonly news: WiringNewsRead | null;
    /** The string that got parts under its panels just now. */
    readonly won: StringId | null;
  },
  foot: WiringFootShown | null,
): Pick<WiringScreen, 'bar' | 'said' | 'toCheck'> {
  const { here, wired, offering, works, panels, changed, news } = at;
  const bar = here && wired && panels > 0 && foot === null && works !== null;
  return {
    bar: bar ? wiringBarOf(works) : null,
    said: here ? saidOf(panels, at, changed, news, wonOf(works, at.won)) : null,
    toCheck:
      offering || works === null || panels === 0
        ? 0
        : changed === null
          ? redOf(works) + siteWarnsOf(works).length
          : changed.strings.length + changed.gone,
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
export function backOf(
  state: WiringStepState,
  foot: WiringFoot | null,
  shown: WiringFootShown | null,
  leadsBack: boolean,
) {
  // The meter's question in the offer's place: the way back is what its × does, the offer itself.
  if (foot === null && shown?.kind === 'meter') return 'close';
  if (foot === null) return state.renewing ? 'offer' : null;
  return state.feet.length === 1 && leadsBack ? 'rest' : 'close';
}
