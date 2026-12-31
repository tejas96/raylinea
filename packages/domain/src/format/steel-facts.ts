/**
 * The steel a market's frames start from: the sections it carries with their weight a
 * metre, the start sizes by the free height under the panels, the feet, the bolts and their torque,
 * and every other number the steel maker reads, each group with its source. A person changes each one
 * on the frame, and the value then counts as theirs; the frame keeps its own copy, so a pack revised
 * later moves no saved design. Every value has a default in the code (`STEEL_FACTS_DEFAULT`), so a
 * pack stored before it still opens. Lengths in metres, sections and plates in mm. A value marked
 * *ours, confirm* is the product's own start, no rule is cited for it, and an installer and an
 * engineer confirm it before the Structure step ships.
 */

import type { PackLabel } from './languages';
import type { SteelFixingFacts } from './steel-fixing-facts';
import type { SteelJointFacts } from './steel-joint-facts';
import type { WalkwayBuild, WalkwayRule } from './walkway-build';

export type { SteelFixingFacts } from './steel-fixing-facts';
export type { SteelJointFacts } from './steel-joint-facts';
export type { WalkwayBuild, WalkwayRule } from './walkway-build';

/** A section's shape. Read as an open name: a later maker may carry another. */
export const STEEL_SHAPES = [
  'c',
  'u',
  'strut',
  'square',
  'box',
  'pipe',
  'angle',
  'z',
  'hat',
  'rail',
] as const;
export const STEEL_MATS = ['steel', 'aluminium'] as const;
export type SteelMat = (typeof STEEL_MATS)[number];
/** What a cubic metre of each weighs, in kilos. */
export const METAL_KG_M3: Readonly<Record<SteelMat, number>> = { steel: 7_850, aluminium: 2_700 };
/** Hot-dip zinc after cutting, or ZAM sheet cut after its coat. */
export const STEEL_COATS = ['hot_dip', 'zam'] as const;
export type SteelCoat = (typeof STEEL_COATS)[number];
export const BOLT_SIZES = [8, 10, 12, 16] as const;
export type BoltSize = (typeof BOLT_SIZES)[number];
/** Whether a number is a bolt size the steel knows: every schema reads the list through this. */
export const isBoltSize = (value: number): value is BoltSize =>
  (BOLT_SIZES as readonly number[]).includes(value);
/** Stainless A2 (SS-304), or hot-dip zinc grade 8.8. */
export const BOLT_FINISHES = ['ss304', 'hdg88'] as const;
export type BoltFinish = (typeof BOLT_FINISHES)[number];
/** The joints bolts hold; a leg's base plate is welded to it in the workshop (`weld`), never bolted. */
export const STEEL_JOINTS = [
  'leg_rafter',
  'rafter_purlin',
  'brace',
  'clamp',
  'panel_bolt',
  'bar_join',
  'anchor',
] as const;
export type SteelJoint = (typeof STEEL_JOINTS)[number];
/**
 * The joints a frame and a pack keep a bolt for: the bolted ones and `leg_plate`, which the release
 * before this one reads as required in every frame. Nothing here reads it — the plate is welded — and
 * it goes once no reader asks for it.
 */
export const STEEL_KEPT_JOINTS = [...STEEL_JOINTS, 'leg_plate'] as const;
export type SteelKeptJoint = (typeof STEEL_KEPT_JOINTS)[number];

/**
 * A section, in mm: the one shape a market's table and a frame's part both hold. Its weight a metre
 * is the maker's printed one, never a formula.
 */
export interface SteelSection {
  readonly shape: string;
  readonly h: number;
  readonly b: number;
  readonly t: number;
  readonly lip?: number;
  readonly kgM: number;
  readonly mat: SteelMat;
  /** `IS 2062`, `IS 4923`, `AA6063-T6`: printed on every paper; the strength class is the engineer's. */
  readonly grade: string;
}

/** A section the market's steel comes in. */
export interface SteelSectionFact extends SteelSection {
  /** The pack's own name for it, which the height bands name. */
  readonly key: string;
  /** The table the size and its weight come from. */
  readonly source: string;
}

/** Bars glued into the slab under a tied block: how many, their thickness and how deep, in mm. */
export interface SteelTiedBars {
  readonly n: number;
  readonly dMm: number;
  readonly deepMm: number;
}

/** Slotted holes, width × length in mm: in a leg's plate, and in a cleat. */
export interface SteelSlots {
  readonly legMm: readonly [number, number];
  readonly cleatMm: readonly [number, number];
}

/** The start sizes up to a free height under the low edge; `null`: any height over the band before. */
export interface SteelHeightBand {
  readonly upToM: number | null;
  readonly leg: string;
  readonly rafter: string;
  readonly purlin: string;
  readonly brace: string;
  readonly plateMm: number;
}

/**
 * What fixes a rail's foot to a sloped roof: a self-drilling screw into a sheet's crest (`screw`), one
 * through the sheet into a cold-formed purlin up to 3 mm, a J-hook bolt round a purlin's flange, a coach
 * screw into wood. Its size in mm: the thread across and the length under the head.
 */
export const STEEL_FIXINGS = ['screw', 'purlin_screw', 'j_hook', 'coach_screw'] as const;
export type SteelFixing = (typeof STEEL_FIXINGS)[number];
export type SteelFixingSize = { readonly dMm: number; readonly longMm: number };

/** A bolt as a frame starts it: its size, length in mm, how many a joint and its finish. */
export interface SteelBoltStart {
  readonly d: BoltSize;
  readonly long: number;
  /**
   * How many a joint takes; leg to rafter: as many through the leg and as many again through the
   * rafter, the cleat plate between them (`legCleatOf`).
   */
  readonly n: number;
  readonly finish: BoltFinish;
}

/** One line of a bolt maker's torque table. */
export interface SteelTorqueRow {
  readonly d: BoltSize;
  readonly finish: BoltFinish;
  readonly nm: number;
}

/**
 * The numbers the maker follows that a frame copies in beside its own (`SteelFrame.rules`). The last
 * four came later: a frame saved before them has none, and the maker then reads the market's.
 */
export interface SteelRules {
  /** Legs along one rafter at most this far apart. */
  readonly rafterSpanM: number;
  /** A rafter passes its first and last purlin by this much. */
  readonly rafterPastM: number;
  /** A bay longer than this takes a sag rod. */
  readonly sagRodM: number;
  /** Braces from a leg this tall, in the first bay and every `braceEvery`th. */
  readonly braceFromM: number;
  readonly braceEvery: number;
  /** A run over the frame's `runM` is offered as two rows this far apart: two end clamps need it. */
  readonly splitGapM: number;
  /** Roof hooks apart. */
  readonly hookM: number;
  /** Rail feet apart over the purlins. */
  readonly railFootM: number;
  /** A walk-under frame's knee brace, down the leg and along the bar. */
  readonly kneeM: number;
  /** The bar's ragged end the cut plan never uses: a bar gives its length less this. */
  readonly sawRestMm: number;
  /** Free height over a walkway (ISO 14122-2), one number for every screen, paper and check. */
  readonly headRoomM: number;
  /** The lowest panel edge, one number for every screen, paper and check. */
  readonly lowEdgeM: number;
  /** How far a foot keeps from a skylight's or a hatch's edge. */
  readonly footClearM?: number;
  /** The most the end past the last leg may hang, as a share of a span. */
  readonly endShareMost?: number;
  /** The shortest piece the cut plan cuts. */
  readonly pieceLeastM?: number;
  /** The free height under a walk-under frame the market's subsidy asks; `null`: it asks none. */
  readonly walkUnderFreeM?: number | null;
}

/** The fact groups that carry no source of their own: `sources` names one for each. */
export const STEEL_FACT_GROUPS = [
  'spanM',
  'sagRodMm',
  'endShare',
  'clamp',
  'foot',
  'slots',
  'bolts',
  'coat',
  'zinc',
  'weld',
  'shield',
  'beamOverThing',
  'weights',
  'bar',
  'heatGap',
  'sheetRail',
  'fixings',
  'sheetPurlinsM',
  'fallIn',
  'clearM',
  'cleaningReachM',
  'walkway',
  'soilKgM2Per10Cm',
  'rules',
  'tieFromWindMs',
  'joints',
  'fixingSizes',
] as const satisfies readonly (keyof SteelMarketFacts)[];
export type SteelFactGroup = (typeof STEEL_FACT_GROUPS)[number];

export interface SteelMarketFacts {
  readonly sections: readonly SteelSectionFact[];
  /** In height order; only the last one is open above (`upToM: null`). */
  readonly bands: readonly SteelHeightBand[];
  /** Where the bands come from; `null`: Raylinea's own start, not a code. */
  readonly bandsSource: string | null;
  /** Legs apart at most: a frame on the roof, and one people walk under. */
  readonly spanM: { readonly low: number; readonly walkUnder: number };
  readonly sagRodMm: number;
  /** The end that hangs past the last leg, as a share of a span; its most is a rule (`endShareMost`). */
  readonly endShare: { readonly start: number };
  /**
   * Purlins hold the panel this share of its length from each end, give or take `slackMm`, and the
   * clamp's bolt takes `torqueNm`, never the torque table.
   */
  readonly clamp: { readonly share: number; readonly slackMm: number; readonly torqueNm: number };
  readonly foot: {
    /** Its J-bolts are the frame's `anchor` bolts. */
    readonly block: {
      readonly sizeMm: readonly [number, number, number];
      readonly concrete: string;
    };
    readonly tiedBars: SteelTiedBars;
    readonly raisedAboveSoilMm: number;
    readonly bolt: {
      readonly plateMm: readonly [number, number, number];
      readonly tallPlateMm: readonly [number, number, number];
      readonly anchor: SteelBoltStart;
    };
    /** A bolt reaches at most this share of the slab. */
    readonly slabDepthShare: number;
    /** Block sizes offered, smallest first; the start block is `block.sizeMm`. */
    readonly blocksMm: readonly (readonly [number, number, number])[];
    /** Days a block cast on site cures before steel stands on it. */
    readonly cureDays: number;
  };
  readonly slots: SteelSlots;
  readonly bolts: Readonly<Record<SteelKeptJoint, SteelBoltStart>>;
  /** How the bolted joints are made: edge distances, plate washers, sleeves, vent holes. */
  readonly joints: SteelJointFacts;
  readonly torque: { readonly source: string; readonly rows: readonly SteelTorqueRow[] };
  readonly coat: SteelCoat;
  readonly zinc: { readonly um: number; readonly choicesUm: readonly number[] };
  readonly weld: string;
  /**
   * The wind shield along each row's upper edge starts on (MNRE 3.7 asks it on subsidy jobs). Whether
   * a job takes the subsidy is the market's subsidy pack, for the lead's segment (`isSubsidyAvailable`).
   */
  readonly shield: boolean;
  /** A beam from leg to leg over a thing, by section key. */
  readonly beamOverThing: string;
  readonly weights: {
    readonly concrete: string;
    readonly airMm: { readonly least: number; readonly most: number };
  };
  /** A stock bar's length and the saw's cut; the shortest piece is a rule (`pieceLeastM`). */
  readonly bar: { readonly m: number; readonly sawMm: number };
  /** The longest run before a heat gap, by material, and the gap between the bars' ends. */
  readonly heatGap: {
    readonly steelM: number;
    readonly aluminiumM: number;
    readonly gapMm: number;
  };
  /** Each fixing of a rail's foot on a sloped roof, by its size; a rail maker's own screws win. */
  readonly fixings: Readonly<Record<SteelFixing, SteelFixingSize>>;
  /** Anchors' edge distance, hanger bolts, clamps' bolts and the nylon washer near the sea. */
  readonly fixingSizes: SteelFixingFacts;
  readonly sheetRail: {
    readonly shortMm: number;
    readonly sheetLeastMm: number;
    readonly screws: number;
  };
  /** Where a sheet roof's purlin slider starts. */
  readonly sheetPurlinsM: number;
  /** A fall a person sets starts at 1 in this. */
  readonly fallIn: number;
  /** Kept from a skylight's or a hatch's edge by a person's way; a foot's is a rule (`footClearM`). */
  readonly clearM: { readonly person: number };
  readonly cleaningReachM: number;
  readonly walkway: {
    /** Start width for occasional use, and once people come past either number of `busy`. */
    readonly widthM: number;
    readonly busyWidthM: number;
    readonly busy: { readonly days: number; readonly hours: number };
    readonly rule: WalkwayRule | null;
    readonly build: WalkwayBuild;
  };
  /** Wet soil on a roof garden, each 10 cm deep. */
  readonly soilKgM2Per10Cm: number;
  /** Every rule, the later ones too: a frame made now copies them all. */
  readonly rules: Required<SteelRules>;
  /** From this code wind, as from a cyclone near, every block foot starts tied. */
  readonly tieFromWindMs: number;
  /**
   * The land round a house as the market's wind code sorts it, asked once (`SteelLand.terrain` keeps a
   * class's `short`, the code's own term): the code, and each class with words a person knows it by, the
   * most open land first, where the wind is strongest.
   * `null`: the pack names none, and the land is not asked.
   */
  readonly land: {
    readonly code: string;
    readonly classes: readonly { readonly short: string; readonly label: PackLabel }[];
  } | null;
  /** The strip along a roof's edges where the wind pulls hardest, by the market's code; `null`: none named. */
  readonly edgeStrip: EdgeStripRule | null;
  /** Where each group's numbers come from, as the app shows it beside them. */
  readonly sources: Readonly<Record<SteelFactGroup, string>>;
}

/**
 * Where the wind pulls hardest on a roof, by the market's own code: a strip along every edge
 * of the roof's outline, as wide as `heightShare` of its walls' height or `sideShare` of its short
 * side, the smaller, and along the ridge of a two-sided roof where `ridge`. IS 875 Part 3, Tables 6
 * and 7: the wall's height or 0.15 of the short side, also along the ridge.
 */
export interface EdgeStripRule {
  readonly heightShare: number;
  readonly sideShare: number;
  readonly ridge: boolean;
  readonly source: string;
}
