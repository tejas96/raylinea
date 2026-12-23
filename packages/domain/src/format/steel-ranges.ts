/**
 * The ranges a market's pack and a design's frame share. A frame copies these values
 * from the pack, so the pack's schema (`steel-facts-schema.ts`) bounds them by the very numbers the
 * design's schema does, and no value a pack takes is refused when a design saves it. The design's
 * own ranges, and these again, are read from `studio/steel-values.ts`.
 */

/** The lowest and the highest value a reader takes. */
export interface SteelRange {
  readonly min: number;
  readonly max: number;
}

/** Section sides and thickness, in mm. */
export const STEEL_SIDE_MM: SteelRange = { min: 10, max: 400 };
export const STEEL_THICK_MM: SteelRange = { min: 0.5, max: 20 };
export const STEEL_LIP_MM: SteelRange = { min: 0, max: 60 };
export const STEEL_KG_M: SteelRange = { min: 0.1, max: 80 };
/** A size's grade, and the source a frame's limits name. */
export const STEEL_GRADE_MAX = 40;
export const STEEL_SOURCE_MAX = 120;
/** Legs apart along a row, and a spacing a person sets of rafters, purlins or beams below. */
export const STEEL_SPAN_M: SteelRange = { min: 0.3, max: 8 };
/** The end that hangs past the last leg, as a share of a span. */
export const STEEL_END_SHARE: SteelRange = { min: 0, max: 0.5 };
/** Where the purlins hold a panel, as a share of its length from each end. */
export const STEEL_CLAMP_SHARE: SteelRange = { min: 0.05, max: 0.45 };
export const STEEL_BAR_M: SteelRange = { min: 1, max: 16 };
export const STEEL_SAW_MM: SteelRange = { min: 0, max: 10 };
/** The longest run of bars before a heat gap. */
export const STEEL_RUN_M: SteelRange = { min: 1, max: 60 };
export const STEEL_ZINC_UM: SteelRange = { min: 20, max: 200 };
/** A number of a frame's `rules` in metres, the one in mm, and the one that counts bays. */
export const STEEL_RULE: SteelRange = { min: 0, max: 20 };
export const STEEL_RULE_MM: SteelRange = { min: 0, max: 100 };
export const STEEL_RULE_COUNT: SteelRange = { min: 1, max: 20 };
export const STEEL_BOLT_TORQUE_NM: SteelRange = { min: 1, max: 400 };
export const STEEL_BOLT_LONG_MM: SteelRange = { min: 10, max: 400 };
export const STEEL_BOLT_COUNT: SteelRange = { min: 1, max: 8 };
/** A foot's two sides, and its height: a bare plate stands as high as it is thick. */
export const STEEL_FOOT_SIZE_MM: SteelRange = { min: 50, max: 2_000 };
export const STEEL_FOOT_HIGH_MM: SteelRange = { min: 2, max: 2_000 };
export const STEEL_FOOT_ANCHOR_MM: SteelRange = { min: 0, max: 600 };
/** A base plate: its two sides, and its thickness. */
export const STEEL_PLATE_SIDE_MM: SteelRange = { min: 50, max: 600 };
export const STEEL_PLATE_THICK_MM: SteelRange = { min: 2, max: 30 };
/** Bars glued into the slab under a tied block: how many, how thick, how deep. */
export const STEEL_TIE_BARS: SteelRange = { min: 1, max: 12 };
export const STEEL_TIE_BAR_MM: SteelRange = { min: 8, max: 25 };
export const STEEL_TIE_DEEP_MM: SteelRange = { min: 50, max: 400 };
export const STEEL_ABOVE_SOIL_MM: SteelRange = { min: 0, max: 500 };
/** Slotted holes: width, and length. */
export const STEEL_SLOT_WIDE_MM: SteelRange = { min: 8, max: 40 };
export const STEEL_SLOT_LONG_MM: SteelRange = { min: 10, max: 80 };
/** A floor's fall, as 1 in N. */
export const STEEL_FALL_IN: SteelRange = { min: 20, max: 1_000 };
export const STEEL_WALK_WIDTH_M: SteelRange = { min: 0.3, max: 2 };
/** Days a year and hours a day people work on a roof. */
export const STEEL_USE_DAYS: SteelRange = { min: 0, max: 366 };
export const STEEL_USE_HOURS: SteelRange = { min: 0, max: 24 };
/** The wind a frame's source names, and the code's wind from which feet start tied. */
export const STEEL_LIMIT_WIND_MS: SteelRange = { min: 0, max: 150 };
