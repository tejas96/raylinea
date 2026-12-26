import type {
  GroundBox,
  GroundPoint,
  PurlinSides,
  RoofName,
  SteelBuildDoes,
  SteelBuildStep,
  SteelBuildTight,
  SteelPartGroup,
  SteelPartLine,
  SteelUnweighed,
  SteelViewKind,
  SteelWalkFloor,
  WalkPartName,
  WalkPartUnit,
} from '@raylinea/domain';
import type { SteelPartsDrawn } from './steel-drawn';

/**
 * The views of the Structure step's steel: Parts, the leg plan as a view on the 3D, how it
 * is built and the walk under the panels. Each stands alone at the foot and
 * leaves by its own word; none of them prints or saves anything but the two acts named here (a row
 * raised from the walk, a tape start tapped on the plan), each one Undo step.
 */

/** A walkway's part as Parts lists it: how many, or how long in metres, or its kilos. */
export interface SteelWalkPartLine {
  readonly part: WalkPartName;
  readonly count: number;
  readonly unit: WalkPartUnit;
  /** As the trade writes it: the screws' size; `null` for a part counted without one. */
  readonly size: string | null;
}

/** A walkway's own parts, only those it has, by the number it is named by. */
export interface SteelWalkParts {
  readonly number: number;
  readonly lines: readonly SteelWalkPartLine[];
}

export interface SteelPartsGroup {
  readonly group: SteelPartGroup;
  readonly lines: readonly SteelPartLine[];
}

/**
 * The price of the whole bars to buy, for a reader with the catalog's price right; the page never asks
 * for it without that right, and then Parts holds no price at all.
 */
export type SteelPrice =
  | { readonly kind: 'asking' }
  /** The amount and the rate, as the server wrote them in the company's currency. */
  | {
      readonly kind: 'priced';
      readonly amount: string;
      readonly ratePerKg: string;
      readonly kg: number;
    }
  /** The price book has no price for a kg of steel. */
  | { readonly kind: 'no_rate' }
  /**
   * No connection — the device's, or the api out of reach on it, as the save line says it: every count
   * stands, never an old price. `retry` while the device reports a connection, which asks nothing again
   * by itself; `null` while the device is offline: the price is asked as the connection comes back.
   */
  | { readonly kind: 'offline'; readonly retry: (() => void) | null }
  | { readonly kind: 'failed'; readonly retry: () => void };

export interface SteelPartsView {
  /** Steel and aluminium in the frames, small parts in. */
  readonly kg: number;
  /** What the kilos leave out, as nobody gave it. */
  readonly unweighed: SteelUnweighed | null;
  /** Whole bars to buy, their length, and how much of them is left over, 0–1. */
  readonly bars: number;
  readonly barM: number;
  readonly leftOver: number;
  /** The kilos the yard sells: whole steel bars, pieces longer than a bar, small parts. */
  readonly buyKg: number;
  /** The kilos of its aluminium bars: in `kg`, and in no price. */
  readonly aluminiumKg: number;
  readonly groups: readonly SteelPartsGroup[];
  /**
   * The rows an engineer draws the frame for (plan edge 214), by their numbers: no part, kg or price of
   * theirs is counted here.
   */
  readonly byEngineer: readonly number[];
  /** Each walkway's own parts (grating, stringers, brackets, rails), by its number. */
  readonly walks: readonly SteelWalkParts[];
  /** `null`: the reader has no right to prices. */
  readonly price: SteelPrice | null;
}

/** A point on the roof, east and north of the pin, `upM` over the ground. */
export interface SteelPoint extends GroundPoint {
  readonly upM: number;
}

/** One length the tape measures on the leg plan. */
export interface SteelPlanSize {
  readonly a: SteelPoint;
  readonly b: SteelPoint;
  readonly metres: number;
  /**
   * `along` the wall from the corner, `in` from the wall, `on` past the wall's end from the last leg
   * the wall reaches, `diagonal` to square the row. Each line says its plain length; the legs' numbers
   * stand on their dots.
   */
  readonly kind: 'along' | 'in' | 'on' | 'diagonal';
  /** The leg it ends at, by its number on the plan; for `on`, the leg it is measured from too. */
  readonly leg: number;
  readonly from?: number;
  /**
   * A length along the wall is drawn on the wall and stands off it, the way the plan's `off` says, one
   * place further for each length before it; lengths in from the wall to legs on one line stand beside
   * it, the way the plan's `back` says, the shortest on the line itself. The screen sets how far a place
   * is, so every length has its own line and room for its figure.
   */
  readonly tier?: number;
}

/** The leg plan of one table: its tape corner, each leg's distances from it, and the start block. */
export interface SteelPlanView {
  /** The table, by its place in the maker's answer. */
  readonly row: number;
  /** The tables a person steps through, and this one's place among them. */
  readonly at: number;
  readonly of: number;
  /** Where the tape starts, by its letter; `null` where no two walls meet near the table. */
  readonly corner: { readonly letter: string; readonly at: SteelPoint } | null;
  /** The way out from the wall, on the floor, that the lengths along it stand off; `null` with no corner. */
  readonly off: GroundPoint | null;
  /** The way back along the wall to the corner, that lengths in from it on one line stand off; `null` with none. */
  readonly back: GroundPoint | null;
  readonly sizes: readonly SteelPlanSize[];
  readonly legs: readonly { readonly n: number; readonly at: SteelPoint }[];
  /** The block set first, every other levelled to it with a string line; `null` with no block. */
  readonly start: {
    readonly n: number;
    readonly at: SteelPoint;
    readonly mm: number | null;
  } | null;
  /** No two walls meet near this table: a person taps two points for the tape to start. */
  readonly taps: boolean;
  /** The first point tapped, while the second is awaited. */
  readonly tapped: GroundPoint | null;
  /** The roofs whose steel has no leg (rails, brackets): this plan has nothing of theirs. */
  readonly legless: readonly RoofName[];
}

/** One step of how the steel is built. */
export interface SteelBuildView {
  readonly step: SteelBuildStep;
  /** Its place among the steps this roof has, from 0. */
  readonly at: number;
  readonly of: number;
  /**
   * Each part it puts up, one line for each size, counted as Parts counts it: the step's own part first,
   * then the bolts it puts in, their square plate washers and their crush sleeves, as they are bought.
   */
  readonly parts: readonly SteelPartLine[];
  /** The panels' step: how many panels; `null` for every other step. */
  readonly panels: number | null;
  /** The rafters' step, with legs on slots: their height rests on the clamp of their bolts alone. */
  readonly slotted: boolean;
  /** The legs' step: each welded tube leg's vent and drain hole before the zinc, mm, and how many legs. */
  readonly vents: readonly { readonly mm: number; readonly legs: number }[];
  /**
   * The legs' step: how many legs stand on base plates over J-bolts cast in their blocks (`cast`), and
   * how many have their anchors set in the slab; none for another step.
   */
  readonly fixings: readonly { readonly cast: boolean; readonly plates: number }[];
  /** The legs' step: the weld of each base plate to its leg, as the pack writes it; `null`: no plate. */
  readonly weld: string | null;
  /** What a person does in it, one for each kind of frame that has the step; none for the blocks'. */
  readonly does: readonly SteelBuildDoes[];
  /** The purlins' step: how its purlins lie by their sections (`purlinSidesOf`); `null` for another. */
  readonly purlins: PurlinSides | null;
  /** Each joint it tightens: its bolt, and the torque of the pack's table (`null`: the maker's value). */
  readonly tightens: readonly {
    readonly joint: SteelBuildTight;
    /** As it is bought: `M12 × 30, SS 304`. */
    readonly bolt: string;
    readonly nm: number | null;
    /** Through a closed tube: each over its crush sleeve. */
    readonly sleeved: boolean;
  }[];
  /** Days a block cast on site cures before steel stands on it; for the blocks' step alone. */
  readonly cureDays: number | null;
  /** The blocks cut the floor's waterproof coat here: restoring it is by others. `null`: no coat said. */
  readonly coatCuts: number | null;
  /** Play walks on through the steps by itself, until the last. */
  readonly playing: boolean;
}

/** The walk under the panels. */
export interface SteelWalkView {
  /** The free height to the lowest steel over the floor under the table walked under, m. */
  readonly freeM: number | null;
  /** The free height the market's subsidy asks under a walk-under frame; `null`: it asks none. */
  readonly askedM: number | null;
  /** *Raise this row*, by this much: a walk-under row under the asked height; `null` with none. */
  readonly raiseM: number | null;
}

/** What the views give the bar and the foot. */
export interface SteelViewsScreen {
  readonly parts: SteelPartsView | null;
  /** `none`: the steel is in and no table of it has a leg; `null`: it is still being made. */
  readonly plan: SteelPlanView | 'none' | null;
  readonly build: SteelBuildView | null;
  readonly walk: SteelWalkView | null;
  /** What the customer sees is open over the step (`useCustomerLook`): no mark of the steel, and no tap on it. */
  readonly customer: boolean;
  /** Some table stands on legs a person can walk among: the walk is offered under More. */
  readonly walkable: boolean;
  /** What the scene draws differently while a view stands; `null`: the step's own look. */
  readonly drawn: SteelViewDrawn | null;
  readonly moves: SteelViewMoves;
}

export interface SteelViewMoves {
  readonly open: (view: SteelViewKind) => void;
  /** The plan's other tables, one at a time. */
  readonly planStep: (by: 1 | -1) => void;
  /** A tap on the roof while the plan asks two points: the tape's start, then its way. */
  readonly planTap: (at: GroundPoint) => void;
  readonly buildStep: (by: 1 | -1) => void;
  /** Play, or pause it. */
  readonly buildPlay: () => void;
  /** The walk: the row under the eye raised to the asked height, one Undo step. */
  readonly raise: () => void;
}

/** The camera a view takes over from the studio's own while it stands. */
export type SteelCamera =
  /** Straight down on a table, its rows across the screen. */
  | {
      readonly kind: 'down';
      readonly middle: SteelPoint;
      readonly alongM: number;
      readonly acrossM: number;
      /** The way along its rows, radians anticlockwise from east. */
      readonly turn: number;
    }
  /** The eye 1.65 m over the floor, looking along the rows; it walks where a tap lands, inside the walls. */
  | {
      readonly kind: 'walk';
      readonly eye: SteelPoint;
      /** How high the eye stands over the floor, wherever it walks. */
      readonly eyeM: number;
      readonly look: SteelPoint;
      readonly floors: readonly SteelWalkFloor[];
      /** The free height's mark, from the floor up to the lowest steel. */
      readonly free: SteelWalkFree | null;
    };

/** A line up from the floor, `a`, to a point over it, `b`. */
export interface SteelUp {
  readonly a: SteelPoint;
  readonly b: SteelPoint;
}

/**
 * The free height under the table walked under: each place its lowest steel stands, from the floor up
 * to the steel's underside — the scene marks the nearest one the eye sees — and the table's legs, which
 * the mark's figure keeps off.
 */
export interface SteelWalkFree {
  readonly metres: number;
  readonly at: readonly SteelUp[];
  readonly legs: readonly SteelUp[];
}

/** What the scene draws differently while a view stands. */
export interface SteelViewDrawn {
  /** Glass in the step; solid in the walk and for the customer; none while the build has not reached them. */
  readonly panels: 'glass' | 'solid' | 'none';
  /**
   * How it is built: the steps done in zinc, the step shown lit in the studio blue, and the ground the
   * camera frames — every table whole, at its parts' middle height; `null` with nothing lit.
   */
  readonly build: {
    readonly done: SteelPartsDrawn;
    readonly lit: SteelPartsDrawn;
    readonly near: { readonly box: GroundBox; readonly upM: number } | null;
  } | null;
  readonly camera: SteelCamera | null;
  /** The leg plan's tape lengths, on the roof. */
  readonly plan: SteelPlanView | null;
}
