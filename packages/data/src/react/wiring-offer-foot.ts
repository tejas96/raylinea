import type { WiringStepState } from '@raylinea/domain';
import type { SupplySaving } from './use-supply-save';
import { offerViewOf } from './wiring-offer-view';
import type { WiringFootShown } from './wiring-screen-view';

/** The offer, or the meter's question before the first one: the one part that stands there by itself. */
export function offerFootOf(
  offering: boolean,
  supply: SupplySaving,
  from: Parameters<typeof offerViewOf>[0] & {
    readonly state: Pick<WiringStepState, 'phaseLater'>;
    readonly offGrid: boolean;
    readonly onePhaseMostKw: number | null;
  },
): WiringFootShown | null {
  if (!offering) return null;
  const { phases, state, over, offGrid } = from;
  const asksMeter = phases === null && !state.phaseLater && !over && !offGrid;
  const { pending, failure } = supply;
  if (asksMeter) return { kind: 'meter', now: null, inOffer: true, pending, failure };
  const offer = offerViewOf(from);
  if (offer.none?.why === 'one_phase' && from.onePhaseMostKw !== null) {
    const phases = { mostKw: from.onePhaseMostKw, panels: offer.panels, stay: null, more: false };
    return { kind: 'phases', phases, inOffer: true, pending: pending || offer.working, failure };
  }
  return { kind: 'offer', offer, pending, failure };
}
