import {
  BOLT_FINISHES,
  BOLT_SIZES,
  type BoltFinish,
  type BoltSize,
  isBoltSize,
  STEEL_COATS,
  STEEL_JOINTS,
  STEEL_KEPT_JOINTS,
  STEEL_MATS,
  STEEL_SHAPES,
  type SteelBoltStart,
  type SteelCoat,
  type SteelJoint,
  type SteelKeptJoint,
  type SteelMat,
  type SteelRules,
  type SteelSection,
  type SteelSlots,
  type SteelTiedBars,
} from '../format/steel-facts';
import type { SetMetres, Stored, ValueSource } from './roof-parts';
import type { SteelFrameId } from './steel-ids';
import type { SetNumber, SetShare, SteelPurlinCount } from './steel-values';

/**
 * A frame of a design's steel: what holds its panels, the size of each part, the feet,
 * the bolts and every other number the maker used, copied in, so a market fact that changes later
 * moves nothing.
 */

/**
 * The ready frames a design may take, and a company's own. Read as an open name: ground mounts,
 * carports and solar tiles come with their own tasks. A frame of `railless`, `cable`, `in_roof`,
 * `pergola` or `own` carries the block of that name; a name this release does not know is not checked.
 */
export const STEEL_READY = [
  'channel',
  'strut',
  'tube',
  'short_rail',
  'long_rail',
  'railless',
  'hook',
  'clamp',
  'flashed',
  'weights',
  'cable',
  'in_roof',
  'pergola',
  'own',
] as const;
export type SteelReady = Stored<(typeof STEEL_READY)[number]>;

/** How a panel is held: clamps on the purlins, or bolts through the panel's own holes. */
export const STEEL_HOLDS = ['clamps', 'bolts'] as const;
export type SteelHold = (typeof STEEL_HOLDS)[number];

/** A word for every brace of a row at once: none, or one in every bay. */
export const STEEL_BRACES_WORDS = ['none', 'every'] as const;
export type SteelBracesWord = (typeof STEEL_BRACES_WORDS)[number];

/** The parts a frame names a size for. */
export const STEEL_FRAME_PARTS = ['leg', 'rafter', 'purlin', 'brace', 'rail'] as const;
export type SteelFramePart = (typeof STEEL_FRAME_PARTS)[number];
/** The parts a hand may size: those, and a beam from leg to leg over a thing. */
export const STEEL_PARTS = [...STEEL_FRAME_PARTS, 'beam'] as const;
export type SteelPart = (typeof STEEL_PARTS)[number];

// The vocabularies and shapes a market's pack names too: one copy, in the pack's facts.
export {
  BOLT_FINISHES,
  BOLT_SIZES,
  type BoltFinish,
  type BoltSize,
  isBoltSize,
  STEEL_COATS,
  STEEL_JOINTS,
  STEEL_KEPT_JOINTS,
  STEEL_MATS,
  STEEL_SHAPES,
  type SteelCoat,
  type SteelJoint,
  type SteelKeptJoint,
  type SteelMat,
  type SteelRules,
  type SteelSection,
  type SteelSlots,
  type SteelTiedBars,
};

/** A section's shape. Read as an open name: a later maker may carry another. */
export type SteelShape = Stored<(typeof STEEL_SHAPES)[number]>;

/** A section of a part, as the pack's table gives it, and who set it. */
export interface SteelSize extends SteelSection {
  readonly shape: SteelShape;
  readonly setBy: ValueSource['setBy'];
}

export interface SteelBolt extends SteelBoltStart {
  /**
   * A bolt: the pack's torque table by size and finish. The clamp: the pack's `clamp.torqueNm`
   * (16 Nm), the one value the panel makers share. The joint `anchor` (resin and wedge anchors, the
   * J-bolt nuts of a block or a cap): the anchor maker's setting torque, or for a J-bolt the block
   * maker's or the engineer's value, typed with it, never the table. `null`: "Tighten to the maker's
   * value".
   */
  readonly torqueNm: number | null;
  /**
   * Leg to rafter only: the least length for the bolts through the cleat plate and the rafter, mm;
   * `long` is then the least through the plate and the leg. Absent: `long` for both, as a release
   * before it wrote and reads them; the joint sheet writes it with every leg to rafter bolt.
   */
  readonly rafterLong?: number;
}

/** A leg to rafter bolt's least length through the plate and the rafter: `long` where none is written. */
export const rafterLongOf = (bolt: Pick<SteelBolt, 'long' | 'rafterLong'>): number =>
  bolt.rafterLong ?? bolt.long;

/**
 * tied: a block tied into the slab with bars; raised: a garden block that rises above the soil; cap: a
 * cap cast on a column stub, made by the maker where a stub stands near a foot. Read as an open name: a
 * ground mount brings its own.
 */
export const FOOT_KINDS = [
  'block',
  'tied',
  'bolt',
  'raised',
  'pile',
  'mat',
  'roof',
  'cap',
] as const;
export type FootKind = Stored<(typeof FOOT_KINDS)[number]>;

export interface SteelFoot {
  readonly kind: FootKind;
  readonly sizeMm: readonly [number, number, number];
  readonly anchorMm: number;
  readonly plateMm: readonly [number, number, number];
  /** Tied: bars glued into the slab. */
  readonly bars?: SteelTiedBars;
  /** Raised: how far the block rises above the soil. */
  readonly aboveSoilMm?: number;
}

/** What a source names of a frame: the source, the wind it names (`null`: none), and the rest. */
export interface SteelLimits {
  /** `MNRE 318/17/2024`, a maker's table, or `engineer`. */
  readonly source: string;
  readonly windMs: number | null;
  readonly lowM?: number;
  readonly spanM?: number;
  readonly panelLongM?: number;
  readonly tiltDeg?: number;
  readonly houseM?: number;
  readonly ground?: string;
  readonly edgeStrip?: boolean;
}

/**
 * How a maker's part is counted: a panel, a row, a metre of row; a metre of the block's top, side or
 * bottom edge; a metre of the roof's edge; each of the part marked `anchor`; or a roof. Read as an
 * open name: a part counted another way by a later studio is listed, not counted.
 */
export const MAKER_PART_PER = [
  'panel',
  'row',
  'row_m',
  'top_m',
  'side_m',
  'bottom_m',
  'edge_m',
  'anchor',
  'roof',
] as const;
export type MakerPartPer = Stored<(typeof MAKER_PART_PER)[number]>;

/**
 * A part of a maker's table, typed from its sheet. At most one part is marked `anchor`: the one other
 * parts are counted per, so a part counted `per: 'anchor'` needs it. Counts round up once per roof:
 * the anchor part first, then the parts counted per anchor.
 */
export interface MakerPart {
  readonly name: string;
  readonly per: MakerPartPer;
  readonly n: number;
  readonly anchor?: true;
}

export const PERGOLA_RAINS = ['gaps', 'gutter', 'sheet'] as const;
export type PergolaRain = (typeof PERGOLA_RAINS)[number];

/** Rail-less: the bracket follows the roof material. */
export interface SteelRailless {
  /** Bracket and clamp over the sheet: the row's low edge. */
  readonly heightMm: SetNumber;
  /** From the bracket maker: 4, 4, 0. */
  readonly screws: { readonly rib: number; readonly crown: number; readonly seam: number };
  readonly ribMostMm: SetNumber;
  readonly sheetLeastMm: SetNumber;
  /** The seam clamp maker's torque. */
  readonly seamNm: SetNumber | null;
  /** Bonding jumper and cable clips a panel, from the bracket maker's sheet. */
  readonly parts: readonly MakerPart[];
}

/** A cable frame: a maker's system, typed from its table. */
export interface SteelCable {
  readonly maker: string;
  readonly mostDeg: SetNumber;
  readonly kgM2: SetNumber;
  /** The anchor maker's least spacing between two anchors. */
  readonly anchorGapMm: SetNumber;
  readonly parts: readonly MakerPart[];
}

/** An in-roof kit, typed from its sheet. */
export interface SteelInRoof {
  readonly maker: string;
  readonly leastDeg: SetNumber;
  /** Margin to hips, verges and ridge. */
  readonly edgeMm: SetNumber;
  /** The gap between panels the kit takes. */
  readonly joinMm: SetNumber;
  readonly panelMm: {
    readonly long: readonly [number, number];
    readonly short: readonly [number, number];
  };
  /** The row's low edge in the kit. */
  readonly lowMm: SetNumber;
  readonly parts: readonly MakerPart[];
}

/** A frame of the design. Every number the maker used is copied in. */
export interface SteelFrame {
  readonly id: SteelFrameId;
  readonly ready: SteelReady;
  readonly railless?: SteelRailless;
  readonly cable?: SteelCable;
  readonly inRoof?: SteelInRoof;
  /** A pergola people stand under: its beams' span and overhang, and how rain is let through. */
  readonly pergola?: {
    readonly spanM: SetMetres;
    readonly overhangM: SetMetres;
    readonly rain: PergolaRain;
    /** From the source in `limits`; `null`: "An engineer sizes the beams". */
    readonly beams: SteelSize | null;
  };
  /** The company frame it came from, by the `steel_frame` row's id. */
  readonly own?: string;
  readonly name?: string;
  /** What the frame's own source names; every ready frame has one. */
  readonly limits: SteelLimits;
  readonly hold: SteelHold;
  readonly parts: Readonly<Record<SteelFramePart, SteelSize | null>>;
  readonly spanM: SetMetres;
  readonly endShare: SetShare;
  /** Typed as metres: wins over the share. */
  readonly endM?: SetMetres;
  /** Purlins under one tier of panels. */
  readonly purlins: SteelPurlinCount;
  /**
   * *All rows* said of the braces: none, or in every bay; absent, the maker's own rule. A row's own
   * word wins over it.
   */
  readonly braces?: SteelBracesWord;
  /** Where the purlins hold the panel, as a share of its length. */
  readonly clampShare: SetShare;
  /**
   * MNRE 3.7 wind shield along each row's upper edge: it starts as the pack's `shield` on a subsidy
   * job (`isSubsidyAvailable`), and a person switches it.
   */
  readonly shield: boolean;
  readonly foot: SteelFoot;
  /** A weights frame: `null` until a maker's table or the engineer gives it. */
  readonly ballast: { readonly kgEach: SetNumber; readonly count: number } | null;
  /** Rail support spacing in the middle and in the edge strip; `edgeM` `null`: the same everywhere. */
  readonly rail: { readonly everyM: SetMetres; readonly edgeM: SetMetres | null } | null;
  readonly slots: SteelSlots;
  readonly bolts: Readonly<Record<SteelKeptJoint, SteelBolt>>;
  readonly rules: SteelRules;
  readonly coat: SteelCoat;
  readonly zincUm: number | null;
  readonly barM: SetMetres;
  /** The longest piece people can carry up to this roof; absent: a whole bar (`barM`). */
  readonly carryM?: SetMetres;
  readonly sawMm: number;
  /** The longest bar run before a heat gap. */
  readonly runM: SetMetres;
}
