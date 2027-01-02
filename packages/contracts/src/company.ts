import {
  BRAND_COLOUR_PATTERN,
  COMPANY_ABOUT_MAX,
  COMPANY_NAME_MAX,
  DEVICE_LIMIT_MAX,
  LOG_DAYS_MAX,
  LOG_DAYS_MIN,
  MEASUREMENT_SYSTEMS,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { currencyCodeSchema, extensibleEnum, phoneE164Schema, uuidSchema } from './common';
import { changeRefusals, refusal, signedInRefusals } from './error';
import { storeAway } from './file';
import { marketCodeSchema, ownRulesReadSchema, ownRulesSchema } from './market';
import { meSchema } from './person';

const c = initContract();

const MONTHS = 12;
const PART_NAME_MAX = 40;
const PART_MAX = 200;
const EMAIL_MAX = 254;
const WEBSITE_MAX = 300;
const ZONE_MAX = 60;
const DOUBT_MAX = 300;
const DOUBTS_MAX = 30;

/** Values by a name that the market's pack declares: a part of an address, a tax registration. */
const packValuesSchema = z.record(z.string().max(PART_NAME_MAX), z.string().trim().max(PART_MAX));
const companyNameSchema = z.string().trim().min(1).max(COMPANY_NAME_MAX);

export const companyProfileSchema = z.object({
  id: uuidSchema,
  brandName: z.string(),
  legalName: z.string().nullable(),
  about: z.string().nullable(),
  colour: z.string().nullable(),
  logoFileId: uuidSchema.nullable(),
  address: packValuesSchema,
  taxRegistrations: packValuesSchema,
  /** Its other official numbers. One that is a person's own shows its last signs to who may not edit. */
  companyNumbers: packValuesSchema,
  /** The company said that it has no tax number (yet). */
  hasNoTaxNumber: z.boolean(),
  /** The doubts about its numbers that were answered with a yes; empty for who may not change them. */
  answeredDoubts: z.array(z.string()),
  phoneE164: z.string().nullable(),
  email: z.string().nullable(),
  website: z.string().nullable(),
  timeZone: z.string(),
  measurementSystem: extensibleEnum(MEASUREMENT_SYSTEMS),
  /** How many devices a person may stay signed in on; `null` for any number. */
  deviceLimit: z.number().int().nullable(),
  logDays: z.number().int(),
  /** The month its money year opens in: the market's, until the company sets another one. */
  moneyYearStartMonth: z.number().int(),
  marketCode: marketCodeSchema,
  currencyCode: currencyCodeSchema,
  /** What it chose itself under the general pack; `null` in every other market. */
  countryCode: marketCodeSchema.nullable(),
  ...ownRulesReadSchema.pick({ taxName: true, taxRate: true }).shape,
  dateForm: ownRulesReadSchema.shape.dateForm.nullable(),
  /** Whether the country may still change: until the first paper has a number. */
  canChangeMarket: z.boolean(),
  deletesAt: z.string().datetime().nullable(),
  version: z.number().int(),
  updatedAt: z.string().datetime(),
  updatedByName: z.string().nullable(),
});
export type CompanyProfile = z.infer<typeof companyProfileSchema>;

/** Every field is optional: what is not sent stays. `null` empties one. */
export const companyChangeSchema = z.object({
  version: z.number().int(),
  brandName: companyNameSchema.optional(),
  legalName: companyNameSchema.nullable().optional(),
  about: z.string().trim().max(COMPANY_ABOUT_MAX).nullable().optional(),
  colour: z.string().toLowerCase().regex(new RegExp(BRAND_COLOUR_PATTERN)).nullable().optional(),
  logoFileId: uuidSchema.nullable().optional(),
  address: packValuesSchema.optional(),
  taxRegistrations: packValuesSchema.optional(),
  companyNumbers: packValuesSchema.optional(),
  hasNoTaxNumber: z.boolean().optional(),
  /** Keys of `NumberDoubt`: without them the api refuses numbers that do not fit together. */
  answeredDoubts: z.array(z.string().max(DOUBT_MAX)).max(DOUBTS_MAX).optional(),
  phoneE164: phoneE164Schema.nullable().optional(),
  email: z.string().trim().email().max(EMAIL_MAX).nullable().optional(),
  website: z.string().trim().url().max(WEBSITE_MAX).nullable().optional(),
  timeZone: z.string().optional(),
  measurementSystem: z.enum(MEASUREMENT_SYSTEMS).optional(),
  deviceLimit: z.number().int().min(1).max(DEVICE_LIMIT_MAX).nullable().optional(),
  logDays: z.number().int().min(LOG_DAYS_MIN).max(LOG_DAYS_MAX).optional(),
  /** `null` takes the market's again. */
  moneyYearStartMonth: z.number().int().min(1).max(MONTHS).nullable().optional(),
  /** These three only under the general pack. */
  ...ownRulesSchema.pick({ taxName: true, taxRate: true, dateForm: true }).partial().shape,
});
export type CompanyChange = z.infer<typeof companyChangeSchema>;

const downloadSchema = z.object({
  state: extensibleEnum(['none', 'running', 'ready']),
  askedAt: z.string().datetime().nullable(),
  /** The zip to open by `file.link`, once it is ready. */
  fileId: uuidSchema.nullable(),
});
export type CompanyDownload = z.infer<typeof downloadSchema>;

/** Where a company is: `own` belongs to the general pack, which needs it, and to no other. */
const marketChoiceSchema = z.object({
  marketCode: marketCodeSchema,
  own: ownRulesSchema.optional(),
  /** Without it, the usual ones of the country. */
  measurementSystem: z.enum(MEASUREMENT_SYSTEMS).optional(),
});
export type MarketChoice = z.infer<typeof marketChoiceSchema>;

/** The company itself: made by its owner, described by its profile, downloaded and deleted whole. */
export const companyRoutes = c.router({
  create: {
    method: 'POST',
    path: '/companies',
    body: marketChoiceSchema.extend({
      name: companyNameSchema,
      /** Of the founder's device: taken when the country has this zone. */
      timeZone: z.string().max(ZONE_MAX).optional(),
    }),
    summary: 'Make a company and work in it as its owner',
    responses: { 201: meSchema, ...signedInRefusals, 422: refusal('MARKET_UNKNOWN') },
  },
  read: {
    method: 'GET',
    path: '/company',
    summary: 'The profile of the company',
    responses: { 200: companyProfileSchema, ...signedInRefusals },
  },
  change: {
    method: 'PATCH',
    path: '/company',
    body: companyChangeSchema,
    summary: 'Change the profile',
    responses: {
      200: companyProfileSchema,
      ...changeRefusals,
      422: refusal('FILE_UNUSABLE', 'NUMBERS_DIFFER', 'OWNER_ONLY'),
    },
  },
  changeMarket: {
    method: 'PUT',
    path: '/company/market',
    body: marketChoiceSchema,
    summary: 'Change the country, until the first paper has a number',
    responses: {
      200: companyProfileSchema,
      ...signedInRefusals,
      422: refusal('MARKET_UNKNOWN', 'MARKET_FIXED'),
    },
  },
  download: {
    method: 'GET',
    path: '/company/download',
    summary: 'Where the last download of all data stands',
    responses: { 200: downloadSchema, ...signedInRefusals },
  },
  askDownload: {
    method: 'POST',
    path: '/company/download',
    body: c.noBody(),
    summary: 'Make a file of all data of the company; a notice says when it is there',
    responses: { 200: downloadSchema, ...signedInRefusals, 503: storeAway },
  },
  askDeletion: {
    method: 'POST',
    path: '/company/deletion',
    body: z.object({ typedName: z.string().max(COMPANY_NAME_MAX) }),
    summary: 'Delete the company and all its data after the waiting time',
    responses: {
      200: z.object({ deletesAt: z.string().datetime() }),
      ...signedInRefusals,
      422: refusal('NAME_DIFFERS'),
    },
  },
  cancelDeletion: {
    method: 'DELETE',
    path: '/company/deletion',
    body: c.noBody(),
    summary: 'Keep the company',
    responses: { 204: c.noBody(), ...signedInRefusals, 422: refusal('TOO_LATE') },
  },
});
