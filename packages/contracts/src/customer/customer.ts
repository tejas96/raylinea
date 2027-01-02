import {
  ACCOUNT_NUMBER_MAX,
  CONSENT_PURPOSES,
  CONSENT_STATES,
  CONSENT_WAYS,
  CONTACT_CHANNELS,
  CONTACT_ROLE_MAX,
  CUSTOMER_EMAIL_MAX,
  CUSTOMER_NAME_MAX,
  CUSTOMER_TYPES,
  PIN_KINDS,
  ROOF_TYPES,
  TARIFF_MAX,
  USE_KINDS,
} from '@raylinea/domain';
import { z } from 'zod';
import { amountSchema, extensibleEnum, phoneE164Schema, uuidSchema } from '../common';

const LANGUAGE_MAX = 10;
const ADDRESS_PART_MAX = 200;
const ADDRESS_PARTS_MAX = 20;
export const PHASES_MAX = 3;
const LOAD_MAX = 100_000;
const USE_MAX = 1_000_000_000;
const MONTHS = 12;

export const customerNameSchema = z.string().trim().min(1).max(CUSTOMER_NAME_MAX);
export const emailSchema = z.string().trim().toLowerCase().email().max(CUSTOMER_EMAIL_MAX);
export const languageSchema = z.string().min(2).max(LANGUAGE_MAX);

/** By the names of the market's own form. */
export const addressSchema = z
  .record(z.string().trim().max(ADDRESS_PART_MAX))
  .refine((parts) => Object.keys(parts).length <= ADDRESS_PARTS_MAX);

export const pinSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  kind: z.enum(PIN_KINDS),
});
export type Pin = z.infer<typeof pinSchema>;

const version = z.number().int();

export const connectionSchema = z.object({
  id: uuidSchema,
  isMain: z.boolean(),
  gridCompany: z.string().nullable(),
  accountNumber: z.string().nullable(),
  meterNumber: z.string().nullable(),
  tariff: z.string().nullable(),
  phases: z.number().int().nullable(),
  loadKw: z.number().nullable(),
  useKind: extensibleEnum(USE_KINDS),
  useAmount: z.number().nullable(),
  useMonths: z.array(z.number().nullable()).nullable(),
  /** kWh of a year, worked out from what is known. */
  yearlyUse: z.number().nullable(),
  billAmount: amountSchema.nullable(),
  currencyCode: z.string(),
  version,
});
export type Connection = z.infer<typeof connectionSchema>;

const text = (most: number) => z.string().trim().max(most).nullable();
export const connectionChangeSchema = z.object({
  isMain: z.literal(true).optional(),
  gridCompany: text(TARIFF_MAX).optional(),
  accountNumber: text(ACCOUNT_NUMBER_MAX).optional(),
  meterNumber: text(ACCOUNT_NUMBER_MAX).optional(),
  tariff: text(TARIFF_MAX).optional(),
  phases: z.number().int().min(1).max(PHASES_MAX).nullable().optional(),
  loadKw: z.number().min(0).max(LOAD_MAX).nullable().optional(),
  useKind: z.enum(USE_KINDS).optional(),
  useAmount: z.number().min(0).max(USE_MAX).nullable().optional(),
  useMonths: z
    .array(z.number().min(0).max(USE_MAX).nullable())
    .length(MONTHS)
    .nullable()
    .optional(),
  billAmount: amountSchema.nullable().optional(),
});
export type ConnectionChange = z.infer<typeof connectionChangeSchema>;

export const siteSchema = z.object({
  id: uuidSchema,
  address: z.record(z.string()),
  pin: z
    .object({ latitude: z.number(), longitude: z.number(), kind: extensibleEnum(PIN_KINDS) })
    .nullable(),
  roofType: extensibleEnum(ROOF_TYPES).nullable(),
  connections: z.array(connectionSchema),
  version,
});
export type Site = z.infer<typeof siteSchema>;

export const siteChangeSchema = z.object({
  address: addressSchema.optional(),
  pin: pinSchema.nullable().optional(),
  roofType: z.enum(ROOF_TYPES).nullable().optional(),
});
export type SiteChange = z.infer<typeof siteChangeSchema>;

export const contactSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  role: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  version,
});
export type CustomerContact = z.infer<typeof contactSchema>;

export const contactChangeSchema = z.object({
  name: customerNameSchema,
  role: text(CONTACT_ROLE_MAX).optional(),
  phone: phoneE164Schema.nullable().optional(),
  email: emailSchema.nullable().optional(),
});
export type ContactChange = z.infer<typeof contactChangeSchema>;

const pieceSchema = z.object({ text: z.string(), isOther: z.boolean() });
const namesSchema = z.object({
  result: z.enum(['same', 'different', 'open']),
  names: z.array(
    z.object({
      /** A kind of paper (`market.<code>.paper.<type>`). */
      paper: z.string(),
      name: z.string(),
      state: z.enum(['missing', 'first', 'same', 'different']),
      pieces: z.array(pieceSchema),
    }),
  ),
});
export type CustomerNames = z.infer<typeof namesSchema>;

export const consentViewSchema = z.object({
  channel: extensibleEnum(CONTACT_CHANNELS),
  purpose: extensibleEnum(CONSENT_PURPOSES),
  state: extensibleEnum([...CONSENT_STATES, 'notAsked']),
  on: z.string().nullable(),
  may: z.boolean(),
  why: z.string(),
  until: z.string().nullable(),
  /** The words that the person said yes or no to, and how. */
  way: extensibleEnum(CONSENT_WAYS).nullable(),
  words: z.string().nullable(),
  writtenByName: z.string().nullable(),
});
export type ConsentLine = z.infer<typeof consentViewSchema>;

export const customerSchema = z.object({
  id: uuidSchema,
  /** Empty for a person whose data was cleared. */
  name: z.string(),
  type: extensibleEnum(CUSTOMER_TYPES).nullable(),
  phone: z.string().nullable(),
  phone2: z.string().nullable(),
  email: z.string().nullable(),
  language: z.string().nullable(),
  /** Whether the names on the papers are the same; `null` where the market's help does not look. */
  names: namesSchema.nullable(),
  /** `null`: nobody asked. Absent where the market does not ask. */
  isAccountLinked: z.boolean().nullable(),
  contacts: z.array(contactSchema),
  sites: z.array(siteSchema),
  /** The ways by which they can be reached about their own wish, the usual one first. */
  channels: z.array(extensibleEnum(CONTACT_CHANNELS)),
  consents: z.array(consentViewSchema),
  informedAt: z.string().datetime().nullable(),
  /** The day by which the law wants the person told about their data; `null` when told, or not asked for. */
  informBy: z.string().nullable(),
  clearedAt: z.string().datetime().nullable(),
  mayChange: z.boolean(),
  version,
});
export type Customer = z.infer<typeof customerSchema>;

export const customerChangeSchema = z.object({
  name: customerNameSchema.optional(),
  type: z.enum(CUSTOMER_TYPES).nullable().optional(),
  phone: phoneE164Schema.nullable().optional(),
  phone2: phoneE164Schema.nullable().optional(),
  email: emailSchema.nullable().optional(),
  language: languageSchema.nullable().optional(),
  /** By the kind of the paper; an empty text takes a name away. */
  paperNames: z.record(z.string().trim().max(CUSTOMER_NAME_MAX)).optional(),
  isAccountLinked: z.boolean().nullable().optional(),
  version,
});
export type CustomerChange = z.infer<typeof customerChangeSchema>;
