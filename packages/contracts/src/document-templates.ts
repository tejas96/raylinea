import {
  HEX_COLOUR,
  LETTERHEAD_LIMITS,
  PROJECT_STAGE_CHAIN,
  PROPOSAL_SECTIONS,
  TIMELINE_PHASE_LIMIT,
  TRANCHE_LINE_LIMIT,
} from '@raylinea/domain';
import { z } from 'zod';
import { percentSchema, uuidSchema } from './common';
import { labelSchema, paragraphSchema, richTextValueSchema } from './document-content';
import { coverPictureKeySchema } from './proposals/vocabulary';

/**
 * The tenant's document defaults: branding, the proposal template, the
 * timeline template and the payment-term templates — what every proposal is made of before a
 * tenant says otherwise. Each mirrors a domain view-model (`commerce/effective-settings.ts`). Every
 * word the tenant types here is one value, shown as written in every language.
 */

/** `#RRGGBB` or `#RGB` — the same pattern the derivation accepts. */
export const hexColourSchema = z.string().regex(HEX_COLOUR, 'a colour is #RRGGBB');

/** The band's extra lines and the note along every page's foot — the design system's `DocumentLetterhead`. */
export const letterheadSchema = z.object({
  tagline: z.string().trim().min(1).max(LETTERHEAD_LIMITS.tagline).nullable(),
  lines: z.array(z.string().trim().min(1).max(LETTERHEAD_LIMITS.line)).max(LETTERHEAD_LIMITS.lines),
  footerNote: z.string().trim().min(1).max(LETTERHEAD_LIMITS.line).nullable(),
});
export type Letterhead = z.infer<typeof letterheadSchema>;

export const brandingWriteSchema = z.object({
  brandColour: hexColourSchema.nullable(),
  letterhead: letterheadSchema.nullable(),
});
export type BrandingWrite = z.infer<typeof brandingWriteSchema>;

/** The two answers the design draws: the colour that may be a word, and whether white may sit on the raw one. */
export const compliantShadesSchema = z.object({
  brand: hexColourSchema,
  ink: hexColourSchema,
  whiteOnBrand: z.boolean(),
});

/** Branding as read: what was set, and the shades derived from it on this read — never stored. */
export const brandingSchema = brandingWriteSchema.extend({
  shades: compliantShadesSchema.nullable(),
});
export type Branding = z.infer<typeof brandingSchema>;

/**
 * The Branding page's save: the colour, the letterhead and the logo commit as one.
 * The logo is the business profile's one stored value (`D237`) — absent keeps it, `null` clears
 * it — so the profile's own page and this one never disagree.
 */
export const brandingSaveSchema = brandingWriteSchema.extend({
  logoFileId: uuidSchema.nullable().optional(),
});
export type BrandingSave = z.infer<typeof brandingSaveSchema>;

/** When a setting was saved last and by whom: `by` is null on a save made before it was kept, and an account may hold no name. */
export const settingsChangedSchema = z.object({
  at: z.string().datetime(),
  by: z.object({ id: uuidSchema, name: z.string().nullable() }).nullable(),
});

/**
 * Branding as its own page reads it: the logo beside it and who saved it last, `null` until the
 * first save. Optional, because an api built before the fields answers without them. Kept off
 * `brandingSchema`, which every member reads inside the effective settings.
 */
export const brandingReadSchema = brandingSchema.extend({
  logoFileId: uuidSchema.nullable().optional(),
  changed: settingsChangedSchema.nullable().optional(),
});
export type BrandingRead = z.infer<typeof brandingReadSchema>;

export const proposalSectionSchema = z.enum(PROPOSAL_SECTIONS);
export type ProposalSection = z.infer<typeof proposalSectionSchema>;

/** The cover's achievements block: the tenant's own declarations. Only the kW figure carries a tier, `estimated · declared by you`; the two counts carry none. */
export const proposalCoverSchema = z.object({
  aboutCompany: paragraphSchema.nullable(),
  totalCapacityInstalledKw: z.number().nonnegative().nullable(),
  happyCustomers: z.number().int().nonnegative().nullable(),
  citiesServed: z.number().int().nonnegative().nullable(),
});

/** A cover picture: one of the platform's, or the company's own stored photo. */
export const coverPictureSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('platform'), key: coverPictureKeySchema }),
  z.object({ kind: z.literal('own'), fileId: uuidSchema }),
]);
export type CoverPictureWire = z.infer<typeof coverPictureSchema>;

/** The document defaults: the save keeps the terms in whatever the list says. */
export const proposalTemplateSchema = z.object({
  cover: proposalCoverSchema.nullable(),
  sectionsIncluded: z.array(proposalSectionSchema),
  defaultTerms: richTextValueSchema,
  /**
   * The picture every new proposal's cover starts with. Optional: a save without it
   * keeps what is stored, and an api built before the field answers without it — the platform's
   * first picture then stands.
   */
  coverPicture: coverPictureSchema.optional(),
});
export type ProposalTemplate = z.infer<typeof proposalTemplateSchema>;

/**
 * The template as its own page reads it, with who saved it last — `null` until the first save.
 * Optional, because an api built before the field answers without it; kept off
 * `proposalTemplateSchema`, which every member reads inside the effective settings.
 */
export const proposalTemplateReadSchema = proposalTemplateSchema.extend({
  changed: settingsChangedSchema.nullable().optional(),
  /** The company's own cover photo as a short-lived address, when the picture is `own`. */
  coverPhotoUrl: z.string().url().nullable().optional(),
});
export type ProposalTemplateRead = z.infer<typeof proposalTemplateReadSchema>;

export const timelinePhaseSchema = z.object({
  name: labelSchema,
  description: paragraphSchema,
});

/** The project-timeline template: ordered phases, the order as sent. */
export const timelineTemplateSchema = z.object({
  phases: z.array(timelinePhaseSchema).min(1).max(TIMELINE_PHASE_LIMIT),
});
export type TimelineTemplate = z.infer<typeof timelineTemplateSchema>;

/** The timeline as its own page reads it, with who saved it last (as `proposalTemplateReadSchema`). */
export const timelineTemplateReadSchema = timelineTemplateSchema.extend({
  changed: settingsChangedSchema.nullable().optional(),
});
export type TimelineTemplateRead = z.infer<typeof timelineTemplateReadSchema>;

/** The stage a tranche falls due on: the chain, never the terminal. */
export const projectChainStageSchema = z.enum(PROJECT_STAGE_CHAIN);
export type ProjectChainStage = z.infer<typeof projectChainStageSchema>;

export const trancheLineSchema = z.object({
  label: labelSchema,
  /** Two-decimal percent on the wire; whole basis points in the store — one number, two spellings. */
  percent: percentSchema,
  dueOnStage: projectChainStageSchema,
});
export type TrancheLine = z.infer<typeof trancheLineSchema>;

/** What a save carries: the name and the lines; the sum rule is the server's verdict. */
export const trancheTemplateWriteSchema = z.object({
  name: labelSchema,
  lines: z.array(trancheLineSchema).min(1).max(TRANCHE_LINE_LIMIT),
});
export type TrancheTemplateWrite = z.infer<typeof trancheTemplateWriteSchema>;

export const trancheTemplateSchema = trancheTemplateWriteSchema.extend({
  id: uuidSchema,
  isDefault: z.boolean(),
  archived: z.boolean(),
  /** Edited since it was given: a seeded split reads platform until the tenant touches it. */
  changed: z.boolean(),
});
export type TrancheTemplate = z.infer<typeof trancheTemplateSchema>;
