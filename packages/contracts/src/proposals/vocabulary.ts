import {
  AREA_GRAINS,
  BASIS_LINES,
  BATTERY_CHEMISTRIES,
  COMPONENT_CATEGORIES,
  COMPONENT_LINE_SOURCES,
  COVER_PICTURES,
  DESIGN_PRICE_WAITS,
  DISCOUNT_MODES,
  ENERGY_DATABASES,
  FORECAST_STAGES,
  INCENTIVE_RECEIVERS,
  INVERTER_TYPES,
  MAINTENANCE_KINDS,
  PANEL_TECHNOLOGIES,
  PROPOSAL_ACT_REFUSALS,
  PROPOSAL_ANSWERS,
  PROPOSAL_ENTRY_FILTERS,
  PROPOSAL_LIST_FILTERS,
  PROPOSAL_PAGES,
  PROPOSAL_STANDINGS,
  PROPOSAL_STATUSES,
  PROPOSAL_STEPS,
  PROPOSAL_TYPES,
  SAVED_PART_KINDS,
  SHARE_CHANNELS,
  STEP_STANDINGS,
  SUPPLY_PHASES,
  SYSTEM_TYPES,
  VERSION_FACTS,
  VERSION_TRIGGERS,
} from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum } from '../common';

/*
 * The proposal's closed sets on the wire: each derived from domain's tuple, so the screen,
 * the store and the wire read one list. A set a RESPONSE carries and a later slice may grow — the
 * status, the tracked standing, a refusal — travels as `extensibleEnum`, and its reader keeps a
 * fallback.
 */

export const proposalStatusSchema = z.enum(PROPOSAL_STATUSES);
export type ProposalStatus = z.infer<typeof proposalStatusSchema>;
export const proposalStatusReadSchema = extensibleEnum(PROPOSAL_STATUSES);

/** What a screen shows of a proposal: its status read with what the customer's link saw. */
export const proposalStandingSchema = z.enum(PROPOSAL_STANDINGS);
export const proposalStandingReadSchema = extensibleEnum(PROPOSAL_STANDINGS);

export const proposalListFilterSchema = z.enum(PROPOSAL_LIST_FILTERS);
export type ProposalListFilter = z.infer<typeof proposalListFilterSchema>;
/** The Proposals page's chips: `3d`, then the list's own. */
export const proposalEntryFilterSchema = z.enum(PROPOSAL_ENTRY_FILTERS);
export type ProposalEntryFilter = z.infer<typeof proposalEntryFilterSchema>;

export const proposalTypeSchema = z.enum(PROPOSAL_TYPES);
export const systemTypeSchema = z.enum(SYSTEM_TYPES);
export const supplyPhaseSchema = z.enum(SUPPLY_PHASES);
export const maintenanceKindSchema = z.enum(MAINTENANCE_KINDS);
export const discountModeSchema = z.enum(DISCOUNT_MODES);
export const componentCategorySchema = z.enum(COMPONENT_CATEGORIES);
export const componentLineSourceSchema = z.enum(COMPONENT_LINE_SOURCES);
export const savedPartKindSchema = z.enum(SAVED_PART_KINDS);
export type SavedPartKind = z.infer<typeof savedPartKindSchema>;
export const inverterTypeSchema = z.enum(INVERTER_TYPES);
export const panelTechnologySchema = z.enum(PANEL_TECHNOLOGIES);
export const batteryChemistrySchema = z.enum(BATTERY_CHEMISTRIES);
export const coverPictureKeySchema = z.enum(COVER_PICTURES);
export const proposalStepSchema = z.enum(PROPOSAL_STEPS);
export const stepStandingSchema = z.enum(STEP_STANDINGS);
/**
 * A page of the document as a read carries it: the list grows, and an app draws only the pages it
 * knows (`isProposalPage`). An app from before this list was opened refuses the whole proposal, and
 * for a new section the whole effective settings, which hold every section by default. So
 * `MOBILE_MIN_VERSION` goes above that app before the release that adds a page or a section deploys.
 */
export const proposalPageReadSchema = extensibleEnum(PROPOSAL_PAGES);
export const versionTriggerSchema = z.enum(VERSION_TRIGGERS);
export const shareChannelSchema = z.enum(SHARE_CHANNELS);
export const proposalAnswerSchema = z.enum(PROPOSAL_ANSWERS);
export const proposalAnswerReadSchema = extensibleEnum(PROPOSAL_ANSWERS);
export const areaGrainSchema = z.enum(AREA_GRAINS);
export const energyDatabaseSchema = z.enum(ENERGY_DATABASES);
export const basisLineSchema = z.enum(BASIS_LINES);
export const incentiveReceiverSchema = z.enum(INCENTIVE_RECEIVERS);
export const forecastStageSchema = z.enum(FORECAST_STAGES);
export const proposalActRefusalSchema = extensibleEnum(PROPOSAL_ACT_REFUSALS);
export const versionFactSchema = extensibleEnum(VERSION_FACTS);
/** Why a proposal's design gives it no price; `lines`: how many of its BOM have no rate, or no tax rate where the company pays it. */
export const designPriceWaitSchema = z.object({
  why: extensibleEnum(DESIGN_PRICE_WAITS),
  lines: z.number().int().positive().nullable(),
});
export type DesignPriceWaitWire = z.infer<typeof designPriceWaitSchema>;
