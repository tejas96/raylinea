import type {
  BoxId,
  CableName,
  CompanyCase,
  EarthPitStands,
  InHand,
  ModelPoint,
  PanelAt,
  StandSize,
  StringId,
  WallHours,
  WiredPose,
} from '@raylinea/domain';
import type { MoveView } from './wiring-move-shown';

/**
 * What the scene draws of the wiring: the panels in their string's colour, each cable's way,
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
  /** The question at the foot is whether this one goes. */
  readonly goes: boolean;
}

/** A battery, a board, the main panel, a case of the power company's or the meter. */
export interface ThingDrawn {
  readonly key: string;
  readonly what: 'battery' | 'dc' | 'dcdb' | 'ac' | 'main' | 'meter' | 'joins' | CompanyCase;
  readonly thing: InHand;
  readonly pose: WiredPose;
  readonly size: StandSize;
  /** The studio's guess of the meter. */
  readonly guess: boolean;
  /**
   * What its tag tells of it: what a battery holds, how many inverters end at one of several boards, or the number of
   * the inverter that one of several DCDBs stands before.
   */
  readonly holds:
    | { readonly kwh: number | null }
    | { readonly nth: number; readonly boxes: number }
    | { readonly before: number }
    | null;
  readonly picked: boolean;
  /** Only looked at: a battery, and what comes with it, that the design does not have yet. */
  readonly fresh: boolean;
  /** Of a battery: how bad the worst is that is wrong with it. */
  readonly tone: BoxDrawn['tone'];
}

/** An earth pit; `kept`: its place in the wiring's own list, `null` while nobody moved it. */
export interface PitDrawn extends EarthPitStands {
  readonly kept: number | null;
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
  /** Panels in shade for much of the day, while the card about them stands. */
  readonly dark: readonly PanelAt[];
  /** The panels with a small part under them, while no string is in hand; of very many none is marked. */
  readonly parts: readonly PanelAt[];
  /** Panels that come off with the yes: of an offer for fewer, or of a change that asks. */
  readonly off: readonly PanelAt[];
  /** Panels that changed their string just now; `id` is new for each change. */
  readonly flash: { readonly panels: readonly PanelAt[]; readonly id: number } | null;
  /** The walls in the colour of their sun, while an inverter is in hand. */
  readonly walls: readonly WallHours[] | null;
  /** The studio's own places, in blue, where a wall is gone. */
  readonly homes: readonly { readonly pose: WiredPose; readonly size: StandSize }[];
  /** Where the finger holds a thing that cannot be there; in another step, an inverter that something was put over. */
  readonly no: {
    readonly at: ModelPoint;
    readonly why: NonNullable<MoveView['refused']> | 'box_here' | 'battery_here';
  } | null;
  readonly dots: readonly CableDot[];
  /** The earth pits, and the green wires to them and between them, while their card stands. */
  readonly pits: readonly PitDrawn[];
  readonly earth: readonly (readonly ModelPoint[])[];
  /** What a finger does on the house: it paints panels onto a string, carries a thing, or an earth pit. */
  readonly hand: 'paint' | 'carry' | 'dig' | null;
  /** A person may change the design: what only changes it does not open for one who may not. */
  readonly editable: boolean;
}

export const NO_WIRING_DRAWN: WiringDrawn = {
  ...{ here: false, look: 'wiring', strings: [], cables: [], boxes: [], things: [], free: [] },
  ...{
    dark: [],
    parts: [],
    off: [],
    flash: null,
    walls: null,
    homes: [],
    no: null,
    dots: [],
    pits: [],
    earth: [],
    hand: null,
  },
  editable: false,
};

/** A white dot of the cable in hand: a finger pulls the cable there. */
export interface CableDot {
  readonly at: ModelPoint;
  /** Its place among the points a person bent it to. */
  readonly nth: number;
  /** It is no point yet: a pull makes one. */
  readonly fresh: boolean;
}
