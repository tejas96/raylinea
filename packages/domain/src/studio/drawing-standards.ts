import type { MarketStandard, StandardAbout } from '../format/drawing-facts';
import type { StudioDocument } from './document';
import { rodsOf } from './panels-safety';
import { endsOnBox } from './wiring';
import type { WiredAsk } from './wiring-parts';

/** Which of a market's standards a design's papers name: those of what it has, and no other. */

export interface StandardsAsk {
  readonly document: StudioDocument;
  readonly wired: WiredAsk | null;
  /** Its steel is worked out. */
  readonly steel: boolean;
  /** Salt air reaches the panels, as far as anyone knows. */
  readonly bySea: boolean;
}

export function standardsOf(
  market: readonly MarketStandard[],
  { document, wired, steel, bySea }: StandardsAsk,
): readonly MarketStandard[] {
  const panels = (document.panels?.rows.length ?? 0) > 0;
  const strings = wired?.wiring.strings ?? [];
  const strung = strings.some(({ to }) => endsOnBox(to));
  const has: Readonly<Record<StandardAbout, boolean>> = {
    panel: panels,
    panel_by_sea: panels && bySea,
    inverter: wired !== null,
    dc_cable: strung,
    ac_cable: strings.length > 0,
    breakers: strings.length > 0,
    string_fuse: wired?.worked.strings.some(({ needsFuse }) => needsFuse) ?? false,
    surge: strings.length > 0,
    laying: strings.length > 0,
    earth: strings.length > 0,
    lightning: rodsOf(document).length > 0,
    steel,
    wind: steel,
    quake: steel,
    boxes: strings.length > 0,
    safety_law: true,
    grid_law: wired !== null && wired.wiring.grid !== 'none',
    signs: wired !== null,
  };
  return market.filter(({ about }) => has[about]);
}
