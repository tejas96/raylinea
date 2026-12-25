import type { KnownHold } from '@raylinea/domain';

/** Panels held in a way their roof does not take, as the Roof step's foot says them. */
export interface RowsHeldView {
  /** How they are held; `null` where they are not all held one way. */
  readonly hold: KnownHold | null;
  readonly panels: number;
  /** To Structure, where another frame is chosen if the roof takes one. */
  readonly look: () => void;
  /** ×: said once, until other rows are held wrong. */
  readonly seen: () => void;
}
