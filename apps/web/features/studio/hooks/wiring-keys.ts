import type { StudioScreen } from '@raylinea/data/react';
import { arrowKeys } from './use-map-keys';

/**
 * An arrow key in the Wiring step wherever the focus is (`T-M05-006`, case 66): the thing in hand steps as
 * soon as *Move* opens, and with a string's card open the next string, or the one before, comes in hand.
 * With the focus on the map itself the arrows are the map's (`useMapKeys`), which moves a thing in hand too.
 */
export function wiringKey(event: KeyboardEvent, studio: StudioScreen): void {
  const arrow = arrowKeys[event.key];
  const { foot, moves } = studio.wiring;
  if (arrow === undefined || studio.step !== 'wiring' || event.defaultPrevented) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const [east, north] = arrow;
  if (foot?.kind === 'move') moves.nudge(east, north);
  else if (foot?.kind === 'string') {
    const { strings } = studio.wiringDrawn;
    const at = strings.findIndex(({ id }) => id === foot.string.id);
    // Down and to the right are the next one, as in a list.
    const next = strings[(at + east - north + strings.length) % strings.length];
    if (at < 0 || next === undefined) return;
    moves.openString(next.id);
  } else return;
  event.preventDefault();
}
