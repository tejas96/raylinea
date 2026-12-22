import type { YesNo } from './device-sheets';
import type { GroundPoint } from './ground';
import type { RoofMaterial } from './roof-material';
import type { SetMetres, Stored } from './roof-parts';
import type { PartId, PergolaId, WalkId } from './steel-ids';
import type { SetNumber } from './steel-values';

/**
 * What a design's steel keeps of the ground (`T-M05-005`): what a person said of each roof's floor
 * and of the land round the house, how often people come, the walkways and the pergolas. Only
 * floors, walkways and pergolas hold places: they ride with their roof (`steel-places.ts`).
 */

export const FLOOR_SLAB_HAS = ['cables', 'hollows'] as const;
export const FLOOR_COATS = ['paint', 'waterproof', 'bare'] as const;
/** Who restores a coat or makes a roof good: others by default, or the company itself. */
export const STEEL_SCOPES = ['others', 'ours'] as const;
export type SteelScope = (typeof STEEL_SCOPES)[number];
export const FLOOR_PURLINS = ['cold', 'angle', 'channel', 'wood'] as const;
export const CABLE_ANCHORS = ['edge_beam', 'parapet_rcc', 'purlins', 'brick', 'unknown'] as const;
/** A person's answer where "not known" is an answer too. */
export const YES_NO_UNKNOWN = ['yes', 'no', 'unknown'] as const;
export const TAKES_WEIGHTS = YES_NO_UNKNOWN;

/**
 * Bars under a sheet roof's cover, each kind from its own starting edge: their spacing, where the
 * first stands and any a person pulled, in metres from that edge as measured on the picture.
 */
export interface SteelBarsAt {
  readonly every: SetMetres;
  readonly from: number;
  readonly at?: readonly number[];
}

/** What a person said of a roof's floor, or of one side of a roof with several. */
export interface SteelFloor {
  /** The roof, by id. */
  readonly on: string;
  /** A side of a roof with two or more: a point inside it, as `sidesOff` names one. */
  readonly side?: GroundPoint;
  readonly slabMm?: SetNumber;
  readonly slabHas?: (typeof FLOOR_SLAB_HAS)[number];
  readonly coat?: (typeof FLOOR_COATS)[number];
  /** Who restores the coat round the blocks. */
  readonly coatScope?: SteelScope;
  readonly cobaMm?: SetNumber;
  readonly tileMm?: SetNumber;
  readonly soilMm?: SetNumber;
  /** The sides of the column stubs a cap is cast on; absent: the start (`steelAskStartsOf`). */
  readonly stubLongMm?: SetNumber;
  readonly stubWideMm?: SetNumber;
  /** 1 in N; absent: level. */
  readonly fallIn?: SetNumber;
  /** No drain marked: the person turns an arrow, a compass way clockwise from north. */
  readonly fallTo?: 'drains' | { readonly deg: number };
  readonly drains?: readonly GroundPoint[];
  readonly joints?: readonly (readonly GroundPoint[])[];
  /** Where the house below ends: porch, balcony. */
  readonly ends?: readonly (readonly GroundPoint[])[];
  /** A tape corner a person chose. */
  readonly start?: readonly { readonly at: GroundPoint; readonly toward: GroundPoint }[];
  /** Purlins, from the eave up the slope. */
  readonly lowBars?: SteelBarsAt;
  /** A sheet roof's purlins: picks the fastener. */
  readonly purlin?: { readonly kind: (typeof FLOOR_PURLINS)[number]; readonly mm?: SetNumber };
  /** Rafters, along the eave from the end they start at. */
  readonly rafters?: SteelBarsAt;
  /** Ribs or seams apart. */
  readonly ribM?: SetMetres;
  /**
   * One rib or seam a person tapped: the rest repeat by `ribM` from it. Absent: nothing snaps to a
   * rib, and the paper says "slide each to the nearest crest".
   */
  readonly ribAt?: GroundPoint;
  /** A rib's width at its crown. */
  readonly ribWideMm?: SetNumber;
  readonly lapAt?: GroundPoint;
  /** "Tap one lap": the rest repeat by the sheet's cover width. */
  readonly lapEveryM?: SetMetres;
  /** In-roof: who takes the old cover off and makes the roof good. */
  readonly coverScope?: SteelScope;
  /** A cable frame's pull; absent: not asked yet. */
  readonly cableAnchor?: (typeof CABLE_ANCHORS)[number];
  /** "Can this roof carry weights? Your engineer says"; absent: not asked yet. */
  readonly takesWeights?: (typeof TAKES_WEIGHTS)[number];
  /** A country tile: "A solid board below?" — a hanger bolt holds only in one; absent: not asked yet. */
  readonly solidBoard?: (typeof YES_NO_UNKNOWN)[number];
  readonly sheetMm?: SetNumber;
  readonly asbestos?: YesNo;
  readonly labNumber?: string;
  /** The beams below a slab: their spacing, one of them, and their compass way. */
  readonly beams?: { readonly every: SetMetres; readonly from: GroundPoint; readonly deg: number };
  /** Fragile parts: asbestos, old fibre cement, rusted sheet, skylights. */
  readonly fragile?: readonly (readonly GroundPoint[])[];
  /** A roof of `other`: the material it is like, asked once. Read open, as a roof's own material. */
  readonly like?: Stored<RoofMaterial>;
}

/**
 * What a person said of the ground round the house, asked once. The app works out no wind factor
 * from it: the engineer does. No answer is "not known" in the engineer's list.
 */
export interface SteelLand {
  /** A class of the market's own code; the words come from the pack. */
  readonly terrain?: string;
  readonly hill?: boolean;
  /** A factory, chemical or power plant within 1 km. */
  readonly factory?: boolean;
}

/**
 * Days a year and hours a day people work there: sets the start width and stairs. A fact of the
 * place: a site moved away clears it.
 */
export interface SteelUse {
  readonly days: number;
  readonly hours: number;
}

/** The kinds of walkway, one for each kind of roof it crosses. Kinds, materials and fixings read open. */
export const WALK_KINDS = [
  'path',
  'pavers',
  'sheet',
  'seam',
  'hook',
  'staging',
  'steps',
  'pads',
  'raised',
  'under',
] as const;
export type WalkKind = Stored<(typeof WALK_KINDS)[number]>;
export const WALK_MADE = ['frp', 'aluminium', 'gi', 'rubber', 'concrete'] as const;
/** What holds a walkway, as the table's third column. */
export const WALK_FIXES = [
  'none',
  'loose',
  'welded',
  'crest',
  'clamp',
  'hookbolt',
  'battens',
  'rafters',
  'legs',
  'posts',
  'hangers',
] as const;
export const WALK_EDGES = ['none', 'rail'] as const;
export type WalkEdge = (typeof WALK_EDGES)[number];
export const WALK_UPS = ['ladder', 'stairs', 'door'] as const;
/** What carries a person from one stretch to the next where a walkway is split: over a wall, a gutter, a pipe. */
export const WALK_PIECES = ['step', 'stairs', 'ladder', 'bridge'] as const;
export const WALK_GUARDS = ['cage', 'line', 'none'] as const;

/**
 * A walkway of any kind. Left and right are seen along its line from its first point; a join is
 * metres along the line, so it grows with the line when the roof's picture is sized.
 */
export interface SteelWalk {
  readonly id: WalkId;
  /** The roof, by id. */
  readonly on: string;
  /** Along its middle. */
  readonly line: readonly GroundPoint[];
  readonly kind: WalkKind;
  readonly made:
    | Stored<(typeof WALK_MADE)[number]>
    | { readonly own: string; readonly kgM2: number };
  readonly widthM: SetMetres;
  readonly heightM?: SetMetres;
  readonly fix: Stored<(typeof WALK_FIXES)[number]>;
  /** The ends are closed by default. */
  readonly edges: {
    readonly left: WalkEdge;
    readonly right: WalkEdge;
    readonly start: WalkEdge;
    readonly end: WalkEdge;
    readonly toe: { readonly left: boolean; readonly right: boolean };
  };
  /**
   * The Panels step's lifeline that runs along it: every wire, one a stretch, by id. They move, split
   * and go with the walkway in the same change; absent, the walkway has no lifeline.
   */
  readonly wires?: readonly [string, ...string[]];
  /** A T or a stretch joined to another walkway, metres along this one. */
  readonly joins?: readonly {
    readonly walk: WalkId;
    readonly at: number;
    /** A stretch split off this one: what carries a person across; absent, a T where the two meet. */
    readonly piece?: (typeof WALK_PIECES)[number];
  }[];
  readonly up?: {
    readonly kind: (typeof WALK_UPS)[number];
    readonly at: GroundPoint;
    readonly guard: (typeof WALK_GUARDS)[number];
    readonly gate: boolean;
    readonly stairWidthM?: SetMetres;
  };
}

/** A pergola: rows of one height and tilt, less than its frame's span apart. */
export interface SteelPergola {
  readonly id: PergolaId;
  /** The panel rows, by id. */
  readonly rows: readonly string[];
  /** Written once a person moves one. */
  readonly posts?: readonly {
    readonly id: PartId;
    readonly at: GroundPoint;
    readonly hand?: true;
  }[];
}
