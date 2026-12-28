import type { DesignSubjectWire } from '@raylinea/contracts';
import type {
  PanelMarketFacts,
  PanelsStepState,
  PanelsYear,
  RoofFacts,
  RoofScene,
  StudioDocument,
} from '@raylinea/domain';
import type { PanelOffered } from './panel-kind-of';
import type { DesignYearRead } from './use-design-year';
import type { PanelCatalog } from './use-panel-catalog';

/** What the card that offers a layout reads of the design and of the customer's need. */
export interface CardInput {
  readonly state: PanelsStepState;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly roofFacts: RoofFacts;
  readonly facts: PanelMarketFacts;
  readonly subject: DesignSubjectWire | null;
  readonly loadKw: number | null;
  /** What stands on the roofs this card does not lay. */
  readonly standing: PanelsYear;
  /** The panel the step lays with, what a person filled in laid over it. */
  readonly panel: PanelOffered | null;
  readonly catalog: PanelCatalog;
  readonly marksFirst: readonly string[];
  readonly sun: DesignYearRead;
  /** The roofs whose height is in doubt, each with the one to put right (`heightsInDoubtOf`); `null` until the map has read them. */
  readonly heightsInDoubt: ReadonlyMap<string, string> | null;
  /** The site lies south of the equator. */
  readonly southern: boolean;
}
