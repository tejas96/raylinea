import { PROPOSAL_SECTIONS, TIMELINE_PHASE_LIMIT, TRANCHE_LINE_LIMIT } from '@raylinea/domain';
import { z } from 'zod';
import { labelSchema } from '../common';
import { richTextValueSchema } from '../document-content';
import { coverPictureSchema, proposalCoverSchema, trancheLineSchema } from '../document-templates';
import { proposalPhaseSchema } from '../proposals/field-set';
import { cardTakenShape, pictureOnCardSchema } from './card-parts';

/*
 * What every new proposal of a company starts with. Nobody changes these in the studio, so each call is
 * the whole record: a field that is left out reads as `null`, and the studio's standard stands again.
 * It is a call of its own because a request holds 2 MB, and a logo and a cover photo are more than that.
 */

const [platformPicture] = coverPictureSchema.options;

const paymentPlanSchema = z
  .object({
    name: labelSchema,
    /** Each part falls due on a stage of the work; together they are 100.00 percent. */
    parts: z.array(trancheLineSchema.strict()).min(1).max(TRANCHE_LINE_LIMIT),
  })
  .strict();

export const proposalDefaultsSchema = z
  .object({
    /** The product's own count, apart from the company card's. A call with no higher number is ignored. */
    number: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    about: proposalCoverSchema.shape.aboutCompany.default(null),
    installedKw: proposalCoverSchema.shape.totalCapacityInstalledKw.default(null),
    happyCustomers: proposalCoverSchema.shape.happyCustomers.default(null),
    citiesServed: proposalCoverSchema.shape.citiesServed.default(null),
    /** One of the studio's pictures by its name, or the company's own photo. */
    coverPicture: z
      .discriminatedUnion('kind', [
        platformPicture.strict(),
        pictureOnCardSchema.extend({ kind: z.literal('own') }),
      ])
      .nullable()
      .default(null),
    /** The pages a proposal has. The cover, the price and the terms always print. */
    pages: z
      .array(z.enum(PROPOSAL_SECTIONS))
      .max(PROPOSAL_SECTIONS.length)
      .nullable()
      .default(null),
    /** Bold, italic and a link are its marks; any other mark is left out. */
    terms: richTextValueSchema.nullable().default(null),
    /** With the limits of the builder, so a person can still edit what a proposal started with. */
    timeline: z
      .array(proposalPhaseSchema.omit({ durationDays: true }).strict())
      .min(1)
      .max(TIMELINE_PHASE_LIMIT)
      .nullable()
      .default(null),
    /** The first one is the plan that a new proposal starts with. */
    paymentPlans: z
      .array(paymentPlanSchema)
      .min(1)
      .max(50)
      .refine(
        (plans) => new Set(plans.map(({ name }) => name)).size === plans.length,
        'Each name once.',
      )
      .nullable()
      .default(null),
  })
  .strict();
export type ProposalDefaults = z.infer<typeof proposalDefaultsSchema>;

export const proposalDefaultsTakenSchema = z.object(cardTakenShape);
export type ProposalDefaultsTaken = z.infer<typeof proposalDefaultsTakenSchema>;
