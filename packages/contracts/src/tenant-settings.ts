import { CLOCK_TIME_PATTERN, SETTING_SOURCES } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  businessProfileReadSchema,
  businessProfileSchema,
  businessProfileWriteSchema,
  taxRegistrationSchema,
  taxRegistrationsSchema,
} from './business-profile';
import { collectionsSettingsErrorCodes, collectionsSettingsRoutes } from './collections-settings';
import { labelSchema, uuidSchema } from './common';
import {
  brandingReadSchema,
  brandingSaveSchema,
  brandingSchema,
  proposalTemplateReadSchema,
  proposalTemplateSchema,
  proposalTemplateWriteSchema,
  timelineTemplateReadSchema,
  timelineTemplateSchema,
  trancheTemplateWriteSchema,
} from './document-templates';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from './error';
import { uiLanguageResponseSchema, uiLanguageSchema } from './locale';
import { promptPointFactSchema } from './onboarding';
import { trancheTemplateErrorCodes, trancheTemplateRoutes } from './tranche-templates';

const c = initContract();

/**
 * The language a template read words the platform's defaults in — the one its caller caches it
 * under, so a language switch can never be answered in the language before it. Absent,
 * the session's language words them.
 */
const readerQuerySchema = z.object({ reader: uiLanguageSchema.optional() });

/**
 * Tenant settings: every setting's one home, its platform default filled where
 * the tenant set nothing, and the one resolved read the builder, Quick mode, the
 * documents and the customer link consume. The shapes sit beside this file by what
 * they hold — `business-profile.ts`, `document-templates.ts`, `document-content.ts` — and each
 * mirrors a domain view-model (`commerce/effective-settings.ts`, Law 11).
 */

/** `YYYY-MM-DD`, a real day — a holiday is a DAY, compared on the tenant's clock by its readers. */
export const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'a day is YYYY-MM-DD')
  .refine((day) => {
    const parsed = Date.parse(`${day}T00:00:00Z`);
    return !Number.isNaN(parsed) && new Date(parsed).toISOString().startsWith(day);
  }, 'not a real day');

export const tenantHolidaySchema = z.object({
  date: calendarDateSchema,
  label: labelSchema,
});
export type TenantHoliday = z.infer<typeof tenantHolidaySchema>;

/** The tenant's own additions, replaced whole; the pack's calendar is never written. */
export const holidaysSchema = z.object({
  holidays: z.array(tenantHolidaySchema).max(366),
});
export type Holidays = z.infer<typeof holidaysSchema>;

export const settingSourceSchema = z.enum(SETTING_SOURCES);
export type SettingSource = z.infer<typeof settingSourceSchema>;

/** A setting in force, marked tenant-set or platform default. */
function resolved<T extends z.ZodTypeAny>(value: T) {
  return z.object({ source: settingSourceSchema, value });
}

/**
 * A time of day on the tenant's own clock, `HH:MM` and nothing else.
 *
 * The pattern is `packages/domain`'s, imported rather than restated: the wire accepts exactly
 * what `clockTime()` parses, and one shape spelled twice is one shape that will drift.
 */
export const clockTimeSchema = z.string().regex(CLOCK_TIME_PATTERN, 'HH:MM');

/**
 * The hours a tenant's staff are not pushed. It may CROSS midnight, which is the
 * ordinary shape of a night, and equal ends mean the tenant keeps no quiet hours at all.
 *
 * Resolved like every other setting: `platform` is the market's default — the hours outside its
 * lawful calling window — and `tenant` is a window this company set for itself.
 */
export const quietHoursSchema = z.object({
  start: clockTimeSchema,
  end: clockTimeSchema,
});
export type QuietHours = z.infer<typeof quietHoursSchema>;

const localeSchema = z.object({
  defaultLanguage: uiLanguageResponseSchema,
  /** IANA zone — the pack's default until the tenant sets its own. */
  timezone: z.string().min(1),
});

/**
 * Every setting resolved — the one read the builder, Quick mode, the
 * documents and the customer link consume. Identity facts the tenant never gave read absent
 * with their prompt-point still owed; nothing is undefined.
 */
export const effectiveSettingsSchema = z.object({
  companyIdentity: resolved(businessProfileSchema.merge(localeSchema)),
  taxRegistrations: resolved(z.array(taxRegistrationSchema)),
  branding: resolved(brandingSchema),
  proposalTemplate: resolved(proposalTemplateSchema),
  timelineTemplate: resolved(timelineTemplateSchema),
  /** The tenant's default row, or the platform's first split with no row behind it (`id` null). */
  defaultTrancheTemplate: resolved(
    trancheTemplateWriteSchema.extend({ id: uuidSchema.nullable() }),
  ),
  /** The market's own days. No document reads a holiday; installed apps refuse an answer without them. */
  holidays: resolved(z.array(calendarDateSchema)),
  locale: resolved(localeSchema),
  /**
   * Always empty: `onboardingContract` answers them. No app reads it here, but an app already
   * installed refuses an answer without the field.
   */
  pendingPromptPoints: z.array(promptPointFactSchema),
});
export type EffectiveSettings = z.infer<typeof effectiveSettingsSchema>;

/**
 * The refusals only the settings writes raise, each a state the surface renders in its own
 * words (`packages/i18n` keeps copy as a `Record` over this enum): the lines do not total 100.00
 * — the message names the unallocated remainder; a registration does not read as one of its type
 * — `details[].issue` carries the market's format sentence in the reader's language.
 */
export const tenantSettingsErrorCodes = [
  ...trancheTemplateErrorCodes,
  ...collectionsSettingsErrorCodes,
  'TAX_REGISTRATION_MALFORMED',
] as const;
export const tenantSettingsErrorCodeSchema = z.enum(tenantSettingsErrorCodes);
export type TenantSettingsErrorCode = z.infer<typeof tenantSettingsErrorCodeSchema>;

const guarded = { 401: unauthenticatedEnvelope } as const;

/** The one read of all that is in force: every server that draws a document answers it. */
export const settingsInForceContract = c.router({
  effective: {
    method: 'GET',
    path: '/settings/effective',
    summary:
      'Every setting in force, the platform default filled where the tenant set nothing — what the builder, Quick mode, documents and the customer link read',
    responses: { 200: effectiveSettingsSchema, ...guarded },
  },
});

/** What the company's documents read, as the company's own people change it. */
export const documentSettingsContract = c.router({
  businessProfile: {
    method: 'GET',
    path: '/settings/business-profile',
    summary: 'The business profile: the five parts as stored, the two declarations among them',
    responses: { 200: businessProfileReadSchema, ...guarded },
  },
  saveBusinessProfile: {
    method: 'PUT',
    path: '/settings/business-profile',
    body: businessProfileWriteSchema,
    summary: 'Replace the business profile — the one write-point every document reads by reference',
    responses: { 200: businessProfileReadSchema, ...guarded },
  },
  taxRegistrations: {
    method: 'GET',
    path: '/settings/tax-registrations',
    summary: 'The tenant’s tax registrations, empty until the first proposal asks',
    responses: { 200: taxRegistrationsSchema, ...guarded },
  },
  saveTaxRegistrations: {
    method: 'PUT',
    path: '/settings/tax-registrations',
    body: taxRegistrationsSchema,
    summary:
      'Replace the registrations — each checked against the market’s format, a failure explaining it',
    responses: {
      200: taxRegistrationsSchema,
      ...guarded,
      /** `TAX_REGISTRATION_MALFORMED`: the format sentence rides `details[].issue`. `DOMAIN_RULE_VIOLATION`: a type this market never declared. */
      422: errorEnvelope(
        z.enum([
          tenantSettingsErrorCodeSchema.enum.TAX_REGISTRATION_MALFORMED,
          baseError('DOMAIN_RULE_VIOLATION').value,
        ]),
      ),
    },
  },
  branding: {
    method: 'GET',
    path: '/settings/branding',
    summary:
      'Branding as read, with the compliant shades derived on this read for the live preview, the logo and who saved it last',
    responses: { 200: brandingReadSchema, ...guarded },
  },
  saveBranding: {
    method: 'PUT',
    path: '/settings/branding',
    body: brandingSaveSchema,
    summary:
      'Save the brand colour, letterhead and logo as one — never refused for the colour; a logo that is not this company’s stored image is refused on its field',
    responses: { 200: brandingReadSchema, ...guarded },
  },
  proposalTemplate: {
    method: 'GET',
    path: '/settings/proposal-template',
    query: readerQuerySchema,
    summary:
      'The document defaults as stored — cover, sections, terms — and who saved them last; terms never saved read in the reader’s words',
    responses: { 200: proposalTemplateReadSchema, ...guarded },
  },
  saveProposalTemplate: {
    method: 'PUT',
    path: '/settings/proposal-template',
    body: proposalTemplateWriteSchema,
    summary:
      'Replace the document defaults; sent documents are unchanged, new generations use these',
    responses: { 200: proposalTemplateReadSchema, ...guarded },
  },
  timelineTemplate: {
    method: 'GET',
    path: '/settings/timeline-template',
    query: readerQuerySchema,
    summary:
      'The project-timeline template as stored, and who saved it last; phases never saved read in the reader’s words',
    responses: { 200: timelineTemplateReadSchema, ...guarded },
  },
  saveTimelineTemplate: {
    method: 'PUT',
    path: '/settings/timeline-template',
    body: timelineTemplateSchema,
    summary: 'Replace the timeline phases, in the order sent',
    responses: { 200: timelineTemplateReadSchema, ...guarded },
  },
  ...trancheTemplateRoutes,
});

/** The company's settings that no document reads: the product around the studio serves these. */
export const companySettingsContract = c.router({
  quietHours: {
    method: 'GET',
    path: '/settings/quiet-hours',
    summary: "The hours staff are not pushed — this company's, or the market's default",
    responses: { 200: resolved(quietHoursSchema), ...guarded },
  },
  saveQuietHours: {
    method: 'PUT',
    path: '/settings/quiet-hours',
    body: quietHoursSchema.strict(),
    summary: 'Set this company’s own quiet window — the record always lands either way',
    responses: { 200: resolved(quietHoursSchema), ...guarded },
  },
  holidays: {
    method: 'GET',
    path: '/settings/holidays',
    summary: 'The tenant’s own holidays — its additions to the pack calendar',
    responses: { 200: holidaysSchema, ...guarded },
  },
  saveHolidays: {
    method: 'PUT',
    path: '/settings/holidays',
    body: holidaysSchema,
    summary: 'Replace the tenant’s additions; the pack’s days stay in force whatever is sent',
    responses: { 200: holidaysSchema, ...guarded },
  },
  ...collectionsSettingsRoutes,
});

/** Every settings route, as a client calls them. */
export const tenantSettingsContract = c.router({
  ...settingsInForceContract,
  ...documentSettingsContract,
  ...companySettingsContract,
});
