import { type ModelPoint, panelKey } from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';
import { panelSpotsOf } from './panel-spots';
import type { WiringDrawn } from './wiring-drawn';

/**
 * The points a camera keeps in view for a card: the panels of the string in hand, those on no string, or
 * the panels, the cable and the inverter of the cable in hand.
 */
export function wiringPointsOf(
  drawn: WiringDrawn,
  rows: readonly PanelRowShown[],
  what: 'string' | 'free' | 'cable',
): readonly ModelPoint[] {
  const spots = panelSpotsOf(rows);
  const picked = drawn.strings.find((string) => string.picked)?.panels ?? [];
  const panels = (what === 'free' ? drawn.free : picked).flatMap(
    (panel) => spots.get(panelKey(panel))?.at ?? [],
  );
  if (what !== 'cable') return panels;
  const ways = drawn.cables.filter((cable) => cable.picked).flatMap(({ points }) => points);
  return [...panels, ...ways];
}
