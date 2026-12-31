import { FILE_CONTENT_TYPES, PAPER_TEXT_MAX } from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum, fileDownloadSchema, fileNameSchema, uuidSchema } from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { designParamsSchema } from './design';
import { signedCodesSchema, signerSchema } from './design-sign';

/*
 * What the papers of a design have in common: whose each is, of which version of the design, and its file. A
 * paper is kept as it was made, so a field added here later is optional, and no limit is lowered.
 */

/** A text on a paper. */
export const paperText = z.string().trim().min(1).max(PAPER_TEXT_MAX);

/** The company's number for the design, and which version of it the paper is of. */
export const paperIssueSchema = z.object({
  job: paperText,
  version: z.number().int().positive(),
});

/** A sign as a paper says it: whose, and of which version; `counts` `false`: what was signed is not what this paper is of. */
const paperSignSchema = signerSchema.omit({ outside: true }).extend({
  version: z.number().int().positive(),
  counts: z.boolean(),
  /** The papers it covers; absent: all that wait for it. */
  papers: signedCodesSchema.optional(),
});
export type PaperSign = z.infer<typeof paperSignSchema>;

/** The two signs as they stood when the paper was made; `null`: not signed. */
export const paperSignsSchema = z.object({
  steel: paperSignSchema.nullable(),
  electric: paperSignSchema.nullable(),
});
export type PaperSigns = z.infer<typeof paperSignsSchema>;

/** The red faults of the Wiring step, as the device that made the paper counted them; its warnings are not in it. */
export const wiringFaultsSchema = z.number().int().nonnegative();

/** What only the device can tell of a design, for a paper that the server makes of it. */
export const designToldShape = {
  /** No source knows what the place makes in a year. Absent: a year that `counted` does not say could not be read. */
  yearUnknown: z.literal(true).optional(),
  /** Absent: the design has no wiring, the device could not work it out, or the app is older than this. */
  wiringFaults: wiringFaultsSchema.optional(),
};

/** What the server says of a paper: a device never does. */
export const paperHeadShape = {
  /** The company's own calendar day. */
  day: z.string().date(),
  madeBy: z.string(),
  company: z.object({
    name: z.string(),
    address: z.string().nullable(),
    logoFileId: uuidSchema.nullable(),
  }),
  project: z.string().nullable(),
  site: z.string().nullable(),
  /** The number of the design on its site. */
  design: z.number().int().positive(),
};
export type PaperHead = z.infer<z.ZodObject<typeof paperHeadShape>>;

/** The same as it is drawn: the logo by an address that opens for some minutes. */
export const paperShownShape = {
  id: uuidSchema,
  company: paperHeadShape.company
    .omit({ logoFileId: true })
    .extend({ logoUrl: z.string().url().nullable() }),
};

export const paperParamsSchema = designParamsSchema.extend({ paperId: uuidSchema });

/** A paper's file, with the name it is saved under: a device that sends it on itself never sees the store's. */
export const paperFileSchema = fileDownloadSchema.extend({
  name: fileNameSchema,
  type: extensibleEnum(FILE_CONTENT_TYPES),
});
export type PaperFile = z.infer<typeof paperFileSchema>;

export const paperNotFound = errorEnvelope(baseError('NOT_FOUND'));

/** `null`: it is still being made. */
export const paperFileAnswers = {
  200: z.object({ download: paperFileSchema.nullable() }),
  401: unauthenticatedEnvelope,
  404: paperNotFound,
};

/** The document renderer's ask: a paper by its id, behind a signed grant of some minutes. */
export const paperPrintAsk = {
  pathParams: z.object({ paperId: uuidSchema }),
  query: z.object({ grant: z.string().min(16).max(200) }),
};
