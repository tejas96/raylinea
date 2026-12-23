import {
  BOLT_FINISHES,
  isBoltSize,
  isPartId,
  isPergolaId,
  isSteelFrameId,
  isWalkId,
  type MakerPart,
  STEEL_ABOVE_SOIL_MM,
  STEEL_BOLT_COUNT,
  STEEL_BOLT_LONG_MM,
  STEEL_BOLT_TORQUE_NM,
  STEEL_FOOT_ANCHOR_MM,
  STEEL_FOOT_HIGH_MM,
  STEEL_FOOT_SIZE_MM,
  STEEL_GRADE_MAX,
  STEEL_KG_M,
  STEEL_LIP_MM,
  STEEL_MAKER_PART_COUNT,
  STEEL_MAKER_PARTS_MAX,
  STEEL_MATS,
  STEEL_NAME_MAX,
  STEEL_PLATE_SIDE_MM,
  STEEL_PLATE_THICK_MM,
  STEEL_SIDE_MM,
  STEEL_THICK_MM,
  STEEL_TIE_BAR_MM,
  STEEL_TIE_BARS,
  STEEL_TIE_DEEP_MM,
  type SteelBolt,
  type SteelFoot,
  type SteelRange,
  type SteelSize,
  type SteelTiedBars,
  VALUE_SETTERS,
} from '@raylinea/domain';
import { z } from 'zod';
import { setMetres, storedName, valueSource } from './roof';

/**
 * The values a design's steel shares on the wire: numbers within domain's ranges, the
 * ids, and the section, bolt, foot and maker's table that frames and a hand's changes both hold. A
 * key this release does not know is kept and sent back (`.passthrough()`); the shared values stay
 * strict. Each domain type's keys are named by its schema, checked as the code compiles.
 */

/** The keys of a domain type its schema leaves unnamed; `true` when it names them all. */
export type KeysNamed<Domain, Shape extends z.ZodRawShape> = [
  Exclude<keyof Domain, keyof Shape>,
] extends [never]
  ? true
  : Exclude<keyof Domain, keyof Shape>;

/** A custom issue at a path. */
export const issueAt = (ctx: z.RefinementCtx, path: (string | number)[], message: string) =>
  ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

/** A number within a range domain names. */
export const within = (range: SteelRange) => z.number().min(range.min).max(range.max);
export const setNumber = (range: SteelRange) =>
  z.object({ value: within(range), ...valueSource }).strict();
export const setShare = (range: SteelRange) =>
  z.object({ share: within(range), ...valueSource }).strict();
export const setRange = (range: SteelRange) => setMetres(range.min, range.max);
export const steelName = z.string().min(1).max(STEEL_NAME_MAX);

/** The ids the design gives its steel, each checked by its owner (`steel-ids.ts`). */
export const steelFrameId = z.string().refine(isSteelFrameId, 'A frame id is f1 to f99.');
export const partId = z.string().refine(isPartId, 'A part id is a to zz.');
export const walkId = z.string().refine(isWalkId, 'A walkway id is w1 to w99.');
export const pergolaId = z.string().refine(isPergolaId, 'A pergola id is g1 to g50.');

/** A whole number a range takes. */
export const wholeWithin = (range: SteelRange) => within(range).int();

const sizeShape = {
  shape: storedName,
  h: within(STEEL_SIDE_MM),
  b: within(STEEL_SIDE_MM),
  t: within(STEEL_THICK_MM),
  lip: within(STEEL_LIP_MM).optional(),
  kgM: within(STEEL_KG_M),
  mat: z.enum(STEEL_MATS),
  grade: z.string().min(1).max(STEEL_GRADE_MAX),
  setBy: z.enum(VALUE_SETTERS),
};
export const steelSizeSchema = z.object(sizeShape).passthrough();

const boltShape = {
  d: z.number().refine(isBoltSize, 'A bolt size the steel knows.'),
  long: within(STEEL_BOLT_LONG_MM),
  n: wholeWithin(STEEL_BOLT_COUNT),
  finish: z.enum(BOLT_FINISHES),
  torqueNm: within(STEEL_BOLT_TORQUE_NM).nullable(),
  rafterLong: within(STEEL_BOLT_LONG_MM).optional(),
};
export const steelBoltSchema = z.object(boltShape).passthrough();

const footSide = within(STEEL_FOOT_SIZE_MM);
const plateSide = within(STEEL_PLATE_SIDE_MM);

const tiedBarsShape = {
  n: wholeWithin(STEEL_TIE_BARS),
  dMm: within(STEEL_TIE_BAR_MM),
  deepMm: within(STEEL_TIE_DEEP_MM),
};
const footShape = {
  kind: storedName,
  // Its two sides and its height: a bare plate is as high as it is thick.
  sizeMm: z.tuple([footSide, footSide, within(STEEL_FOOT_HIGH_MM)]),
  anchorMm: within(STEEL_FOOT_ANCHOR_MM),
  plateMm: z.tuple([plateSide, plateSide, within(STEEL_PLATE_THICK_MM)]),
  bars: z.object(tiedBarsShape).passthrough().optional(),
  aboveSoilMm: within(STEEL_ABOVE_SOIL_MM).optional(),
};
export const steelFootSchema = z.object(footShape).passthrough();

const makerPartShape = {
  name: steelName,
  per: storedName,
  n: within(STEEL_MAKER_PART_COUNT),
  anchor: z.literal(true).optional(),
};
/**
 * A maker's table: at most one part is marked `anchor`, the one other parts are counted per, so a
 * part counted `per: 'anchor'` needs it.
 */
export const makerPartsSchema = z
  .array(z.object(makerPartShape).passthrough())
  .max(STEEL_MAKER_PARTS_MAX)
  .superRefine((parts, ctx) => {
    const anchors = parts.filter(({ anchor }) => anchor === true).length;
    if (anchors > 1) issueAt(ctx, [], 'One part of a maker’s table is the anchor at most.');
    parts.forEach((part, i) => {
      if (part.per === 'anchor' && anchors === 0) {
        issueAt(ctx, [i, 'per'], 'A part counted per anchor needs a part marked as the anchor.');
      }
    });
  });

/* A key a domain type gains and its schema does not name would travel unchecked: it fails here. */
const EVERY_SHARED_KEY_NAMED: [
  KeysNamed<SteelSize, typeof sizeShape>,
  KeysNamed<SteelBolt, typeof boltShape>,
  KeysNamed<SteelFoot, typeof footShape>,
  KeysNamed<SteelTiedBars, typeof tiedBarsShape>,
  KeysNamed<MakerPart, typeof makerPartShape>,
] = [true, true, true, true, true];
void EVERY_SHARED_KEY_NAMED;
