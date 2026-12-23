import type {
  GroundPoint,
  ModelPoint,
  PanelRow,
  PanelsStepEvent,
  RoofScene,
  RowHand,
  RowStop,
  StudioDocument,
} from '@raylinea/domain';
import type { HandDesign, HandSegment } from '@raylinea/domain/studio-kernel';
import type { PanelRowShown } from './panel-row-shown';
import type { PanelsCommit } from './panels-commit';
import type { RowGrip } from './row-hand-view';

/** A row as the hand holds it now, before its release. */
export interface HeldRow {
  readonly grip: RowGrip;
  readonly row: PanelRow;
  readonly lines: readonly HandSegment[];
  readonly stop: RowStop | null;
  /** Where the press took hold, and what its point is read on. */
  readonly from: ModelPoint;
  readonly normal: readonly [number, number, number];
  /** Where it was last asked to stand, for *Raise the row*. */
  readonly wanted: GroundPoint;
}

export interface RowHandInput {
  readonly document: StudioDocument | null;
  readonly here: boolean;
  readonly editable: boolean;
  /** A change is held for a question: what it shows may still be taken back. */
  readonly asking: boolean;
  /** Nothing stands open at the foot: a tap on the model is a row's. */
  readonly free: boolean;
  readonly hand: RowHand | null;
  /** A press draws a box over the rows, and a tap picks one more or lets one go. */
  readonly picking: boolean;
  readonly dispatch: (event: PanelsStepEvent) => void;
  readonly commit: PanelsCommit;
  /** What a row is checked by, beside the design itself; `null` before the pin is read. */
  readonly design: Omit<HandDesign, 'document'> | null;
  /** The roofs and the rows as the screen draws them. */
  readonly shown: StudioDocument | null;
  readonly scene: RoofScene;
  readonly stands: readonly PanelRowShown[];
  /** The top view: every panel lies on the map. */
  readonly flat: boolean;
}
