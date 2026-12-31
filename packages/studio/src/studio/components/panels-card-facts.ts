import type { PanelCardView, PanelsMoves } from '@raylinea/data/react';
import type { MeasurementSystem, StudioView } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';

/** What every page of the Panels step's card is drawn from. */
export interface CardFacts {
  readonly card: PanelCardView;
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords;
  readonly phone: boolean;
  readonly view: StudioView;
  readonly onView: (view: StudioView) => void;
  readonly units: MeasurementSystem;
}
