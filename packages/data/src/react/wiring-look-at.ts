import { type ModelPoint, panelKey } from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';
import { panelSpotsOf } from './panel-spots';
import type { WiringDrawn } from './wiring-drawn';

/**
 * The points a camera keeps in view for a card: the panels of the string in hand, those on no string, or
 * the panels of the cable in hand with its whole way; `all`: every panel and every inverter.
 */
export function wiringPointsOf(
  drawn: WiringDrawn,
  rows: readonly PanelRowShown[],
  what: 'string' | 'free' | 'cable' | 'all',
): readonly ModelPoint[] {
  if (what === 'all') {
    const panels = rows.flatMap(({ model }) => model.panels.map(({ at }) => at));
    return [...panels, ...drawn.boxes.map(({ pose }) => pose.middle)];
  }
  const spots = panelSpotsOf(rows);
  const picked = drawn.strings.find((string) => string.picked)?.panels ?? [];
  const panels = (what === 'free' ? drawn.free : picked).flatMap(
    (panel) => spots.get(panelKey(panel))?.at ?? [],
  );
  if (what !== 'cable') return panels;
  const ways = drawn.cables.filter((cable) => cable.picked).flatMap(({ points }) => points);
  return [...panels, ...ways];
}
