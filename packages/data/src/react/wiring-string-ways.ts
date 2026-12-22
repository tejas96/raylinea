import { type ModelPoint, type PanelAt, panelKey } from '@raylinea/domain';
import { overPanel, type PanelSpot } from './panel-spots';

/** The line over the glass of a string's panels, from middle to middle. */

/** Over the glass, so the line never flickers into it. */
const OVER_M = 0.07;
/** Two panels of a row nearer than this are joined by their own leads; past it a cable goes between them. */
const LEADS_M = 2.5;
/** A point this near the line between its two neighbours is left out. */
const STRAIGHT_M = 0.01;

const far = (a: ModelPoint, b: ModelPoint): number =>
  Math.hypot(a.east - b.east, a.north - b.north, a.up - b.up);

/** Whether `b` lies on the straight line from `a` to `c`. */
const isStraight = (a: ModelPoint, b: ModelPoint, c: ModelPoint): boolean =>
  far(a, b) + far(b, c) - far(a, c) < STRAIGHT_M;

/** What the line of a string is drawn from. */
export interface StringWays {
  /** Each stretch of panels joined by their own leads, as the corners of its line. */
  readonly lines: readonly (readonly ModelPoint[])[];
  /** Two neighbours each: an arrow between them says which way the current goes. */
  readonly steps: readonly (readonly [ModelPoint, ModelPoint])[];
}

export function stringWaysOf(
  panels: readonly PanelAt[],
  spots: ReadonlyMap<string, PanelSpot>,
): StringWays {
  const lines: ModelPoint[][] = [];
  const steps: (readonly [ModelPoint, ModelPoint])[] = [];
  let before: { readonly row: string; readonly at: ModelPoint } | null = null;
  for (const panel of panels) {
    const spot = spots.get(panelKey(panel));
    if (spot === undefined) continue;
    const at = overPanel(spot, OVER_M);
    const line = lines.at(-1);
    if (
      before !== null &&
      line !== undefined &&
      before.row === panel.row &&
      far(before.at, at) < LEADS_M
    ) {
      const [a, b] = [line.at(-2), line.at(-1)];
      if (a !== undefined && b !== undefined && isStraight(a, b, at)) line.pop();
      line.push(at);
      steps.push([before.at, at]);
    } else lines.push([at]);
    before = { row: panel.row, at };
  }
  return { lines: lines.filter((line) => line.length > 1), steps };
}
