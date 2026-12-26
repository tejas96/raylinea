import type { GroundPoint } from './ground';
import type { DrawnFrom } from './roof-drawn-from';
import type { LinesInHand } from './roof-line-hand';

/** A drawing stopped, or wiped, with corners placed or lines left loose: what Undo takes up again. */
export interface DraftLeft {
  readonly corners: readonly GroundPoint[];
  readonly magnet: boolean;
  readonly grid?: boolean;
  /** The roof whose face was drawn. */
  readonly faces?: number;
  /** The lines that waited loose. */
  readonly lines?: LinesInHand;
  /** What the Objects step had it drawn from. */
  readonly from?: DrawnFrom;
}
