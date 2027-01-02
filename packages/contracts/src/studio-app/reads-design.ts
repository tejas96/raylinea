import { BOM_GROUPS, HANDOVER_PAPERS, MONTHS_PER_YEAR, PROGRAM_FILES } from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum, uuidSchema } from '../common';
import { designSizeSchema } from '../studio/design';
import { designSignLineSchema, designSignStandSchema } from '../studio/design-sign';
import { designStageSchema, siteChangesSchema } from '../studio/design-stage';
import { paperFileSchema } from '../studio/paper';
import { designShape, personReadSchema, readAt, versionNumber } from './read-parts';

/* What a product reads of one design, and how it asks for a file of it. */

const signReadSchema = designSignStandSchema.extend({
  /** The newest line: a sign, or why it was sent back and to whom; `null`: there is none. */
  line: designSignLineSchema
    .omit({ id: true, by: true, sentTo: true, point: true, paperFileId: true })
    .extend({ by: personReadSchema, sentTo: personReadSchema.nullable() })
    .nullable(),
});

/** The BOM as a person left it: only what is bought, in English, as its paper says it. */
const bomReadSchema = z.array(
  z.object({
    group: extensibleEnum(BOM_GROUPS),
    name: z.string(),
    lines: z.array(
      z.object({
        /** The model as its maker writes it, or the trade's name of the part. */
        name: z.string(),
        spec: z.string().nullable(),
        make: z.string().nullable(),
        /** What is ordered, in `unit`. */
        quantity: z.number().nonnegative(),
        unit: z.string(),
        note: z.string().nullable(),
      }),
    ),
  }),
);
export type BomRead = z.infer<typeof bomReadSchema>;

export const designReadSchema = z.object({
  readAt,
  ...designShape,
  stage: designStageSchema.pick({ stage: true, construction: true }).extend({
    /** What changed on the site that the design cannot show. */
    siteChanges: siteChangesSchema,
  }),
  signs: z.object({ steel: signReadSchema, electric: signReadSchema }),
  /** Each version that was kept for a paper, a proposal or a sign, the newest first. */
  versions: z.array(
    z.object({ version: versionNumber, madeAt: z.string().datetime(), by: personReadSchema }),
  ),
  /** The version that was asked for, else the newest; `null`: none was kept yet. */
  version: z
    .object({
      version: versionNumber,
      size: designSizeSchema.nullable(),
      /** `null` where the sun of the place is not known. */
      energy: z
        .object({
          yearKwh: z.number().nonnegative(),
          /** January first. */
          monthsKwh: z.array(z.number().nonnegative()).length(MONTHS_PER_YEAR).nullable(),
        })
        .nullable(),
      bom: bomReadSchema,
    })
    .nullable(),
  /** The papers that a person made, the newest first. */
  papers: z.array(
    z.object({
      id: uuidSchema,
      /** `bom`, `drawings`, `energy`, `roof`, `basis`, `handover`, or `set`. */
      kind: z.string(),
      /** Which of the `handover` papers it is; `null` for another kind. */
      what: extensibleEnum(HANDOVER_PAPERS).nullable(),
      /** Who it is for; `null` where its kind is for everybody. */
      reader: z.string().nullable(),
      /** `null`: made before versions were kept. */
      version: versionNumber.nullable(),
      /** It says what the company pays. */
      withRates: z.boolean(),
      /** The company's own calendar day. */
      day: z.string().date(),
      madeAt: z.string().datetime(),
    }),
  ),
});
export type DesignRead = z.infer<typeof designReadSchema>;

/** A file of a design paper: every paper has a `pdf`; only some have another. */
const DESIGN_FILE_FORMS = ['pdf', 'excel', 'dxf', 'png', 'program'] as const;
export const designFileAskSchema = z
  .object({
    /** `excel`: of a `bom`. `dxf`, `png` and `program`: of `drawings`. */
    as: z.enum(DESIGN_FILE_FORMS).default('pdf'),
    /** With `png`: the place of the sheet in the set, from 1. */
    sheet: z.coerce.number().int().positive().optional(),
    /** With `program`: which program the file is for. */
    name: z.enum(PROGRAM_FILES).optional(),
  })
  .refine(({ as, sheet }) => (as === 'png') === (sheet !== undefined), {
    message: '`sheet` goes with `as=png`, and only with it.',
    path: ['sheet'],
  })
  .refine(({ as, name }) => (as === 'program') === (name !== undefined), {
    message: '`name` goes with `as=program`, and only with it.',
    path: ['name'],
  });
export type DesignFileAsk = z.infer<typeof designFileAskSchema>;

/** `download` `null`: it is not ready yet, ask again. Its address works for 5 minutes. */
export const designFileSchema = z.object({ readAt, download: paperFileSchema.nullable() });
