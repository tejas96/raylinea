import { footAlone, footBeside, type PanelKind, type PanelsStepState } from '@raylinea/domain';
import type { ShutView } from './panel-place-view';
import type { PanelsScreen } from './panels-screen-view';
import type { CardNow } from './use-panel-card';
import type { CutNow } from './use-panel-cut';
import type { PanelsPlace } from './use-panels-place';

/** What stands open in the Panels step, as its view says it. */

/** The panel of what stands on offer: the card's, else that of the question, the place or the area. */
export const kindOnOffer = (asked: readonly ({ readonly kind: PanelKind | null } | null)[]) =>
  asked.find((one) => one?.kind != null)?.kind ?? null;

const NONE_SHUT: ShutView = { shut: 0, things: [], which: '' };

/** The line about the roof at the foot, and how many nobody can reach, while that is still to be said. */
export const groundShown = (
  { why, way, shut }: PanelsPlace,
  shutLeft: string,
): Pick<PanelsScreen, 'why' | 'way' | 'shut'> => ({
  ...{ way, shut: shut.which === shutLeft ? NONE_SHUT : shut },
  why: why?.view ?? null,
});

/** What stands at the foot now: one part, or none. */
export function footShown(
  here: boolean,
  { foot, hand }: PanelsStepState,
  card: CardNow | null,
  cut: CutNow | null,
): Pick<PanelsScreen, 'footOpen' | 'besideOpen' | 'card' | 'cut'> {
  return {
    footOpen:
      here &&
      (hand?.mode === 'numbers' || (footAlone(foot) && (foot?.kind !== 'cut' || cut !== null))),
    besideOpen: here && footBeside(foot),
    card: foot?.kind === 'card' ? (card?.view ?? null) : null,
    cut: cut?.view ?? null,
  };
}
