import type { ScreenPoint, SightAt } from '@raylinea/domain';
import type { SteelScreenOf } from './studio-pointing';
import type { WiringMarkSaid } from './wiring-marks';

/** A press on the house as the page saw it. */
export interface WiringPress {
  readonly sight: SightAt;
  /** The sights half a finger round it; none of a mouse. */
  readonly near: readonly SightAt[];
  /** Where a point of the house falls on the screen now. */
  readonly screenOf: SteelScreenOf;
  readonly at: ScreenPoint;
  /** The top view, where all lies on the map. */
  readonly flat: boolean;
  /** The tag under it, over the house. */
  readonly tag: WiringMarkSaid | null;
}

/** What a press takes in hand: a stroke over panels, a bend of a cable, a thing, or an earth pit. */
export type WiringGrip = 'paint' | 'dot' | 'carry' | 'dig';

/** A finger on the house while the step is in hand (`use-wiring-press.ts`). */
export interface WiringPressing {
  /**
   * What the press takes in hand, and how far its middle lies from the finger; `null` where the press is
   * the camera's.
   */
  readonly grab: (
    press: WiringPress,
  ) => { readonly what: WiringGrip; readonly off: ScreenPoint } | null;
  readonly dragTo: (press: WiringPress) => void;
  /** The finger let go: one Undo step. A press that never moved is a tap on what it took. */
  readonly drop: (moved: boolean) => void;
  /** The press was taken away: all as it was. */
  readonly putBack: () => void;
  /** `true` while the step takes each tap on the house. */
  readonly tapAt: (press: WiringPress) => boolean;
  /** What a press of the mouse would do there. */
  readonly over: (press: WiringPress) => 'open' | 'hold' | null;
}
