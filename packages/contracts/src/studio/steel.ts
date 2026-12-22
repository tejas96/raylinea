import {
  BRACE_WAYS,
  isSteelLaid,
  LEG_ENDS,
  PANELS_ACROSS_MAX,
  PANELS_UP_MAX,
  STEEL_ALONG_M,
  STEEL_BRACES_WORDS,
  STEEL_END_M,
  STEEL_FLOORS_MAX,
  STEEL_FRAMES_READ_MAX,
  STEEL_HAND_ITEMS_MAX,
  STEEL_KEPT_JOINTS,
  STEEL_LAID_LENGTH,
  STEEL_LAID_PATTERN,
  STEEL_LINES_MAX,
  STEEL_MAKER_RANGE,
  STEEL_MIDDLES_MAX,
  STEEL_PARTS,
  STEEL_PERGOLAS_MAX,
  STEEL_PURLINS_MAX,
  STEEL_ROWS_READ_MAX,
  STEEL_SLID_M,
  STEEL_SPAN_M,
  STEEL_UP_M,
  STEEL_WALKS_MAX,
  type SteelByEngineer,
  type SteelHand,
  type SteelLine,
  type SteelRow,
  type StudioSteel,
} from '@raylinea/domain';
import { z } from 'zod';
import { uuidSchema } from '../common';
import { listed } from './panels';
import { storedName } from './roof';
import {
  issueAt,
  type KeysNamed,
  partId,
  readyBlockChecked,
  setRange,
  steelBoltSchema,
  steelFootSchema,
  steelFrameId,
  steelFrameSchema,
  steelSizeSchema,
  wholeWithin,
  within,
} from './steel-frame';
import {
  steelFloorSchema,
  steelLandSchema,
  steelPergolaSchema,
  steelUseSchema,
  steelWalkSchema,
} from './steel-ground';

/**
 * The steel of a design on the wire (domain's `StudioSteel`, `T-M05-005`). Every reader takes it one
 * release before any studio writes it (`CLAUDE.md` §8, expand then contract). As in the panels
 * (`panels.ts`), a key this release does not know is KEPT and sent back, in the steel and in each
 * thing it holds (`.passthrough()`), and the shared values and points stay strict.
 *
 * A save is refused (400) past a read cap, for an id given twice, for a number outside its range, and
 * where two keys the type's comments tie disagree: a frame of a known ready name without its block, a
 * row's own spacing beside its written lines, two floors said of one side. A row, a roof or a frame
 * that is gone is no fault: a refusal would stop the studio's saves for good. It is kept, not drawn,
 * and dropped by the next change (`steelTidied`) — a row's own steel once the Structure step names it.
 */

const slid = within(STEEL_SLID_M);

/** How far a line's feet slid. */
const slideShape = {
  front: slid.optional(),
  back: slid.optional(),
  mid: z.array(slid).max(STEEL_MIDDLES_MAX).optional(),
};
const lineShape = {
  id: partId,
  at: within(STEEL_ALONG_M),
  ...slideShape,
  hand: z.literal(true).optional(),
};
const lineSchema = z.object(lineShape).passthrough();

/** Which part of a row a hand change names: a line and its end, or none for the whole row. */
const onLine = {
  line: partId.optional(),
  end: z.enum(LEG_ENDS).optional(),
  mid: z
    .number()
    .int()
    .min(0)
    .max(STEEL_MIDDLES_MAX - 1)
    .optional(),
};
const handItems = <Item extends z.ZodTypeAny>(item: Item) =>
  z.array(item).max(STEEL_HAND_ITEMS_MAX).optional();

const handLists = {
  purlins: listed(
    z.object({ id: partId, at: within(STEEL_UP_M) }).passthrough(),
    STEEL_PURLINS_MAX,
  ).optional(),
  sizes: handItems(
    z.object({ ...onLine, part: z.enum(STEEL_PARTS), size: steelSizeSchema }).passthrough(),
  ),
  feet: handItems(z.object({ ...onLine, foot: steelFootSchema }).passthrough()),
  bolts: handItems(
    z.object({ ...onLine, joint: z.enum(STEEL_KEPT_JOINTS), bolt: steelBoltSchema }).passthrough(),
  ),
  braces: z
    .union([
      z
        .array(z.object({ at: partId, way: z.enum(BRACE_WAYS), on: z.boolean() }).passthrough())
        .max(STEEL_HAND_ITEMS_MAX),
      z.enum(STEEL_BRACES_WORDS),
    ])
    .optional(),
  joins: handItems(z.object({ purlin: partId, at: within(STEEL_ALONG_M) }).passthrough()),
  beams: handItems(
    z
      .object({
        from: partId,
        to: partId,
        end: z.enum(LEG_ENDS),
        mid: onLine.mid,
        size: steelSizeSchema,
      })
      .passthrough(),
  ),
};
/** A tent's second side with changes of its own: the same lists, and each of its feet's slide by line. */
const farShape = {
  ...handLists,
  slides: z
    .array(z.object({ line: partId, ...slideShape }).passthrough())
    .max(STEEL_LINES_MAX)
    .optional(),
};

const handShape = {
  spanM: setRange(STEEL_SPAN_M).optional(),
  endM: setRange(STEEL_END_M).optional(),
  lines: listed(lineSchema, STEEL_LINES_MAX)
    .refine((lines) => lines.length > 0, { message: 'A row writes all its lines, or none.' })
    .optional(),
  ...handLists,
  shield: z.boolean().optional(),
  last: partId.optional(),
  rods: z.array(partId).max(STEEL_LINES_MAX).optional(),
  far: z.object(farShape).passthrough().optional(),
  was: z
    .object({
      across: wholeWithin({ min: 1, max: PANELS_ACROSS_MAX }),
      way: storedName,
      up: wholeWithin({ min: 1, max: PANELS_UP_MAX }),
    })
    .passthrough(),
};
/** A row's own spacing and end hold only while its lines are not written down. */
const handSchema = z
  .object(handShape)
  .passthrough()
  .superRefine((hand, ctx) => {
    if (hand.lines === undefined) return;
    for (const key of ['spanM', 'endM'] as const) {
      if (hand[key] !== undefined)
        issueAt(ctx, [key], 'A row with its lines written has no spacing.');
    }
  });

/** A row's sum (`laidOf`): the pattern feeds the spec, the refine keeps the brand. */
const laidSchema = z
  .string()
  .regex(STEEL_LAID_PATTERN)
  .refine(isSteelLaid, `A sum is ${STEEL_LAID_LENGTH} lowercase letters and digits.`);

const rowShape = {
  row: uuidSchema,
  frame: steelFrameId,
  laid: laidSchema,
  hand: handSchema.optional(),
};
const steelRowSchema = z.object(rowShape).passthrough();

/**
 * A row an engineer draws the frame for. Read and written from #529 on; a #526–#528 reader keeps the key
 * because every steel object passes unknown keys through, and does not honour it.
 */
const byEngineerShape = { row: uuidSchema, laid: laidSchema };
const byEngineerSchema = z.object(byEngineerShape).passthrough();

/** One floor for a roof, or for each side of a roof with several. */
const sideKey = ({
  on,
  side,
}: {
  readonly on: string;
  readonly side?: { east: number; north: number };
}) => (side === undefined ? on : `${on}|${side.east}|${side.north}`);

const steelShape = {
  maker: wholeWithin(STEEL_MAKER_RANGE),
  frames: listed(steelFrameSchema, STEEL_FRAMES_READ_MAX).superRefine((frames, ctx) => {
    for (const [i, frame] of frames.entries()) readyBlockChecked(frame, ctx, [i]);
  }),
  rows: z
    .array(steelRowSchema)
    .max(STEEL_ROWS_READ_MAX)
    .refine((rows) => new Set(rows.map(({ row }) => row)).size === rows.length, {
      message: 'A row has one steel row.',
    }),
  floors: z
    .array(steelFloorSchema)
    .max(STEEL_FLOORS_MAX)
    .refine((floors) => new Set(floors.map(sideKey)).size === floors.length, {
      message: 'A roof, or one side of it, has one floor.',
    }),
  land: steelLandSchema.optional(),
  use: steelUseSchema.optional(),
  walks: listed(steelWalkSchema, STEEL_WALKS_MAX),
  walkLater: z.literal(true).optional(),
  pergolas: listed(steelPergolaSchema, STEEL_PERGOLAS_MAX).optional(),
  byEngineer: z
    .array(byEngineerSchema)
    .max(STEEL_ROWS_READ_MAX)
    .refine((marks) => new Set(marks.map(({ row }) => row)).size === marks.length, {
      message: 'A row has one mark.',
    })
    .optional(),
};

/** Typed as domain's own shape, so every place the document travels names it, never spells it out. */
export const studioSteelSchema: z.ZodType<StudioSteel, z.ZodTypeDef, unknown> = z
  .object(steelShape)
  .passthrough();

/* A key a domain type gains and its schema does not name would travel unchecked: it fails here. */
const EVERY_STEEL_KEY_NAMED: [
  KeysNamed<StudioSteel, typeof steelShape>,
  KeysNamed<SteelRow, typeof rowShape>,
  KeysNamed<SteelHand, typeof handShape>,
  KeysNamed<NonNullable<SteelHand['far']>, typeof farShape>,
  KeysNamed<SteelLine, typeof lineShape>,
  KeysNamed<SteelByEngineer, typeof byEngineerShape>,
] = [true, true, true, true, true, true];
void EVERY_STEEL_KEY_NAMED;
