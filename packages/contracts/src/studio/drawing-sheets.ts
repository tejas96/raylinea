import {
  DRAWING_CODES,
  DRAWING_INKS,
  DRAWING_PARTS,
  type DrawingPage,
  type DrawingView,
  type DrawnLine,
  type DrawnLogo,
  type DrawnPicture,
  type DrawnRound,
  type DrawnSheet,
  type DrawnWords,
  type SheetMark,
  type Spot,
  WORD_ENDS,
} from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum } from '../common';

/*
 * A sheet of a design's drawings as it is kept with a version and as it is sent: the domain's own shape. It is read
 * for good, so a field added later is optional, and an ink, a part or a drawing that this release does not know is
 * taken as it is. Of the kinds of a mark, and of where its words start, all are known: a new one is read by every
 * release that runs before a sheet holds it.
 */

/** Checked against the domain's shape: the lists of a sheet are only read. */
type Kept<Shape> = z.ZodType<Shape, z.ZodTypeDef, unknown>;

/** Every field of the domain's shape: one that is missing here would be left out of what is kept, and nobody told. */
type Fields<Shape> = Readonly<Record<keyof Shape, z.ZodTypeAny>>;
type OnSheet<Mark> = Fields<Mark & Pick<SheetMark, 'of'>>;

const ink = extensibleEnum(DRAWING_INKS);
const of = extensibleEnum(DRAWING_PARTS);
const spot: Kept<Spot> = z.tuple([z.number(), z.number()]);

const lineShape = {
  ...{ is: z.literal('line'), of, ink, wide: z.number(), fill: ink.optional() },
  dashed: z.literal(true).optional(),
  closed: z.literal(true).optional(),
  at: z.array(z.array(z.number())),
} satisfies OnSheet<DrawnLine>;

const roundShape = {
  ...{ is: z.literal('round'), of, ink, wide: z.number(), fill: ink.optional() },
  ...{ at: spot, r: z.number() },
} satisfies OnSheet<DrawnRound>;

const wordsShape = {
  ...{ is: z.literal('words'), of, ink, text: z.string(), at: spot, size: z.number() },
  from: z.enum(WORD_ENDS),
  bold: z.literal(true).optional(),
  serif: z.literal(true).optional(),
  turnDeg: z.number().optional(),
} satisfies OnSheet<DrawnWords>;

const logoShape = {
  ...{ is: z.literal('logo'), of, letters: z.string(), at: spot },
  ...{ wide: z.number(), high: z.number() },
} satisfies OnSheet<DrawnLogo>;

const markSchema: Kept<SheetMark> = z.discriminatedUnion('is', [
  z.object(lineShape),
  z.object(roundShape),
  z.object(wordsShape),
  z.object(logoShape),
]);

const viewShape = {
  scale: z.number().positive(),
  upDeg: z.number(),
  at: spot,
  ground: z.object({ east: z.number(), north: z.number() }),
  marks: z.array(markSchema),
} satisfies Fields<DrawingView>;

const pictureShape = {
  ...{ key: z.string(), at: spot, wide: z.number().positive(), high: z.number().positive() },
} satisfies Fields<DrawnPicture>;

const pageShape = {
  code: extensibleEnum(DRAWING_CODES),
  title: z.string(),
  part: z.string().nullable(),
  page: z.array(markSchema),
  views: z.array(z.object(viewShape)),
  pictures: z.array(z.object(pictureShape)).optional(),
} satisfies Fields<DrawingPage>;

/** A sheet as the version of a design keeps it, with no frame; the cover names the customer, the designer and the installer. */
export const drawingPageSchema: Kept<DrawingPage> = z.object(pageShape);

/** The same with its frame, as it is drawn. */
export const drawnSheetSchema: Kept<DrawnSheet> = z.object({
  ...pageShape,
  frame: z.array(markSchema),
});
