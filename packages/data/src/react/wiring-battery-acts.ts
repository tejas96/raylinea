import type { StudioDocument, WiringFoot } from '@raylinea/domain';
import type { WiringBatteryRead } from './use-wiring-battery';
import { type WiringActs, wiringChange } from './wiring-now';
import type { WiringMoves } from './wiring-screen-view';

/**
 * What the cards of a battery do (`T-M05-006`, `E11` `E33` `E42`). A press on one shows it on the house and
 * saves nothing; the yes is one Undo step.
 */
export function wiringBatteryActs(
  acts: WiringActs & {
    readonly document: StudioDocument | null;
    readonly offering: boolean;
    /** The part at the foot. */
    readonly foot: WiringFoot | null;
    readonly read: WiringBatteryRead;
  },
): Pick<WiringMoves, 'battery' | 'batteryUse' | 'offGrid'> {
  const { document, offering, foot, read, dispatch } = acts;
  const card =
    foot?.kind === 'battery' || foot?.kind === 'hybrid' || foot?.kind === 'batteries' ? foot : null;
  const { looked, draft } = read;
  return {
    battery: (tile) => {
      if (offering) {
        if (tile !== 'none') dispatch({ type: 'battery', pick: tile.pick });
        return;
      }
      if (card === null) return;
      const { box } = card;
      if (tile === 'none') {
        dispatch({ type: 'over', foot: { kind: 'battery', box, pick: 'none' } });
        return;
      }
      const { pick, fits } = tile;
      // The list goes with a pick from it: its × would lead back to it.
      if (card.kind === 'batteries') dispatch({ type: 'close' });
      const swaps = fits === 'with_hybrid' && box !== null;
      dispatch({
        type: 'over',
        foot: swaps ? { kind: 'hybrid', box, pick } : { kind: 'battery', box, pick },
      });
    },
    batteryUse: () => {
      if (card === null) return;
      if (card.kind === 'battery' && card.box !== null && looked?.hybrid != null) {
        const { key, count } = looked;
        dispatch({ type: 'over', foot: { kind: 'hybrid', box: card.box, pick: { key, count } } });
        return;
      }
      if (draft === null) return;
      // It is of the wiring it was looked at on: a change since then makes a new one first.
      const done = wiringChange(acts, (_wiring, now) =>
        document !== null && now.wiring === document.wiring && now.panels === document.panels
          ? draft
          : null,
      );
      if (done) dispatch({ type: 'rest' });
    },
    offGrid: (offGrid) => dispatch({ type: 'off_grid', offGrid }),
  };
}
