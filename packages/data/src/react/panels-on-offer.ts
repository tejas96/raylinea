import type {
  EmptyPlace,
  ModelPoint,
  PanelKind,
  PanelPlaces,
  PanelRow,
  RoofWay,
  RowDraft,
} from '@raylinea/domain';
import type { SafetyDrawn } from './panels-safety-view';
import type { PanelsSunDrawn } from './panels-sun-view';
import type { RowInScene } from './row-hand-view';
import type { CardNow } from './use-panel-card';
import type { CutNow } from './use-panel-cut';

/** What the scene draws of the step, beside the design's own rows. */
export interface PanelsOnOffer {
  readonly card: CardNow | null;
  readonly kind: PanelKind | null;
  /** The roofs the card lays: their own rows step aside for the ones on offer. */
  readonly roofs: ReadonlySet<string>;
  /** The rows of those roofs that stay where they are, by id. */
  readonly stays: ReadonlySet<string>;
  /** The floor a person gets to, while something shows it. */
  readonly ways: readonly RoofWay[] | null;
  /** The panels that would go for that floor to reach everything. */
  readonly goes: PanelPlaces;
  /** Where an empty place lies, and the panels its button would put there. */
  readonly place: EmptyPlace | null;
  readonly adds: readonly RowDraft[];
  readonly cut: CutNow | null;
  readonly hand: RowInScene | null;
  /** The rows in hand beside it, by id. */
  readonly beside: readonly string[];
  /** The area drawn for the panels that are added. */
  readonly area: readonly ModelPoint[] | null;
  /** The rails, the rods and the areas kept free. */
  readonly safety: SafetyDrawn;
  /** The sun's colours, while they show. */
  readonly sun: PanelsSunDrawn | null;
  /** Every row as a number that slides for all of them has it now. */
  readonly rowsHeld: readonly PanelRow[] | null;
}
