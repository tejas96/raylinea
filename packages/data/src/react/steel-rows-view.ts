import type {
  BoltSize,
  CleatSide,
  FootKind,
  GroundBox,
  GroundPoint,
  PartScope,
  RoofName,
  RowCut,
  SteelBolt,
  SteelFloor,
  SteelJoint,
  SteelPick,
  SteelPurlinCount,
  SteelReady,
  SteelTiedWhy,
} from '@raylinea/domain';
import type { SteelPartPull } from './steel-pull-view';
import type { SteelRailMoves, SteelRailsView } from './steel-rails-view';
import type { SteelRodActs } from './steel-rod-view';
import type { SteelStormSaid } from './steel-roofs-view';
import type { SteelBracesWay, SteelFeetChoice, SteelRowsMoves } from './steel-rows-moves-view';
import type { SteelLengthView, SteelShown } from './steel-sizes-view';

/**
 * What the Structure step shows of the changes by hand to rows, joints and feet (`T-M05-005`):
 * each sheet's numbers, its scope
 * switch, and the acts on a picked part that is no leg. Lengths are metres and sizes mm; the page
 * writes them in the reader's units.
 */

/** The switch pinned above *Undo* and *Done*: its choices, the one on, and the rows *All* reaches. */
export interface SteelScopeView {
  readonly scopes: readonly PartScope[];
  readonly on: PartScope;
  /** How many rows *All rows* changes. */
  readonly rows: number;
  /** Rows with a change of their own that *All rows* leaves as it is: "1 keeps yours". */
  readonly keep: number;
}

export type { SteelPartPull, SteelPullWay } from './steel-pull-view';
export type { SteelLengthView } from './steel-sizes-view';

/** A row's sheet, or the rows picked in All steel. */
export interface SteelRowSheetView {
  readonly table: number;
  /** The row's number as the list says it ("Row 6"), and its panels. */
  readonly name: number;
  readonly panels: number;
  /** Rows picked in All steel, each changed on its own; `null`: this row alone. */
  readonly picked: number | null;
  readonly span: SteelLengthView;
  /** What the spacing makes: how many pairs of legs, and how far apart; `null` while it is made. */
  readonly apart: { readonly pairs: number; readonly apartM: number } | null;
  readonly end: SteelLengthView;
  /**
   * Purlins under each panel, both counts where a tent's sides differ, and whether one fewer or one more
   * may stand; `null` for a row with none.
   */
  readonly purlins: {
    readonly each: readonly SteelPurlinCount[];
    readonly fewer: boolean;
    readonly more: boolean;
  } | null;
  readonly braces: SteelBracesWay;
  readonly shield: boolean;
  /** A row's legs are written down by hand: a new spacing asks *Space them again* or *Keep my legs*. */
  readonly lines: boolean;
  /** The switch; `null` for rows picked, which each take the change. */
  readonly scope: SteelScopeView | null;
}

/** A bolt of a joint: what it joins, and the bolt as it stands there. */
export interface SteelBoltLine {
  readonly joint: SteelJoint;
  /** As the maker fastened it there. */
  readonly bolt: SteelBolt;
  /** Leg to rafter: its side of the cleat plate, through the leg or through the rafter. */
  readonly side?: CleatSide;
}

/**
 * One bolt open to change: the sizes and lengths it is offered in, and how many; `stored`, the bolt a
 * choice starts from at its place (a person's, else the frame's), whose other side's length stays.
 */
export interface SteelBoltOpen extends SteelBoltLine {
  readonly stored: SteelBolt;
  /** `stored`'s least length through the plate and the rafter, as the maker reads it (`rafterLongOf`). */
  readonly rafterSide: number;
  readonly sizes: readonly BoltSize[];
  readonly longs: readonly number[];
  readonly most: number;
}

/** The bolts of a joint, and one open. */
export interface SteelJointView {
  readonly bolts: readonly SteelBoltLine[];
  /** A clamp's bolt is tightened to this, the one value the panel makers share; `null`: not at this joint. */
  readonly clampNm: number | null;
  readonly open: SteelBoltOpen | null;
  readonly scope: SteelScopeView;
}

/** A block size offered, mm, with its own weight. */
export interface SteelBlockChoice {
  readonly mm: readonly [number, number, number];
  readonly kg: number;
  readonly on: boolean;
}

/** What a leg stands on, bolts and the slab. */
export interface SteelFeetView {
  readonly kind: FootKind;
  /** The three feet of a slab; empty where the leg stands on another floor (a mat, a roof's own foot). */
  readonly choices: readonly SteelFeetChoice[];
  readonly blocks: readonly SteelBlockChoice[];
  /** Bars a tied block takes into the slab. */
  readonly tiedBars: number;
  /** The slab the bolts go into, on bolts: its thickness (`null`: not said), the start, and the bolt's depth. */
  readonly slab: {
    readonly mm: number | null;
    readonly startMm: number;
    readonly has: NonNullable<SteelFloor['slabHas']> | null;
    readonly depthMm: number;
    readonly anchorMm: number;
    readonly sharePct: number;
  } | null;
  /** A cap on a column stub: the stub's long and wide sides as said (`null`: the start stands). */
  readonly stub: { readonly sides: readonly (number | null)[]; readonly startMm: number } | null;
  /** A garden's raised block: how far it rises over the soil; `null` for any other foot. */
  readonly aboveSoilMm: number | null;
  /** Its roof, by id: the slab is said of its floor. */
  readonly roof: string;
  /** Blocks on the roof and their weight; on bolts, how many and how much longer the legs are. */
  readonly count: { readonly feet: number; readonly kg: number | null; readonly longerM: number };
  /** Feet start tied, and why. */
  readonly tied: SteelTiedWhy | null;
  /** Feet start plain because a storm fact is not in: said as the card says it. */
  readonly storm: SteelStormSaid | null;
  readonly scope: SteelScopeView;
}

/** A row in All steel. */
export interface SteelRowLine {
  readonly table: number;
  readonly name: number;
  readonly panels: number;
  readonly legs: number;
  /** Its rails, where its frame lies on the roof with no legs to count. */
  readonly rails: number;
  /** Its frame's kind: rail-less brackets are said as such. */
  readonly ready: SteelReady | null;
  readonly kg: number | null;
  /** Changed by hand. */
  readonly changed: boolean;
  readonly size: SteelShown | null;
}

/** All steel, rows grouped by roof, and the rows picked. */
export interface SteelRowsView {
  readonly groups: readonly {
    readonly roof: RoofName | null;
    readonly rows: readonly SteelRowLine[];
  }[];
  readonly count: number;
  /** Rows changed by hand: *All automatic* asks first how many it takes back. */
  readonly changed: number;
  /** Rows ticked; `null`: the list picks one row at a time. */
  readonly picked: readonly number[] | null;
  /** The row lit on the roof and in the list. */
  readonly lit: number | null;
  /** The walkway offer put off with *Not now* waits: said once, at the head. */
  readonly walkLater: boolean;
}

/** A floor that falls to its drain. */
export interface SteelSlopeView {
  readonly roof: string;
  /** 1 in this; `null`: taken as level. */
  readonly fallIn: number | null;
  readonly start: number;
  readonly min: number;
  readonly max: number;
  /** The front legs of the rows on it, shortest and longest; `null` while the steel is made. */
  readonly legsM: readonly [number, number] | null;
}

/** A row crossed by a slab joint, offered as two (`E04`): each row the joint crosses, once. */
export interface SteelSplitView {
  readonly key: string;
  readonly row: string;
  /** Its number, as All steel says it. */
  readonly name: number;
  /** Panels along the two halves. */
  readonly first: number;
  readonly second: number;
  /** Where the halves part, and the stretch of the joint the gap between them holds. */
  readonly cut: RowCut;
  readonly apartM: number;
  /** Its roof, the joint as marked there, where it crosses the row's middle line, the row's way. */
  readonly roof: string;
  readonly joint: readonly GroundPoint[];
  readonly at: GroundPoint;
  readonly along: GroundPoint;
  /** Where the joint is named on the floor, out past the row's front edge. */
  readonly label: GroundPoint;
  /** The ground the camera frames: the joint on this row, its legs each side, and the name. */
  readonly box: GroundBox;
}

/** What a picked part that is no leg offers at the foot. */
export type SteelBarActs =
  /** A purlin: its place in the panel's clamp zone, *Add one*, *Joint* (its bolts), *Delete*. */
  | {
      readonly kind: 'purlin';
      readonly atM: number;
      /** Its pieces, in order along the row. */
      readonly lengths: readonly number[];
      /** Where a clamp may hold each panel, metres up from its own low edge, both ends. */
      readonly zones: readonly (readonly [number, number])[];
      readonly canDrop: boolean;
      /** The row's panels are bolted through their holes. */
      readonly bolted: boolean;
      /** The panel row its zones are drawn on. */
      readonly row: string;
      /** *Joint*: the cleat that bolts it to a rafter, whose sheet names its bolts; `null` with none. */
      readonly joint: SteelPick | null;
    }
  /** A rafter: its section is its own act (*Shape*). */
  | { readonly kind: 'rafter' }
  /** A rail on a sheet or tile roof: *Supports*, apart in the middle and near the edges. */
  | { readonly kind: 'rail' }
  /** A brace: on its bay or front to back on its line; *Copy* puts one in the next bay with none. */
  | { readonly kind: 'brace'; readonly way: 'along' | 'across'; readonly canCopy: boolean }
  /** A long bar's join: how far from a leg; *Delete* goes, moves on, or stays (`null`: a bar is that long). */
  | {
      readonly kind: 'join';
      readonly fromLegM: number;
      readonly drop: 'gone' | 'moved' | null;
      readonly heat: SteelHeatView | null;
      readonly barM: number;
    }
  /** A beam over a thing: its two bolts at each leg. */
  | {
      readonly kind: 'beam';
      readonly bolt: SteelBolt;
      readonly canMove: readonly [boolean, boolean];
    }
  /** A lightning rod on its own foot. */
  | SteelRodActs;

/** How much a row grows from the coldest night to steel in the sun. */
export interface SteelHeatView {
  readonly lengthM: number;
  readonly growMm: number;
  readonly lowC: number;
  readonly sunC: number;
  /** A heat gap is due: the run is past the frame's longest, `runM`. */
  readonly due: boolean;
  readonly runM: number;
}

/** Bars and small parts, by their place in the maker's lists. */
export interface SteelLit {
  readonly bars: readonly number[];
  readonly spots: readonly number[];
}

/** What is in hand on the steel (`steelInHandOf`). */
export interface SteelInHand {
  /** Drawn in the studio blue. */
  readonly lit: SteelLit;
  /** Kept in view by the smallest move as the room round it changes; `null`: the view stays the person's. */
  readonly near: SteelLit | null;
  /**
   * What `near` is, by the pick or the row itself: a steel made again (a number typed) may shift its
   * bars' places but never this, so the camera is asked once per thing in hand.
   */
  readonly nearKey: string | null;
}

/** The changes by hand of rows, joints and feet, as the step shows them. */
export interface SteelRowsScreen {
  readonly row: SteelRowSheetView | null;
  readonly joint: SteelJointView | null;
  readonly feet: SteelFeetView | null;
  readonly rows: SteelRowsView | null;
  readonly slope: SteelSlopeView | null;
  /** A row crossed by a slab joint, while nothing else holds the foot. */
  readonly split: SteelSplitView | null;
  /** The acts of the picked part, where it is no leg. */
  readonly acts: SteelBarActs | null;
  /** A picked rail's supports, while their sheet stands at the foot. */
  readonly rails: SteelRailsView | null;
  /** What a drag of the picked purlin, join or rod reads; `null` for another part, or a reader. */
  readonly pull: SteelPartPull | null;
  /** A sheet of these holds the foot. */
  readonly open: boolean;
  /** The roof whose fall More opens: the first with steel; `null` with none. */
  readonly slopeRoof: string | null;
  /** The design has a lightning rod: More shows it on its own foot. */
  readonly rod: boolean;
  /** Rows with steel: what More says of All steel. */
  readonly rowsCount: number;
  /**
   * The card opened on steel that stands: the rows a hand changed on the roof it acts on, whether the
   * yes keeps them (none with several roofs and none open), and *No steel*; `null` while the card
   * offers the first steel.
   */
  readonly change: { readonly changed: number; readonly keep: boolean } | null;
  /**
   * What is in hand: the picked part, what an open sheet changes, All steel's lit and picked rows — the
   * 3D draws them in blue — and the part or row the camera keeps in view.
   */
  readonly inHand: SteelInHand;
  readonly moves: SteelRowsMoves & SteelRailMoves;
}
