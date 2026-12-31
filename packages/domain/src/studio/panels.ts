import type { GroundPoint } from './ground';
import type { SetDegrees, SetMetres, Stored, ValueSetter } from './roof-parts';

/**
 * The panels of a design: rows of panels on its roofs, the panel models they use, the
 * areas a person keeps free and the safety items. One optional key of the design document; a design
 * without it has no panels. Every point is a place of its roof on the picture on screen, as the
 * roof's own corners are, so a row rides with its roof (`panels-ride.ts`).
 *
 * The limits below are what a reader takes. A studio that writes panels may stop earlier; none may
 * go past them, because the save would be refused.
 */

/** The largest fall of a panel's power that a datasheet may say, in percent: past it a digit slipped. */
export const PANEL_FALL_MAX_PCT = { firstYearFallPct: 10, yearlyFallPct: 5 } as const;
/** Panel models a stored design may hold. */
export const PANEL_KINDS_READ_MAX = 20;
/** Scheme marks one panel model may carry. */
export const PANEL_MARKS_READ_MAX = 10;
/** Rows a stored design may hold; a row is up to 1,200 panels. */
export const PANEL_ROWS_READ_MAX = 3_000;
/** Panels along one row. */
export const PANELS_ACROSS_MAX = 100;
/** Panels up the tilt of one row, on each side of a tent. */
export const PANELS_UP_MAX = 6;
/** Panels taken out of their rows, in the whole design. */
export const PANELS_OUT_READ_MAX = 5_000;
/** Areas kept free, and the corners of one and of all of them together. */
export const PANEL_AREAS_READ_MAX = 200;
export const PANEL_AREAS_MAX = 100;
export const PANEL_AREA_CORNERS_MAX = 50;
export const PANEL_AREA_CORNERS_TOTAL_MAX = 2_000;
/** Sides of one roof a person turned off. */
export const PANEL_SIDES_OFF_MAX = 50;
/** The places people come up, the rails and lifelines, and the lightning rods of a design. */
export const PANEL_WAYS_UP_MAX = 50;
export const PANEL_LINES_MAX = 200;
export const PANEL_RODS_MAX = 50;

export const PANEL_WATT_MAX = 2_000;
export const PANEL_SIDE_MIN_MM = 200;
export const PANEL_SIDE_MAX_MM = 5_000;
/** The ends of any other number of a datasheet. */
export const PANEL_FACT_MIN = -1_000;
export const PANEL_FACT_MAX = 10_000;
export const PANEL_TILT_MAX_DEG = 90;
export const PANEL_LOW_MAX_M = 20;
export const PANEL_GAP_MAX_M = 1;
export const PANEL_WAY_MAX_M = 5;
export const PANEL_ROD_MAX_M = 20;
/** The least a person sets a lightning rod to, on a slider or typed: a shorter mast guards nothing (ours, confirm). */
export const PANEL_ROD_LEAST_M = 1;
/** Where a lightning rod's slider ends, in every step that sets it. */
export const PANEL_ROD_SLIDE_M = 10;
export const PANEL_LINE_MAX_M = 5;
export const PANELS_WANTED_MAX = 100_000;
export const PANELS_ASKED_KWP_MAX = 100_000;

/**
 * A panel's datasheet, in the studio's own copy; `null` where the datasheet gives none. The catalog
 * takes numbers no panel has (a length typed in centimetres), and a save that holds one is refused: a
 * fact past the ends above is copied as `null`, so a person fills it in as a missing one.
 */
export interface PanelFacts {
  readonly watt: number | null;
  readonly lengthMm: number | null;
  readonly widthMm: number | null;
  readonly technology: string | null;
  readonly weightKg: number | null;
  readonly vocV: number | null;
  readonly vmpV: number | null;
  readonly iscA: number | null;
  readonly impA: number | null;
  readonly tempCoeffVocPct: number | null;
  readonly tempCoeffPmaxPct: number | null;
  readonly bifacialityPct: number | null;
  readonly warrantyYears: number | null;
  /**
   * Where a clamp may hold the panel on its clamped edge, from its corner, in mm, and whether its maker
   * allows clamps on its short side (rail-less and cable frames read them); the spacing of
   * its mounting holes, for bolts through the panel. The catalog does not carry them yet, so a design
   * from before them has none: a person types a missing one once, and it joins `filledIn`.
   */
  readonly clampFromMm?: number | null;
  readonly clampToMm?: number | null;
  readonly clampShortSide?: boolean | null;
  readonly holeSpacingMm?: number | null;
  /**
   * How tall the panel's frame stands, mm, from its datasheet: its end clamps and their
   * bolts are sized by it. A design from before it has none: a person types it once on the card.
   */
  readonly frameMm?: number | null;
  /**
   * The most volts it may stand in a string, and the largest fuse its string may have. A
   * design from before the wiring has neither: not known, and a careful guess stands in.
   */
  readonly maxSystemV?: number | null;
  readonly maxFuseA?: number | null;
  /**
   * How much less it gives after its first year, and in each year after that one, in percent: its warranty's
   * own words. A design from before the energy facts has neither: the market's start value stands in.
   */
  readonly firstYearFallPct?: number | null;
  readonly yearlyFallPct?: number | null;
}

/**
 * A panel model the design uses. Its facts are copied in, so a design never changes when the
 * catalog does. The first one is the design's main panel.
 */
export interface PanelKind {
  readonly id: string;
  /** The catalog item it came from, by its id; `null` for one a person typed here. */
  readonly item: string | null;
  readonly brand: string;
  readonly model: string;
  /** The market's scheme keys it carries, as `ALMM` or `DCR`. */
  readonly marks: readonly string[];
  readonly spec: PanelFacts;
  /** The facts a person filled in here, by name. */
  readonly filledIn: readonly Stored<keyof PanelFacts>[];
}

/** How a row is held: by blocks, bolts, a frame people walk under, weights, or flat on the roof. */
export const PANEL_HOLDS = ['blocks', 'bolted', 'walk_under', 'weights', 'flat_on'] as const;
export type KnownHold = (typeof PANEL_HOLDS)[number];
export type PanelHold = Stored<KnownHold>;

/** Some panels of the design, each by its row and its place there. */
export type PanelPlaces = readonly { readonly row: string; readonly cell: number }[];

/** One table of panels on a roof. */
export interface PanelRow {
  readonly id: string;
  /** The roof it stands on, by id. */
  readonly on: string;
  readonly kind: string;
  /** A tent is one east–west pair of rows, back to back; it moves as one. */
  readonly form: Stored<'row' | 'tent'>;
  /** The middle of its footprint, seen from above. */
  readonly at: GroundPoint;
  /**
   * The compass direction its low edge looks to, 0 to 360, clockwise from north. In a tent it is the
   * first side's; the other side looks back.
   */
  readonly turnDeg: number;
  /** The panel's long side lies up the tilt, or along the row. */
  readonly way: Stored<'upright' | 'sideways'>;
  readonly across: number;
  readonly up: number;
  /**
   * The places with no panel: tier × `across` + place. The low tier is the first, and a tier counts
   * from the left as you look the way the low edge looks. A tent counts its first side first.
   */
  readonly out: readonly number[];
  /** From level on a flat roof; from the roof's side on a sloped one. */
  readonly tilt: SetDegrees;
  /**
   * The low edge's height: straight up from the roof on a flat one, and square to the side, to the
   * underside of the panels' frame, on a sloped one.
   */
  readonly low: SetMetres;
  /** Between its panels, along and up; at a tent's top, `ridgeGapOf`. */
  readonly gap: SetMetres;
  /** What holds it to the roof. One roof may hold rows of two kinds, so each row says its own. */
  readonly hold: PanelHold;
  readonly locked?: boolean;
  readonly setBy: ValueSetter;
}

/**
 * What a person last chose on the card for a roof, so the card opens with it again. It is never
 * where a shown number comes from: every number comes from the rows.
 */
export interface PanelSetup {
  readonly on: string;
  readonly kind: string;
  readonly hold: PanelHold;
  /** Absent on a sloped roof, where panels lie on its sides. */
  readonly lie?: Stored<'house' | 'sun' | 'east_west' | 'block'>;
  /** Absent, the studio picks it for each row. */
  readonly way?: PanelRow['way'];
  readonly want: { readonly count: number; readonly setBy: ValueSetter };
  readonly shady?: boolean;
  readonly closer?: boolean;
  readonly over?: boolean;
  /** The roof whose level this roof's panels are lifted to, by id. */
  readonly levelWith?: string;
  readonly none?: boolean;
  /** A point inside each side that is off: a side has no name of its own. */
  readonly sidesOff?: readonly GroundPoint[];
}

/** An area of a roof a person keeps free of panels. */
export interface PanelArea {
  readonly id: string;
  readonly on: string;
  readonly corners: readonly GroundPoint[];
}

/** A place of a roof where people come up. */
export interface PanelWayUp {
  readonly id: string;
  readonly on: string;
  readonly at: GroundPoint;
}

/** A safety rail or a lifeline on a roof. */
export interface PanelLine {
  readonly id: string;
  readonly on: string;
  readonly kind: Stored<'rail' | 'lifeline'>;
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  /** A rail's height over the roof; absent, the least the market lets stop a fall. */
  readonly height?: SetMetres;
}

/** A lightning rod on a roof. */
export interface PanelRod {
  readonly id: string;
  readonly on: string;
  readonly at: GroundPoint;
  readonly height: SetMetres;
}

export interface PanelSafety {
  /** The least way: between rows, to a tank and across; absent, the market's. */
  readonly wayM?: SetMetres;
  readonly waysUp: readonly PanelWayUp[];
  readonly lines: readonly PanelLine[];
  readonly rods: readonly PanelRod[];
}

/** The most typed numbers a design keeps: a model that is taken out and put back has its numbers again. */
export const PROGRAM_NUMBERS_MAX = 400;
/** The least and the most any of them reads as. */
export const PROGRAM_NUMBER_MIN = -10_000;
export const PROGRAM_NUMBER_MAX = 10_000;

/**
 * A number of a panel or of an inverter that PVsyst wants and no datasheet of the design has, typed by a person
 * (`program-numbers.ts` names the facts). A model goes by its name, so one that is put back has its numbers again.
 */
export interface ProgramNumberTyped {
  readonly brand: string;
  readonly model: string;
  readonly fact: string;
  readonly value: number;
}

export interface StudioPanels {
  readonly kinds: readonly PanelKind[];
  /** One for each roof at most. */
  readonly setups: readonly PanelSetup[];
  readonly rows: readonly PanelRow[];
  readonly keepFree: readonly PanelArea[];
  readonly safety: PanelSafety;
  /**
   * The size a person typed for the whole design, in kWp, as typed. It counts only while it still
   * gives the number of panels in place.
   */
  readonly askedKwp?: number;
  /** One for each fact of a model at most. They change nothing that is built. */
  readonly programNumbers?: readonly ProgramNumberTyped[];
}
