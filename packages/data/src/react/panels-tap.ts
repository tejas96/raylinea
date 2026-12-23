import type { placeMoves } from './panels-place-moves';
import type { PanelsMoves } from './panels-screen-view';
import type { CardNow } from './use-panel-card';
import type { usePanelCatalog } from './use-panel-catalog';
import type { usePanelLayouts } from './use-panel-layouts';
import type { usePanelsAdd } from './use-panels-add';
import type { PanelsPlace, usePanelsAround } from './use-panels-place';
import type { usePanelsSafety } from './use-panels-safety';
import type { usePanelsSun } from './use-panels-sun';
import type { useRowHand } from './use-row-hand';

/** What a tap on the model means in the Panels step, and what is asked again after a failure. */

/** A tap on the model: where people come up, a row, or why a place is empty; it is the step's always. */
export function tappedOn(
  step: {
    readonly around: Pick<ReturnType<typeof usePanelsAround>, 'showsWay'>;
    readonly editable: boolean;
    /** The card stands at the foot, or something it opened. */
    readonly offered: boolean;
    readonly place: ReturnType<typeof placeMoves>;
    readonly rowHand: ReturnType<typeof useRowHand>;
    readonly safety: ReturnType<typeof usePanelsSafety>;
    readonly sunOn: Pick<ReturnType<typeof usePanelsSun>, 'open' | 'tapped'>;
    readonly adding: Pick<ReturnType<typeof usePanelsAdd>, 'adding' | 'tapped'>;
  },
  ...[sight, near, scale]: Parameters<PanelsMoves['tapAt']>
): true {
  if (step.sunOn.open) {
    step.sunOn.tapped(sight);
    return true;
  }
  if (!step.editable) return true;
  if (step.adding.adding) step.adding.tapped(sight);
  else if (step.safety.draw !== null) step.safety.moves.drawTap(sight, scale);
  else if (step.around.showsWay) step.place.wayUpAt(sight);
  // An offer stands open: a thumb on the map never throws it away. × and Back close it.
  else if (step.offered) return true;
  else if (!step.rowHand.tapped(sight, near) && !step.safety.tapped(sight, scale)) {
    step.place.askWhy(sight, scale);
  }
  return true;
}

/** Something on the screen speaks of the edges with no wall: the card's line, or a stair room's top. */
export const speaksOfEdges = (card: CardNow | null, { why }: PanelsPlace): boolean =>
  card?.view.lines.some(({ kind }) => kind === 'open_edge') === true ||
  why?.view.act?.kind === 'rail_top';

/** What could not be read or worked out is asked again. */
export function retried(
  catalog: ReturnType<typeof usePanelCatalog>,
  layouts: ReturnType<typeof usePanelLayouts>,
): void {
  if (catalog.read.kind === 'failed') catalog.read.retry();
  if (catalog.start.kind === 'failed') catalog.start.retry();
  layouts.retry();
}
