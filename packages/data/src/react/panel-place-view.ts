import type {
  EmptyReason,
  GroundPoint,
  MoreRoom,
  ObjectKind,
  PanelArea,
  RoofName,
} from '@raylinea/domain';

/** One place of a roof, or the whole of it, as the Panels step speaks of it (`T-M05-004`, S2 to S8). */

/** The one button beside a reason. */
export type WhyAct =
  /** Into the Roof step: its edge gap, its type, or the side to measure. */
  | { readonly kind: 'change_gap' | 'change_type' | 'measure' | 'turn_on' }
  | { readonly kind: 'move_thing' | 'change_thing' }
  /** Into the Wiring step, with the inverter in hand. */
  | { readonly kind: 'move_box' }
  /** Into the Wiring step, with the inverter in hand. */
  | { readonly kind: 'move_box' }
  /** Panels put there at once, the design's other rows as they are. */
  | { readonly kind: 'lift' | 'use_shady' | 'add_more'; readonly count: number }
  /** The card, on this roof, with as many as it holds: more than a few, so it says what they change. */
  | { readonly kind: 'place_more' }
  | { readonly kind: 'add_one' }
  /** The roof laid again with its rows closer; `kwh` more in a year, `null` where it is not known. */
  | { readonly kind: 'closer'; readonly count: number; readonly kwh: number | null }
  | { readonly kind: 'show_way' | 'way_up' }
  /** Panels on a stair room's top, with a rail along its open edges. */
  | { readonly kind: 'rail_top'; readonly count: number }
  | { readonly kind: 'free_area'; readonly area: PanelArea['id'] };

export interface WhyView {
  readonly reason: EmptyReason;
  /** The thing that stands there. */
  readonly thing: ObjectKind | null;
  /** That thing is a water tank, whichever type. */
  readonly tank: boolean;
  /** The place lies on its sun side, where a row would shade it in winter: it needs the sun itself. */
  readonly sunSide: boolean;
  /** The roof spoken of: the one that holds no panel, or the one that stands there. */
  readonly roof: RoofName | null;
  /** Nothing is in the way: how many more the whole roof takes; `null` while it is counted. */
  readonly more: number | null;
  readonly act: WhyAct | null;
  /** What the button would do is still worked out. */
  readonly working: boolean;
}

/** What nobody can reach: how many placed panels, and the things. */
export interface ShutView {
  readonly shut: number;
  readonly things: readonly ObjectKind[];
  /** Which they are, as one word: a line put aside for these is said again for others. */
  readonly which: string;
}

/** The way a person walks: whether it reaches everything, and what opens it. */
export interface WayView extends ShutView {
  /** Not worked out yet. */
  readonly looking: boolean;
  /** The roofs with panels where nobody showed how people come up. */
  readonly noWayUp: readonly RoofName[];
  /** The rows have room to move apart; else how many panels come out. */
  readonly opens:
    | { readonly kind: 'apart' }
    | { readonly kind: 'take'; readonly count: number }
    | null;
}

/** One way to make more room, as its picture shows it. */
export interface MoreRoomTile {
  readonly key: MoreRoom;
  readonly picked: boolean;
  /** How many panels it adds. */
  readonly adds: number;
  /** The panels it changes or adds to, and the others, pale. */
  readonly panels: readonly (readonly GroundPoint[])[];
  readonly others: readonly (readonly GroundPoint[])[];
  /** The least sun one of its panels gets, in whole percent. */
  readonly sunPercent: number;
  /** Only tanks stand under the raised rows. */
  readonly tanks: boolean;
  /** It stands its rows on blocks, bolts or weights, no taller than now. */
  readonly sameFrame: boolean;
}

export interface MoreRoomView {
  /** How many panels fit now. */
  readonly now: number;
  readonly tiles: readonly MoreRoomTile[];
  /** What the picked one makes; `measured`: it needs the roof measured first, so nothing is placed. */
  readonly picked: {
    readonly key: MoreRoom;
    readonly count: number;
    readonly kwp: number;
    readonly kwh: number | null;
  };
}
