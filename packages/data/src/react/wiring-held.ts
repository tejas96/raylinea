import { type PanelAt, panelKey } from '@raylinea/domain';
import { panelNear } from './panel-hit';
import type { PanelRowShown } from './panel-row-shown';
import type { WiringGrip, WiringPress } from './wiring-pressing';
import type { WiringMoves } from './wiring-screen-view';

/** What a finger holds in the Wiring step until it lets go (`T-M05-006`). */
export interface WiringHeld {
  readonly what: WiringGrip;
  readonly dragTo: (press: WiringPress) => void;
  readonly drop: (moved: boolean) => void;
  readonly putBack: () => void;
}

/** What a stroke has done so far: its panels in the order the finger met them, and whether they join. */
interface Stroke {
  readonly on: boolean;
  readonly panels: readonly PanelAt[];
}

/** A stroke with one panel more; back over one it met before, all after that one is let go again. */
function strokeTo({ on, panels }: Stroke, panel: PanelAt): Stroke {
  const key = panelKey(panel);
  const met = panels.findIndex((each) => panelKey(each) === key);
  return { on, panels: met < 0 ? [...panels, panel] : panels.slice(0, met + 1) };
}

/**
 * A finger on a panel with a string open (`A3`). It holds an end of the string: over free panels the string
 * grows, back along itself it ends at the panel under the finger. From a free panel it paints them on, and
 * from any other panel of the string it takes them off. A tap is that one panel, on or off.
 */
export function paintHeld(
  /** The panels of the string as the finger came down, in its order. */
  string: readonly PanelAt[],
  first: PanelAt,
  rows: readonly PanelRowShown[],
  { paint }: Pick<WiringMoves, 'paint'>,
): WiringHeld {
  const placeOf = (panel: PanelAt) => {
    const key = panelKey(panel);
    return string.findIndex((each) => panelKey(each) === key);
  };
  const from = placeOf(first);
  const last = string.length - 1;
  const start: Stroke = { on: from < 0, panels: [first] };
  let stroke = start;
  if (start.on) paint(start.panels, true, false);
  /** The stroke of an end of the string, with the finger over `panel`. */
  const endTo = (panel: PanelAt): Stroke => {
    const to = placeOf(panel);
    if (to < 0) return strokeTo(stroke.on ? stroke : { ...start, on: true }, panel);
    return { on: false, panels: from === last ? string.slice(to + 1) : string.slice(0, to) };
  };
  let at = panelKey(first);
  return {
    what: 'paint',
    dragTo: (press) => {
      const panel = panelNear(rows, press.sight, [], press.flat);
      // Only a panel the finger comes to says something.
      if (panel === null || panelKey(panel) === at) return;
      at = panelKey(panel);
      stroke = from === last || from === 0 ? endTo(panel) : strokeTo(stroke, panel);
      paint(stroke.panels, stroke.on, false);
    },
    drop: () => paint(stroke.panels, stroke.on, true),
    putBack: () => paint([], true, false),
  };
}
