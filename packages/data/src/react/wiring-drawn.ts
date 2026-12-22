import type { BoxId, CableName, ModelPoint, PanelAt, StandSize, StringId } from '@raylinea/domain';
import type { EarthPitStands, WallHours, WiredPose } from '@raylinea/domain/studio-kernel';
import type { InHand } from './use-wiring-move';
import type { CableDot } from './wiring-dots';
import type { MoveView } from './wiring-parts-shown';

/**
 * What the scene draws of the wiring (`T-M05-006`): the panels in their string's colour, each cable's way,
 * the inverters, the boards and the meter. The page gives each its colour and its shape.
 */

export type DrawnTone = 'red' | 'amber' | null;

export interface StringDrawn {
  readonly id: StringId;
  readonly nth: number;
  /** In the order the current walks them. */
  readonly panels: readonly PanelAt[];
  readonly tone: DrawnTone;
  /** Another string is in hand: this one steps back. */
  readonly faint: boolean;
  readonly picked: boolean;
}

export interface CableDrawn {
  /** The cable a tap on it opens. */
  readonly cable: CableName;
  /** The string whose colour it has; `null` on the grid's side. */
  readonly nth: number | null;
  /** Its way, side by side with the others that go to its inverter. */
  readonly points: readonly ModelPoint[];
  readonly faint: boolean;
  readonly picked: boolean;
}

export interface BoxDrawn {
  readonly id: BoxId;
  readonly nth: number;
  readonly kw: number | null;
  readonly pose: WiredPose;
  readonly size: StandSize;
  readonly tone: DrawnTone;
  readonly picked: boolean;
}

/** A board, the main panel or the meter. */
export interface ThingDrawn {
  readonly key: string;
  readonly what: 'ac' | 'main' | 'meter' | 'joins';
  readonly thing: InHand;
  readonly pose: WiredPose;
  readonly size: StandSize;
  /** The studio's guess of the meter. */
  readonly guess: boolean;
  readonly picked: boolean;
}

export interface WiringDrawn {
  /** The Wiring step is in hand, or another step asks about its strings. */
  readonly here: boolean;
  /** An offer is glass: nothing of it is the design's yet. */
  readonly look: 'offer' | 'wiring';
  readonly strings: readonly StringDrawn[];
  readonly cables: readonly CableDrawn[];
  readonly boxes: readonly BoxDrawn[];
  readonly things: readonly ThingDrawn[];
  /** Panels on no string. */
  readonly free: readonly PanelAt[];
  /** Panels that come off with the yes: of an offer for fewer, or of a change that asks. */
  readonly off: readonly PanelAt[];
  /** Panels that changed their string just now; `id` is new for each change. */
  readonly flash: { readonly panels: readonly PanelAt[]; readonly id: number } | null;
  /** The walls in the colour of their sun, while an inverter is in hand. */
  readonly walls: readonly WallHours[] | null;
  /** The studio's own places, in blue, where a wall is gone. */
  readonly homes: readonly { readonly pose: WiredPose; readonly size: StandSize }[];
  /** Where the finger holds a thing that cannot be there. */
  readonly no: { readonly at: ModelPoint; readonly why: NonNullable<MoveView['refused']> } | null;
  readonly dots: readonly CableDot[];
  /** The earth pits with their green wires, while their card stands. */
  readonly pits: readonly EarthPitStands[];
  /** What a finger does on the house: it paints panels onto a string, carries a thing, or an earth pit. */
  readonly hand: 'paint' | 'carry' | 'dig' | null;
}

export const NO_WIRING_DRAWN: WiringDrawn = {
  ...{ here: false, look: 'wiring', strings: [], cables: [], boxes: [], things: [], free: [] },
  ...{ off: [], flash: null, walls: null, homes: [], no: null, dots: [], pits: [], hand: null },
};
