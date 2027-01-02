import { DEAL_CARD_STATES, SITE_NAME_MAX, STUDIO_ACCESS, SUPPLY_PHASES } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  bankDetailsSchema,
  businessProfileSchema,
  taxRegistrationSchema,
} from '../business-profile';
import {
  areaRefSchema,
  geoPointSchema,
  hexColourSchema,
  nonNegativeAmountSchema,
  phoneE164Schema,
  uuidSchema,
} from '../common';
import { dealSegmentSchema, roofTypeSchema } from '../crm/vocabulary';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { uiLanguageSchema } from '../locale';
import { marketCodeSchema } from '../market';
import { connectionNumberSchema } from '../studio/connection-number';
import { sanctionedLoadSchema } from '../studio/site-load';
import { citySchema, companyNameSchema, personNameSchema } from '../tenant';
import { cardTakenShape, pictureOnCardSchema, refSchema } from './card-parts';
import { proposalDefaultsSchema, proposalDefaultsTakenSchema } from './proposal-defaults';

const c = initContract();

/*
 * What a product tells the studio, from its own server and with its secret key. A card is the whole
 * record as the product has it now. The studio compares it with the card before it and takes only the
 * fields that differ, so a value that a person changed in the studio stays when a card repeats the old
 * one. An optional field that is left out reads as `null`: the product does not know it.
 */

/** The product's own count of a record. A card with no higher number than the last one is ignored. */
const numberSchema = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const personOnCardSchema = z
  .object({
    ref: refSchema,
    name: personNameSchema,
    access: z.enum(STUDIO_ACCESS),
    /** False: the person finds only the deals whose card names them. */
    seesAll: z.boolean(),
    phone: phoneE164Schema.nullable().default(null),
    /** What they read in until they pick one themselves; `null`: the company's. */
    language: uiLanguageSchema.nullable().default(null),
  })
  .strict();
export type PersonOnCard = z.infer<typeof personOnCardSchema>;

/** Two rows of one person would say two things of them. */
const eachOnce = (rows: readonly { readonly ref: string }[]): boolean =>
  new Set(rows.map(({ ref }) => ref)).size === rows.length;

export const companyCardSchema = z
  .object({
    number: numberSchema,
    name: companyNameSchema,
    city: citySchema,
    /** Fixed by the first card: it decides the tax, the money and the rules of every paper. */
    country: marketCodeSchema,
    /** IANA. */
    timeZone: z.string().min(1).max(64),
    language: uiLanguageSchema,
    /** The company has not paid the product: it reads and downloads, and changes nothing. */
    paused: z.boolean(),
    address: businessProfileSchema.shape.address.default(null),
    postalCode: businessProfileSchema.shape.postalCode.default(null),
    logo: pictureOnCardSchema.nullable().default(null),
    /** Of the papers and the customer's page. Kept as sent; where it is text, its nearest readable shade is drawn. */
    brandColour: hexColourSchema.nullable().default(null),
    bankDetails: bankDetailsSchema.nullable().default(null),
    phone: phoneE164Schema.nullable().default(null),
    email: z.string().trim().email().max(254).nullable().default(null),
    website: z.string().trim().url().max(200).nullable().default(null),
    /** Without one, the tax that the company pays is a cost of its proposals. */
    taxRegistrations: z
      .array(taxRegistrationSchema)
      .max(5)
      .refine(
        (rows) => new Set(rows.map((row) => row.registrationType)).size === rows.length,
        'Each type once.',
      )
      .default([]),
    /** In kWp: what a quick proposal starts at. */
    usualSystemKwp: businessProfileSchema.shape.typicalSystemKwp.default(null),
    /** Everybody who may open the studio. Left out: no change. An empty list: nobody. */
    people: z.array(personOnCardSchema).max(2000).refine(eachOnce, 'Each person once.').optional(),
  })
  .strict();
export type CompanyCard = z.infer<typeof companyCardSchema>;

const contactOnCardSchema = z.object({ ref: refSchema, name: personNameSchema }).strict();

const customerOnCardSchema = z
  .object({
    /** The same on two deals: one customer with two sites. `null`: the deal stands alone. */
    ref: refSchema.nullable().default(null),
    name: personNameSchema,
    /** A proposal needs it. A design does not. */
    phone: phoneE164Schema.nullable().default(null),
    city: citySchema.nullable().default(null),
    language: uiLanguageSchema.nullable().default(null),
    doNotCall: z.boolean().default(false),
    /** The other people the customer named: each can get a link of their own. */
    contacts: z
      .array(contactOnCardSchema)
      .max(50)
      .refine(eachOnce, 'Each contact once.')
      .default([]),
  })
  .strict();

const siteOnCardSchema = z
  .object({
    name: z.string().trim().min(1).max(SITE_NAME_MAX).nullable().default(null),
    address: z.string().trim().min(1).max(500).nullable().default(null),
    /** The region by the code of the country's rules (`IN-MH`), and its district. */
    area: areaRefSchema.nullable().default(null),
    place: geoPointSchema.nullable().default(null),
    powerCompany: z.string().trim().min(1).max(120).nullable().default(null),
    phase: z.enum(SUPPLY_PHASES).nullable().default(null),
    loadKw: sanctionedLoadSchema.nullable().default(null),
    roofType: roofTypeSchema.nullable().default(null),
    consumerNumber: connectionNumberSchema.default(null),
    applicationNumber: connectionNumberSchema.default(null),
  })
  .strict();

export const dealCardSchema = z
  .object({
    number: numberSchema,
    state: z.enum(DEAL_CARD_STATES),
    /** The proposal version the deal was won with, by the id that the studio gave it. */
    wonProposalVersionId: uuidSchema.nullable().default(null),
    customer: customerOnCardSchema,
    site: siteOnCardSchema.default({}),
    /** A home or a business. */
    segment: dealSegmentSchema.nullable().default(null),
    /** For a month, in the company's money. */
    monthlyBill: nonNegativeAmountSchema.nullable().default(null),
    /** Who holds the deal, by the product's id of the person. */
    owner: refSchema.nullable().default(null),
    /** Who else may see it, beside its holder and those who see all. */
    seenBy: z.array(refSchema).max(200).default([]),
  })
  .strict();
export type DealCard = z.infer<typeof dealCardSchema>;

export const companyCardTakenSchema = z.object(cardTakenShape);
export type CompanyCardTaken = z.infer<typeof companyCardTakenSchema>;
/** `dealId` is the studio's own id of the deal: what its page opens. */
export const dealCardTakenSchema = z.object({ ...cardTakenShape, dealId: uuidSchema });
export type DealCardTaken = z.infer<typeof dealCardTakenSchema>;

export const sessionAskSchema = z.object({ company: refSchema, person: refSchema }).strict();
export type SessionAsk = z.infer<typeof sessionAskSchema>;
export const lentTokenSchema = z.object({ token: z.string(), expiresAt: z.string().datetime() });
export type LentToken = z.infer<typeof lentTokenSchema>;

const notFound = errorEnvelope(baseError('NOT_FOUND'));
/** A country with no rules, a changed country, an unknown person: the message and `details` say which. */
const refused = errorEnvelope(baseError('DOMAIN_RULE_VIOLATION'));

export const studioCardsContract = c.router({
  company: {
    method: 'PUT',
    path: '/v1/companies/:company',
    pathParams: z.object({ company: refSchema }),
    body: companyCardSchema,
    summary: 'The company and its people as the product has them now; an unknown one is made',
    responses: { 200: companyCardTakenSchema, 401: unauthenticatedEnvelope, 422: refused },
  },
  proposalDefaults: {
    method: 'PUT',
    path: '/v1/companies/:company/proposal-defaults',
    pathParams: z.object({ company: refSchema }),
    body: proposalDefaultsSchema,
    summary:
      'What every new proposal of the company starts with: its words, pages and payment plans',
    responses: {
      200: proposalDefaultsTakenSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      422: refused,
    },
  },
  deal: {
    method: 'PUT',
    path: '/v1/companies/:company/deals/:deal',
    pathParams: z.object({ company: refSchema, deal: refSchema }),
    body: dealCardSchema,
    summary: 'One site of one customer as the product has it now; an unknown one is made',
    responses: {
      200: dealCardTakenSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      422: refused,
    },
  },
  session: {
    method: 'POST',
    path: '/v1/sessions',
    body: sessionAskSchema,
    summary: 'A token of 15 minutes for one person, which the product lends to the studio’s page',
    responses: { 200: lentTokenSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
});
