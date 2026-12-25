import { STEEL_LIMIT_WIND_MS, type SteelRange } from '../format/steel-ranges';
import { GROUND_REACH_M } from './ground';
import {
  PANEL_GAP_MAX_M,
  PANEL_ROWS_READ_MAX,
  PANEL_SIDE_MAX_MM,
  PANEL_TILT_MAX_DEG,
  PANELS_ACROSS_MAX,
  PANELS_UP_MAX,
} from './panels';
import type { ValueSource } from './roof-parts';

/**
 * What a reader takes of a design's steel: how many of each list, and the lowest and
 * highest of each number. A studio that writes steel may stop earlier; none may go past them, because
 * the save would be refused. A range a market's pack bounds too lives with the pack's facts
 * (`format/steel-ranges.ts`), so the two never part; it is read from here like the rest.
 */

// The ranges the pack's facts share: one copy, beside them.
export {
  STEEL_ABOVE_SOIL_MM,
  STEEL_BAR_M,
  STEEL_BOLT_COUNT,
  STEEL_BOLT_LONG_MM,
  STEEL_BOLT_TORQUE_NM,
  STEEL_CLAMP_SHARE,
  STEEL_END_SHARE,
  STEEL_FALL_IN,
  STEEL_FOOT_ANCHOR_MM,
  STEEL_FOOT_HIGH_MM,
  STEEL_FOOT_SIZE_MM,
  STEEL_GRADE_MAX,
  STEEL_KG_M,
  STEEL_LIMIT_WIND_MS,
  STEEL_LIP_MM,
  STEEL_PLATE_SIDE_MM,
  STEEL_PLATE_THICK_MM,
  STEEL_RULE,
  STEEL_RULE_COUNT,
  STEEL_RULE_MM,
  STEEL_RUN_M,
  STEEL_SAW_MM,
  STEEL_SIDE_MM,
  STEEL_SLOT_LONG_MM,
  STEEL_SLOT_WIDE_MM,
  STEEL_SOURCE_MAX,
  STEEL_SPAN_M,
  STEEL_THICK_MM,
  STEEL_TIE_BAR_MM,
  STEEL_TIE_BARS,
  STEEL_TIE_DEEP_MM,
  STEEL_USE_DAYS,
  STEEL_USE_HOURS,
  STEEL_WALK_WIDTH_M,
  STEEL_ZINC_UM,
  type SteelRange,
} from '../format/steel-ranges';

/** A share, as a frame's `endShare`, with where it came from. */
export interface SetShare extends ValueSource {
  readonly share: number;
}

/** Any other number of the steel, with where it came from. */
export interface SetNumber extends ValueSource {
  readonly value: number;
}

/** The maker's method: read as any whole number in it, written as 1 today. */
export const STEEL_MAKER = 1;
export const STEEL_MAKER_RANGE: SteelRange = { min: 1, max: 99 };
/** Frames one design writes, and reads; `frames[0]` is its main frame. */
export const STEEL_FRAMES_MAX = 12;
export const STEEL_FRAMES_READ_MAX = 30;
/** Rows with steel one design writes, and reads: as many as its panel rows. */
export const STEEL_ROWS_MAX = 2_000;
export const STEEL_ROWS_READ_MAX = PANEL_ROWS_READ_MAX;
/** What a person said of floors: one per roof or side. */
export const STEEL_FLOORS_MAX = 200;
/** Walkways one design holds: their ids run `w1` to `w99`. */
export const STEEL_WALKS_MAX = 99;
export const STEEL_PERGOLAS_MAX = 50;
/**
 * Rows of panels under one pergola a studio writes, and the most a reader takes: a split that takes a
 * pergola past the first keeps every piece, never cut short, and the Structure step names it. Then
 * the posts a person moved under one.
 */
export const STEEL_PERGOLA_ROWS_MAX = 40;
export const STEEL_PERGOLA_ROWS_READ_MAX = 60;
export const STEEL_PERGOLA_POSTS_MAX = 200;
/** Leg lines one row writes down. */
export const STEEL_LINES_MAX = 400;
/** Feet on one line between its front and its back leg. */
export const STEEL_MIDDLES_MAX = 10;
/** What one row's hand names line by line: four ends of each of its lines. */
export const STEEL_HAND_ITEMS_MAX = STEEL_LINES_MAX * 4;
/** How many purlins one tier of panels stands on. */
export const STEEL_PURLIN_COUNTS = [2, 3, 4] as const;
export type SteelPurlinCount = (typeof STEEL_PURLIN_COUNTS)[number];
/** Whether a number is a purlin count a frame takes: every schema reads the list through this. */
export const isSteelPurlinCount = (value: number): value is SteelPurlinCount =>
  (STEEL_PURLIN_COUNTS as readonly number[]).includes(value);
/** An arrow moves a picked purlin up its panel, or a join along the row, this far, metres. */
export const STEEL_NUDGE_M = 0.05;
/** Purlins under one row: the most under each of its tiers. */
export const STEEL_PURLINS_MAX = Math.max(...STEEL_PURLIN_COUNTS) * PANELS_UP_MAX;
/**
 * A maker's name, a frame's name, the name of who signed a company's frame, and the signer's own
 * registration number. A size's grade and the source of a frame's limits are bounded with the pack.
 */
export const STEEL_NAME_MAX = 60;
export const STEEL_SIGNER_NUMBER_MAX = 40;
/** Weights one ask for the steel's price takes: the kilos of whole bars the Parts list names. */
export const STEEL_COST_WEIGHTS_MAX = 6;
/** Parts one maker's table holds. */
export const STEEL_MAKER_PARTS_MAX = 40;
/** Drains, slab joints, house ends, tape corners and fragile parts one floor marks. */
export const STEEL_FLOOR_MARKS_MAX = 20;
/** Points of one marked line or area of a floor. */
export const STEEL_MARK_POINTS_MAX = 50;
/** Purlins or rafters a person pulled on a sheet roof, as places from their starting edge. */
export const STEEL_BARS_AT_MAX = 200;
/** Points along one walkway's middle, and its joins to others. */
export const STEEL_WALK_POINTS_MIN = 2;
export const STEEL_WALK_POINTS_MAX = 20;
export const STEEL_WALK_JOINS_MAX = 20;
/** `laidOf`'s sum is this many characters. */
export const STEEL_LAID_LENGTH = 12;

/** The end that hangs past the last leg, typed in metres. */
export const STEEL_END_M: SteelRange = { min: 0, max: 3 };
export const STEEL_RAILLESS_HEIGHT_MM: SteelRange = { min: 0, max: 300 };
export const STEEL_RAILLESS_SCREWS: SteelRange = { min: 0, max: 8 };
export const STEEL_RAILLESS_RIB_MOST_MM: SteelRange = { min: 20, max: 150 };
export const STEEL_RAILLESS_SHEET_LEAST_MM: SteelRange = { min: 0.2, max: 2 };
export const STEEL_SEAM_NM: SteelRange = { min: 1, max: 100 };
export const STEEL_CABLE_MOST_DEG: SteelRange = { min: 0, max: 30 };
/** A maker's weight on each square metre: a cable frame's, or a walkway of a person's own. */
export const STEEL_KG_M2: SteelRange = { min: 0.5, max: 80 };
export const STEEL_ANCHOR_GAP_MM: SteelRange = { min: 50, max: 2_000 };
export const STEEL_IN_ROOF_LEAST_DEG: SteelRange = { min: 5, max: 75 };
export const STEEL_IN_ROOF_EDGE_MM: SteelRange = { min: 0, max: 1_000 };
export const STEEL_IN_ROOF_JOIN_MM: SteelRange = { min: 0, max: 100 };
export const STEEL_IN_ROOF_PANEL_MM: SteelRange = { min: 300, max: 3_000 };
export const STEEL_IN_ROOF_LOW_MM: SteelRange = { min: 0, max: 100 };
export const STEEL_PERGOLA_SPAN_M: SteelRange = { min: 1, max: 8 };
export const STEEL_PERGOLA_OVERHANG_M: SteelRange = { min: 0, max: 2 };
export const STEEL_MAKER_PART_COUNT: SteelRange = { min: 0.01, max: 999 };
export const STEEL_BALLAST_KG: SteelRange = { min: 1, max: 500 };
export const STEEL_BALLAST_COUNT: SteelRange = { min: 0, max: 20_000 };
/** Rail supports apart, in the middle and in the edge strip. */
export const STEEL_RAIL_EVERY_M: SteelRange = { min: 0.3, max: 3 };
export const STEEL_SLAB_MM: SteelRange = { min: 50, max: 600 };
/** A coba, tile or soil layer over the slab. */
export const STEEL_LAYER_MM: SteelRange = { min: 0, max: 1_000 };
/** A column stub's sides, as a cap is cast on it. */
export const STEEL_STUB_MM: SteelRange = { min: 150, max: 1_000 };
export const STEEL_RIB_WIDE_MM: SteelRange = { min: 10, max: 150 };
export const STEEL_RIB_M: SteelRange = { min: 0.1, max: 1 };
export const STEEL_SHEET_MM: SteelRange = { min: 0.2, max: 3 };
export const STEEL_LAP_EVERY_M: SteelRange = { min: 0.5, max: 2 };
/** A panel's clamp range from its corner, and the spacing of its mounting holes. */
export const STEEL_CLAMP_MM: SteelRange = { min: 0, max: 3_000 };
export const STEEL_HOLE_SPACING_MM: SteelRange = { min: 200, max: 2_500 };
/** How tall a panel's frame stands, from its datasheet: its end clamps and their bolts (ours, confirm). */
export const STEEL_PANEL_FRAME_MM: SteelRange = { min: 15, max: 80 };
/** The frame height the question shows before an answer: 35 mm, a usual frame (ours, confirm). */
export const STEEL_PANEL_FRAME_START_MM = 35;
/** The frame heights panels are most sold with, marked on the question's slider (ours, confirm). */
export const STEEL_PANEL_FRAME_SOLD_MM = [30, 35, 40] as const;
export const STEEL_WALK_HEIGHT_M: SteelRange = { min: 0, max: 8 };

/** The longest panel side with its gap: a row's length and a rafter's are counted in it. */
const PANEL_PITCH_MAX_M = PANEL_SIDE_MAX_MM / 1_000 + PANEL_GAP_MAX_M;
/** Metres along a row from its first panel edge: a leg line, a bar's join. */
export const STEEL_ALONG_M: SteelRange = { min: 0, max: PANELS_ACROSS_MAX * PANEL_PITCH_MAX_M };
/** Metres up a row from its low edge: a purlin. */
export const STEEL_UP_M: SteelRange = { min: 0, max: PANELS_UP_MAX * PANEL_PITCH_MAX_M };
/** How far a foot slid along its rafter, either way. */
export const STEEL_SLID_M: SteelRange = { min: -STEEL_UP_M.max, max: STEEL_UP_M.max };
/** Metres along a walkway, and from a sheet roof's eave: within the site's reach. */
export const STEEL_GROUND_M: SteelRange = { min: 0, max: 2 * GROUND_REACH_M };
/** A compass way, clockwise from north. */
export const STEEL_WAY_DEG: SteelRange = { min: 0, max: 360 };
/** What a frame's source names past its wind: a height or a length, and a tilt. */
export const STEEL_LIMIT_M: SteelRange = { min: 0, max: 200 };
export const STEEL_LIMIT_TILT_DEG: SteelRange = { min: 0, max: PANEL_TILT_MAX_DEG };
/**
 * What a company frame's form takes for each limit, inside what the design keeps (the ranges above): a
 * panel's length, a row's low edge and its legs apart as such a frame has them, a house as high as kept.
 */
export const STEEL_LIMIT_TYPED = {
  panelLongM: { min: 0.5, max: 3 },
  lowM: { min: 0.05, max: 8 },
  spanM: { min: 0.5, max: 8 },
  houseM: { min: 1, max: STEEL_LIMIT_M.max },
  tiltDeg: STEEL_LIMIT_TILT_DEG,
  windMs: STEEL_LIMIT_WIND_MS,
} as const satisfies Readonly<Record<string, SteelRange>>;
