import type {
  GroundPoint,
  ModelPoint,
  SightAt,
  SteelUse,
  SteelWalk,
  WALK_GUARDS,
  WALK_PIECES,
  WALK_UPS,
  WalkCount,
  WalkEdgeFall,
  WalkFault,
  WalkFix,
  WalkId,
  WalkKindFit,
  WalkKindName,
  WalkMadeName,
  WalkSplitRefusal,
  WalkStairs,
  WalkWhere,
} from '@raylinea/domain';
import type { WalkOwnTyped, WalkOwnWrong } from './steel-own-size';
import type { SteelLengthView } from './steel-sizes-view';
import type { WalksLine } from './steel-walks-line';
import type { WalkBuilt, WalkSaidAs, WalksOffersView } from './steel-walks-list-view';

export type * from './steel-walks-list-view';

/**
 * What the Structure step shows of its walkways: the paths it
 * offers, one walkway's choices, drawing one by hand, pulling its ends and corners, and the one line at
 * the top that names a rail the rule asks or the legs an engineer sizes. Every change is one Undo step.
 */

/** What stands at the foot while the walkways are open. */
export type WalksSheet =
  /** The paths offered, each ticked or not. */
  | { readonly kind: 'offers' }
  /** One walkway's choices. */
  | { readonly kind: 'one'; readonly walk: WalkId }
  /** *Draw your own*: taps along the roof. */
  | { readonly kind: 'draw' }
  /** Its ends and corners, pulled; split; joined. */
  | { readonly kind: 'shape'; readonly walk: WalkId };

/** An edge of a walkway as its sheet offers it. */
export type WalkEdgeChoice = 'none' | 'rail' | 'toe' | 'lifeline';

export interface WalkOneView {
  readonly id: WalkId;
  /** As people count it: walkway 1, 2… */
  readonly number: number;
  readonly kind: WalkKindName;
  readonly said: WalkSaidAs;
  /** A path on the floor: what is built on it; `null` for any other kind. */
  readonly built: WalkBuilt | null;
  /** The kinds that fit this roof first; the rest behind *Other kinds*, each with its reason. */
  readonly kinds: readonly WalkKindFit[];
  readonly made: WalkMadeName | { readonly own: string; readonly kgM2: number };
  readonly mades: readonly WalkMadeName[];
  readonly widthM: number;
  /** Its width and height as the shared length box holds them: the slider's stretch and what may be typed. */
  readonly width: SteelLengthView;
  readonly height: SteelLengthView | null;
  /** The start widths: occasional use, and busy. */
  readonly widths: { readonly rare: number; readonly busy: number };
  readonly heightM: number | null;
  readonly fixes: readonly WalkFix[];
  readonly fix: WalkFix;
  readonly edges: {
    readonly left: WalkEdgeChoice;
    readonly right: WalkEdgeChoice;
    readonly start: 'none' | 'rail';
    readonly end: 'none' | 'rail';
  };
  /** A side that runs beside the Panels step's rail uses it. */
  readonly guarded: { readonly left: boolean; readonly right: boolean };
  readonly up: {
    readonly kind: (typeof WALK_UPS)[number];
    readonly guard: (typeof WALK_GUARDS)[number];
    readonly gate: boolean;
  } | null;
  /** From this climb a ladder takes a guard, and the rule that says so; `null` where no rule is known. */
  readonly guardFrom: { readonly fromM: number; readonly source: string } | null;
  /** Where it runs, as it was offered. */
  readonly where: WalkWhere;
  readonly count: WalkCount;
  readonly faults: readonly WalkFault[];
  readonly slope: {
    readonly deg: number;
    readonly cleats: boolean;
    readonly steps: boolean;
    readonly railBeside: boolean;
  };
  /** *This walkway · All walkways*: the next change goes to every walkway. */
  readonly all: boolean;
  readonly many: number;
  /** On brackets from the legs: the legs carry it, and an engineer sizes them. */
  readonly onLegs: boolean;
}

export interface WalkShapeView {
  readonly id: WalkId;
  readonly number: number;
  readonly corners: number;
  readonly lengthM: number;
  /** The walkways it joins at a T, by number. */
  readonly joins: readonly number[];
  /** The corner last pressed: *Add corner* adds after it. */
  readonly at: number | null;
  /** *Split here* was pressed: where it cuts is asked, then the piece between. */
  readonly splitting: boolean;
  /** Where it cuts, the point last pointed at: `null` with none yet; a refusal where it cannot be cut there. */
  readonly cut: { readonly refused: WalkSplitRefusal | null } | null;
  readonly canAdd: boolean;
}

export interface WalksDrawing {
  readonly points: number;
  readonly lengthM: number;
  /** The last tap fell on another roof and gave no point. */
  readonly elsewhere: boolean;
}

export interface WalksMoves {
  /** More, *Walkways*. */
  readonly open: () => void;
  readonly tick: (key: string) => void;
  /** A group's tick: each of its offers ticked, or none. */
  readonly tickAll: (keys: readonly string[], ticked: boolean) => void;
  /** *Add these*: the ticked paths, one Undo step; from More the list stays, naming them. */
  readonly addTicked: () => void;
  /** The raised offer's rails and way up. */
  readonly raisedRails: (on: boolean) => void;
  readonly raisedUp: (up: 'stairs' | 'ladder') => void;
  /** *Not now* on the first offer: it waits in All steel. */
  readonly notNow: () => void;
  readonly close: () => void;
  /** "How often do people clean, and for how long?" */
  readonly setUse: (use: SteelUse) => void;
  /** *Draw your own*. */
  readonly draw: () => void;
  /** A tap on the roof: a point of the walkway drawn, or a walkway picked. `false` where it took none. */
  readonly tapAt: (sight: SightAt) => boolean;
  readonly drawBack: () => void;
  readonly drawDone: () => void;
  readonly pick: (walk: WalkId) => void;
  readonly kind: (kind: WalkKindName) => void;
  readonly made: (made: WalkMadeName) => void;
  /** A grating of their own; the box that is wrong, `null` once it is used. */
  readonly own: (typed: WalkOwnTyped) => WalkOwnWrong | null;
  readonly width: (metres: number) => void;
  readonly height: (metres: number) => void;
  readonly fix: (fix: WalkFix) => void;
  readonly edge: (side: 'left' | 'right', choice: WalkEdgeChoice) => void;
  /** One end, or both, closed with a rail or left open. */
  readonly end: (end: 'start' | 'end' | 'both', closed: boolean) => void;
  readonly up: (kind: (typeof WALK_UPS)[number] | null) => void;
  readonly all: (all: boolean) => void;
  /** Its ends and corners, from its sheet. */
  readonly shape: () => void;
  /** A press on an end or a corner; `to` while it is pulled; `null` to let go and keep it. */
  readonly press: (index: number) => void;
  readonly pull: (index: number, to: GroundPoint) => void;
  readonly letGo: () => void;
  /** A point set at once, from the keys: one Undo step. */
  readonly pointTo: (index: number, to: GroundPoint) => void;
  /** A call or a notice in the middle of a pull: the point goes back where it was. */
  readonly putBack: () => void;
  readonly cornerAdd: () => void;
  /** *Split here*, and back from it. */
  readonly split: (on: boolean) => void;
  readonly piece: (piece: (typeof WALK_PIECES)[number]) => void;
  readonly remove: () => void;
  /** *Add a rail* on the line at the top. */
  readonly addRail: () => void;
  /** × on the line at the top: that rail's line rests for the rest of the visit. */
  readonly hideLine: () => void;
}

/** A walkway's parts as the scene draws them, each in its own material's colour. */
export interface WalkDrawn {
  readonly id: string;
  readonly look: 'grating' | 'pads' | 'pavers' | 'path' | 'steps';
  readonly made: WalkMadeName | 'own';
  /** The walking surface's middle at each point, and the roof floor under it. */
  readonly line: readonly ModelPoint[];
  readonly floor: readonly number[];
  readonly widthM: number;
  readonly rails: {
    readonly left: boolean;
    readonly right: boolean;
    readonly start: boolean;
    readonly end: boolean;
    readonly toeLeft: boolean;
    readonly toeRight: boolean;
    readonly heightM: number;
  };
  /** Where it is carried, under the walking surface: its own posts reach `downM` to the floor; a bracket on a leg, 0. */
  readonly posts: readonly { readonly at: ModelPoint; readonly downM: number }[];
  readonly up: {
    /** Its top, at the walkway's end, and the way out past that end, seen from above. */
    readonly at: ModelPoint;
    readonly out: { readonly east: number; readonly north: number };
    readonly downM: number;
    /** Its stairs' steps; `null` for a ladder. */
    readonly stairs: WalkStairs | null;
    readonly cage: boolean;
  } | null;
  readonly picked: boolean;
  /** Offered, not added: drawn as glass. */
  readonly offer: boolean;
}

export interface WalksDrawn {
  readonly walks: readonly WalkDrawn[];
  /** The ends and corners of the walkway being shaped, and where it joins another at a T. */
  readonly handles: readonly {
    readonly index: number;
    readonly at: ModelPoint;
    readonly join: boolean;
  }[];
  /** The points tapped so far while drawing one. */
  readonly draft: readonly ModelPoint[] | null;
  /** Where *Split here* cuts the walkway being shaped. */
  readonly cut: ModelPoint | null;
}

export const NO_WALKS_DRAWN: WalksDrawn = { walks: [], handles: [], draft: null, cut: null };

export interface WalksScreen {
  readonly open: WalksSheet | null;
  readonly offers: WalksOffersView | null;
  /**
   * The offers sheet open while its list is not in: worked out still (a skeleton), or it could not be
   * (said, with *Try again*); `null` otherwise.
   */
  readonly waiting: 'asking' | { readonly failed: () => void } | null;
  readonly one: WalkOneView | null;
  readonly shape: WalkShapeView | null;
  readonly drawing: WalksDrawing | null;
  /** The line at the top; `null` with none, or while a sheet is open. */
  readonly line: WalksLine | null;
  /** The walkways the design has. */
  readonly count: number;
  /** Those with a fault to put right. */
  readonly toLook: number;
  /** The walkway offer put off with *Not now* waits in All steel: said once at its head. */
  readonly later: boolean;
  readonly editable: boolean;
  readonly moves: WalksMoves;
}

/** A walkway's count, by the number it is named by: Parts and the engineer's list read it. */
export interface WalkCounted {
  readonly number: number;
  readonly count: WalkCount;
  /** What it is made of, and whether a lifeline runs along it: the engineer's list says what they ask. */
  readonly made: SteelWalk['made'];
  readonly lifeline: boolean;
  /** The fall at each edge, the roof's edge and the wall there (`walkEdgesOf`). */
  readonly edges: readonly WalkEdgeFall[];
}
