import { z } from 'zod';
import {
  areaRefSchema,
  hexColourSchema,
  nonNegativeAmountSchema,
  phoneE164Schema,
  uuidSchema,
} from '../common';
import { dealSegmentSchema } from '../crm/vocabulary';
import { compliantShadesSchema } from '../document-templates';
import { uiLanguageResponseSchema } from '../locale';
import { shownSunSchema } from '../studio/house-sun';
import { proposalFieldSetSchema } from './field-set';
import { shownHouse3dSchema, shownHouseSchema } from './house';
import {
  proposalEmiSchema,
  proposalGenerationSchema,
  proposalMoneySchema,
  proposalSavingsSchema,
} from './money';
import { basisLineSchema, proposalPageReadSchema, supplyPhaseSchema } from './vocabulary';

/*
 * The proposal document's one value set: what the builder's stage,
 * the preview, the document screen, the PDF's print page and the customer's link all draw their
 * pages from — so they cannot differ. A draft's is assembled live; a version's is its frozen
 * snapshot. Our cost and the margin are never in it for a reader who may not see cost, and never
 * in a version's.
 */

/** The site's region and district — shared with the studio's site, so its home is `common.ts`. */
export { type AreaRefWire, areaRefSchema } from '../common';

/** What the proposal reads of its lead and customer — the lead's own facts, never a copy. */
export const proposalDealSchema = z.object({
  segment: dealSegmentSchema.nullable(),
  area: areaRefSchema.nullable(),
  siteAddress: z.string().nullable(),
  sanctionedLoadKw: z.number().positive().nullable(),
  supplyPhase: supplyPhaseSchema.nullable(),
  monthlyBill: nonNegativeAmountSchema.nullable(),
  clientName: z.string().nullable(),
  /** Whether the customer's number passes the market pack's phone format. */
  clientPhoneValid: z.boolean(),
});
export type ProposalDealWire = z.infer<typeof proposalDealSchema>;

const bankDetailsSchema = z.object({
  bankName: z.string(),
  accountName: z.string(),
  accountNumber: z.string(),
  bankRoutingIdentifier: z.string(),
});

/**
 * The company's facts as the document prints them: read live until Generate,
 * frozen with the version. A fact the company has not given is `null` and its block is left out —
 * no placeholder ever prints. A picture travels as a short-lived address.
 */
export const proposalCompanySchema = z.object({
  name: z.string(),
  phoneE164: phoneE164Schema.nullable(),
  email: z.string().nullable(),
  website: z.string().nullable(),
  address: z.string().nullable(),
  logoUrl: z.string().url().nullable(),
  /** The company's own cover photo, when the proposal's cover picture is `own`. */
  coverPhotoUrl: z.string().url().nullable(),
  taxRegistration: z.object({ registrationType: z.string(), value: z.string() }).nullable(),
  /** `null` where the company has none, or this proposal does not print them. */
  bankDetails: bankDetailsSchema.nullable(),
  brandColour: hexColourSchema.nullable(),
  /** The shades derived from the colour on this read — never a raw colour that fails contrast. */
  shades: compliantShadesSchema.nullable(),
});
export type ProposalCompanyWire = z.infer<typeof proposalCompanySchema>;

const documentShape = {
  /** `PRP-0042`; `null` until the first Generate assigns it. */
  number: z.string().nullable(),
  /** `null` for a draft's live assembly. */
  version: z.number().int().positive().nullable(),
  /** When the version was generated; for a draft, when this read was assembled. */
  date: z.string().datetime(),
  fields: proposalFieldSetSchema,
  deal: proposalDealSchema,
  company: proposalCompanySchema,
  /** `null` on a draft while no price is typed: a figure with no resolved value is never read as zero. */
  money: proposalMoneySchema.nullable(),
  generation: proposalGenerationSchema.nullable(),
  savings: proposalSavingsSchema.nullable(),
  emi: proposalEmiSchema.nullable(),
  /**
   * The design its figures are of; `null` for a size and a place alone. Absent from an api of before.
   * Nothing of its price, its cost or its BOM is here: the customer reads this too.
   */
  fromDesign: z
    .object({
      /** The version of the design. */
      version: z.number().int().positive(),
      /** *Also for you*: the names, in the document's language. */
      extras: z.array(z.string()),
      /** Its house, in pictures of its 3D; `null` where none were taken. Absent from an api of before. */
      house: shownHouseSchema.nullable().optional(),
      /** The sun and the shade on its panels; `null` where it was not worked out. Absent from an api of before. */
      sun: shownSunSchema.nullable().optional(),
      /** The house in 3D; `null` where none was made. Absent from an api of before. */
      house3d: shownHouse3dSchema.nullable().optional(),
    })
    .nullable()
    .optional(),
  /** The pages this document prints, in order (`pagesPrinted`). */
  pages: z.array(proposalPageReadSchema),
  /** The line that names the document's basis; the words are the catalog's. */
  basisLine: basisLineSchema.nullable(),
  /**
   * The days the terms state, decided by the server where the terms were filled; `null`
   * for a company's own words, which state their own validity. Frozen in a version at Generate.
   */
  validityDays: z.number().int().positive().nullable(),
  /** The customer's language, else the company's default. */
  language: uiLanguageResponseSchema,
  /** The cover's "Prepared by"; `userId` is absent on the customer's side. */
  preparedBy: z.object({
    userId: uuidSchema.nullable(),
    name: z.string(),
    phoneE164: phoneE164Schema.nullable(),
  }),
};

/** Named, so each route that carries the document references it rather than spelling its type. */
export interface ProposalDocumentSchema extends z.ZodObject<typeof documentShape> {}
export const proposalDocumentSchema: ProposalDocumentSchema = z.object(documentShape);
export type ProposalDocument = z.infer<typeof proposalDocumentSchema>;
