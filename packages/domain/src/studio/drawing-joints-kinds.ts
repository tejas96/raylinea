import type { JointBar, JointBolts, JointView } from './drawing-joints-near';
import type { SteelFoot, SteelFrame, SteelSize } from './steel';
import type { SmallFoot } from './steel-faults-feet';
import type { SteelHole } from './steel-holes';
import type { SteelPlateMade } from './steel-maker';

/** The ways that two parts of the steel meet, as the connection details show them. */

/** The panels at a clamp: each gap that its table has between two, and how high the frame is; `null`: it is not known. */
export interface PanelHeld {
  readonly gapsMm: readonly number[];
  readonly frameMm: number | null;
}

export type JointMade =
  /** A leg on its base plate. */
  | {
      readonly of: 'foot';
      readonly foot: SteelFoot;
      readonly holes: readonly SteelHole[];
      readonly bolts: JointBolts;
      readonly leg: JointBar | null;
    }
  /** A leg's top and what lies on it, through one flat plate: at a tent's ridge two bars lie there. */
  | {
      readonly of: 'leg_top';
      readonly plate: SteelPlateMade;
      readonly inLeg: JointBolts;
      readonly inBar: JointBolts;
      readonly leg: JointBar;
      readonly on: readonly [JointBar, ...JointBar[]];
    }
  /** Two bars that cross, one held on the other by a piece of an angle. */
  | {
      readonly of: 'cleat';
      readonly angle: SteelSize;
      readonly bolts: JointBolts;
      /** The bolt of a brace that ends in it, where one does; `bolts` are then those of the other bar. */
      readonly brace: JointBolts | null;
      readonly under: JointBar;
      readonly held: JointBar;
    }
  /** Two pieces of one bar, by a piece of its own section on its web or a smaller tube in it. */
  | {
      readonly of: 'splice' | 'sleeve';
      readonly by: SteelSize;
      readonly bolts: JointBolts;
      readonly bar: JointBar;
    }
  /** What holds the panels: a clamp, or a bolt through a panel's own hole. */
  | {
      readonly of: 'mid' | 'end' | 'panel_bolt';
      readonly bolts: JointBolts;
      readonly on: JointBar | null;
      readonly held: PanelHeld;
    }
  | {
      readonly of: 'brace';
      readonly bolts: JointBolts;
      readonly leg: JointBar;
      readonly brace: JointBar;
    }
  /** What holds a rail to a roof, by its maker. */
  | {
      readonly of: 'holder';
      readonly kind: SmallFoot;
      readonly on: JointBar | null;
    };
export type JointOf = JointMade['of'];

/** What every joint has, whatever it is of. */
export interface JointFacts {
  readonly frame: SteelFrame;
  /** The small part that it was found by. */
  readonly spot: number;
  readonly view: JointView;
  /** An engineer draws it: its legs lean, and nobody here knows how that plate is cut. */
  readonly waits: boolean;
}

export type JointFound = JointMade & JointFacts;
/** `many`: how many of them the steel has. */
export type JointSeen = JointFound & { readonly many: number };
