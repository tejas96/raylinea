import {
  DEAL_SEGMENTS,
  DRAWING_STAGES,
  ROOF_TYPES,
  SIGN_OFF_STATES,
  SUPPLY_PHASES,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  amountSchema,
  areaRefSchema,
  currencyCodeSchema,
  extensibleEnum,
  geoPointSchema,
  nonNegativeAmountSchema,
  uuidSchema,
} from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { paperUnreadableEnvelope } from '../studio/paper-set';
import { refSchema } from './card-parts';
import { designShape, linkReadSchema, proposalShape, readAt, versionNumber } from './read-parts';
import { designFileAskSchema, designFileSchema, designReadSchema } from './reads-design';
import { proposalFileSchema, proposalReadSchema } from './reads-proposal';

const c = initContract();

/*
 * What a product reads of its own deals, from its own server and with its secret key. A read writes
 * nothing: no "opened" and no "seen". Every list of words here can grow, so a product takes a word that it
 * does not know as plain text.
 */

/** The site in the words of the deal's card, as it stands now: a person may have changed it in the studio. */
const siteReadSchema = z.object({
  name: z.string().nullable(),
  address: z.string().nullable(),
  area: areaRefSchema.nullable(),
  place: geoPointSchema.nullable(),
  powerCompany: z.string().nullable(),
  phase: extensibleEnum(SUPPLY_PHASES).nullable(),
  loadKw: z.number().positive().nullable(),
  roofType: extensibleEnum(ROOF_TYPES).nullable(),
  consumerNumber: z.string().nullable(),
  applicationNumber: z.string().nullable(),
});

const signState = extensibleEnum(SIGN_OFF_STATES);

const designOfDealSchema = z.object({
  ...designShape,
  /** What its drawings are for. */
  stage: extensibleEnum(DRAWING_STAGES),
  signs: z.object({ steel: signState, electric: signState }),
});

const proposalOfDealSchema = z.object({
  ...proposalShape,
  /** The version that the customer has, else the newest one that was made; `null`: a draft, which has no price yet. */
  version: z
    .object({
      version: versionNumber,
      /** `null`: the customer does not have it. */
      sentAt: z.string().datetime().nullable(),
      sizeKw: z.number().nonnegative().nullable(),
      payable: amountSchema,
      /** Its last valid day, by the company's calendar; `null` where its own words say no days. */
      validUntil: z.string().date().nullable(),
    })
    .nullable(),
});

export const dealReadSchema = z.object({
  readAt,
  dealId: uuidSchema,
  /** Of every amount here. */
  currencyCode: currencyCodeSchema,
  site: siteReadSchema,
  segment: extensibleEnum(DEAL_SEGMENTS).nullable(),
  monthlyBill: nonNegativeAmountSchema.nullable(),
  /** The newest change first. */
  designs: z.array(designOfDealSchema),
  /** The newest change first. */
  proposals: z.array(proposalOfDealSchema),
  /** What the customer asked on a link, the newest first. */
  questions: z.array(
    z.object({ text: z.string(), askedAt: z.string().datetime(), link: linkReadSchema }),
  ),
  /** The calls that the customer asked for, the newest first. One that they moved is here once. */
  callRequests: z.array(
    z.object({
      askedAt: z.string().datetime(),
      /** The time that the customer gave; `null`: as soon as possible. */
      namedAt: z.string().datetime().nullable(),
      /** The first moment that the country's rules allow a call. */
      dueAt: z.string().datetime(),
      link: linkReadSchema,
    }),
  ),
});
export type DealRead = z.infer<typeof dealReadSchema>;

const dealParams = z.object({ company: refSchema, deal: refSchema });
const designParams = dealParams.extend({ design: uuidSchema });
const proposalParams = dealParams.extend({ proposal: uuidSchema });

/** Another product's company, and a deal, a design or a proposal of another company, are not found. */
const refusals = { 401: unauthenticatedEnvelope, 404: errorEnvelope(baseError('NOT_FOUND')) };

/** A signed paper in a set that nobody can open, or a number that the other program needs and nobody typed. */
const fileRefused = z.union([
  paperUnreadableEnvelope,
  errorEnvelope(baseError('DOMAIN_RULE_VIOLATION')),
]);

export const studioReadsContract = c.router({
  deal: {
    method: 'GET',
    path: '/v1/companies/:company/deals/:deal',
    pathParams: dealParams,
    summary:
      'A deal as it is now: its site, its designs, its proposals and what the customer asked',
    responses: { 200: dealReadSchema, ...refusals },
  },
  design: {
    method: 'GET',
    path: '/v1/companies/:company/deals/:deal/designs/:design',
    pathParams: designParams,
    query: z.object({ version: z.coerce.number().int().positive().optional() }),
    summary:
      'A design: its signs, its versions, its papers, and the energy and the BOM of one version',
    responses: { 200: designReadSchema, ...refusals },
  },
  proposal: {
    method: 'GET',
    path: '/v1/companies/:company/deals/:deal/proposals/:proposal',
    pathParams: proposalParams,
    summary: 'A proposal: the price of each version, and what the customer answered',
    responses: { 200: proposalReadSchema, ...refusals },
  },
  proposalPdf: {
    method: 'GET',
    path: '/v1/companies/:company/deals/:deal/proposals/:proposal/pdf',
    pathParams: proposalParams,
    query: z.object({ version: z.coerce.number().int().positive() }),
    summary: 'The PDF of one version: made on first ask, then kept; null while it is made',
    responses: { 200: proposalFileSchema, ...refusals },
  },
  designFile: {
    method: 'GET',
    path: '/v1/companies/:company/deals/:deal/designs/:design/files/:paper',
    pathParams: designParams.extend({ paper: uuidSchema }),
    query: designFileAskSchema,
    summary: 'A file of one paper of a design: made on first ask, then kept; null while it is made',
    responses: { 200: designFileSchema, ...refusals, 422: fileRefused },
  },
});
