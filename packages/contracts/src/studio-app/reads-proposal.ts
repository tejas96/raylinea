import { PROPOSAL_ANSWERS } from '@raylinea/domain';
import { z } from 'zod';
import {
  amountSchema,
  extensibleEnum,
  fileDownloadSchema,
  nonNegativeAmountSchema,
  uuidSchema,
} from '../common';
import { proposalMoneySchema, proposalTrancheSchema } from '../proposals/money';
import { incentiveReceiverSchema } from '../proposals/vocabulary';
import { linkReadSchema, proposalShape, readAt, versionNumber } from './read-parts';

/* What a product reads of one proposal. */

const moneyReadSchema = proposalMoneySchema
  .pick({ currencyCode: true, preTax: true, discount: true, taxes: true, taxAmount: true })
  .extend({
    /** What the customer pays the company. */
    payable: amountSchema,
    /** The subsidy, and who gets it; one that the company gets is taken off `payable`. */
    subsidy: z
      .object({
        scheme: z.string(),
        amount: nonNegativeAmountSchema,
        paidTo: incentiveReceiverSchema,
      })
      .nullable(),
    /** What is left for the customer once a subsidy reaches them. */
    netCost: amountSchema,
    /** What it costs the company, before tax; `null`: nobody said. Never show it, or the margin, to a viewer. */
    cost: nonNegativeAmountSchema.nullable(),
    margin: amountSchema.nullable(),
    /** The payment parts; `null` where its shares did not add up. */
    parts: z.array(proposalTrancheSchema).nullable(),
  });

const proposalVersionReadSchema = z.object({
  /** What the card of a won deal names (`wonProposalVersionId`). */
  versionId: uuidSchema,
  version: versionNumber,
  madeAt: z.string().datetime(),
  sentAt: z.string().datetime().nullable(),
  /** As in the deal's read. */
  validUntil: z.string().date().nullable(),
  sizeKw: z.number().nonnegative().nullable(),
  money: moneyReadSchema,
  /** The design it was made from, and which version of it; `null`: none. */
  design: z
    .object({
      /** `null`: the version is older than this read, and did not keep which design it was. */
      id: uuidSchema.nullable(),
      version: versionNumber,
    })
    .nullable(),
  /** What the customer answered to this version, the oldest first. */
  answers: z.array(
    z.object({
      answer: extensibleEnum(PROPOSAL_ANSWERS),
      at: z.string().datetime(),
      /** The customer's own words. */
      words: z.string().nullable(),
      link: linkReadSchema,
    }),
  ),
});
export type ProposalVersionRead = z.infer<typeof proposalVersionReadSchema>;

export const proposalReadSchema = z.object({
  readAt,
  ...proposalShape,
  /** The version that the customer has; `null`: none was sent. */
  sentVersion: versionNumber.nullable(),
  /** The newest first; empty: a draft. */
  versions: z.array(proposalVersionReadSchema),
});
export type ProposalRead = z.infer<typeof proposalReadSchema>;

/** `download` `null`: it is not ready yet, ask again. Its address works for 5 minutes. */
export const proposalFileSchema = z.object({ readAt, download: fileDownloadSchema.nullable() });
