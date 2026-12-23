import type { KnownHold } from './panel-layout';
import type { SteelWalkFault } from './steel-checked';
import type { SteelMade } from './steel-maker';
import type { SteelMakerSite, SteelRowAsk } from './steel-maker-input';

export type { SteelFault, SteelFaultKind, SteelFootPart, SteelWalkFault } from './steel-checked';

/** What the steel's checker reads; its marks are in `steel-checked.ts`. Read from `steel-faults.ts`. */

export interface SteelCheckInput {
  readonly made: SteelMade;
  /** The roofs, and the free height the market asks under a walk-under frame (`walkUnderFreeOf`). */
  readonly site: SteelMakerSite;
  readonly asks: readonly SteelRowAsk[];
  /** A move off a thing may make a span this much longer than the frame's own. */
  readonly spanSlackM: number;
  /** The holds a roof allows, by its place in the design. */
  readonly holdsOf: (roof: number) => readonly KnownHold[];
  /** Walkway faults, found apart. */
  readonly walks?: readonly SteelWalkFault[];
}
