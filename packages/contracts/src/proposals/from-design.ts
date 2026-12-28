import type { HouseWanted } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { amountSchema, GROWING_BODY, uuidSchema } from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { designActRefusedEnvelope, designParamsSchema } from '../studio/design';
import { designLookedAt } from '../studio/design-version';
import { houseSunFactsSchema, sunFilesSchema } from '../studio/house-sun';
import { designPictureFileRefusedEnvelope } from '../studio/picture';
import { house3dFilesSchema, houseFilesSchema } from './house';
import { designPriceWaitSchema, proposalStatusReadSchema, systemTypeSchema } from './vocabulary';

const c = initContract();

/*
 * A proposal made from a design. The device sends what the design counts, as a sign and a paper do, and the
 * server works out all the rest: the parts, the price and what the customer reads. Nothing a person typed in a
 * proposal gives way before they saw it and said yes.
 */

/**
 * The version of the design whose house is to be pictured: a proposal stands on it, it is as the design is now, and no
 * device has given it its pictures. `null`: nothing to take. Absent from an api of before.
 */
const houseWantedFor = uuidSchema.nullable().optional();
/** The version whose sun is to be worked out and pictured: as above, and apart from it, for one may be there without the other. */
const sunWantedFor = uuidSchema.nullable().optional();
/** The version whose house is to be made in 3D for the customer: as above, and apart from both. */
const house3dWantedFor = uuidSchema.nullable().optional();
const wanted = { houseWantedFor, sunWantedFor, house3dWantedFor } satisfies Record<
  keyof HouseWanted,
  z.ZodTypeAny
>;

/** The proposal a design has, as the design's own screen says it. */
export const designProposalSchema = z.object({
  /** The reader may make one here, or fill this one again: the right, on an open lead in their reach. */
  mayMake: z.boolean(),
  /** `null`: none yet, or its lead is out of the reader's reach. */
  proposal: z
    .object({
      id: uuidSchema,
      /** `null` until its first Generate. */
      number: z.string().nullable(),
      status: proposalStatusReadSchema,
      /** The version of the design it stands on. */
      version: z.number().int().positive(),
      /** The design is not as it was in that version. */
      changed: z.boolean(),
      /** The save of the design that was compared with it: a page that saved since asks again. */
      saved: z.number().int().positive(),
      /**
       * The year it states, as its design gave it then: a design is counted again with no save, once its place's
       * sun is known better. `null` where the months are not the design's; absent from an api of before.
       */
      yearlyKwh: z.number().nonnegative().nullable().optional(),
      /** The version of the design that the customer has; `null`: nothing was shared. */
      sentVersion: z.number().int().positive().nullable(),
      ...wanted,
    })
    .nullable(),
});
export type DesignProposal = z.infer<typeof designProposalSchema>;

export const designProposalWriteSchema = z.object({
  ...designLookedAt,
  act: z.discriminatedUnion('do', [
    /** The one act of the design's screen: its proposal opens, made where there is none. */
    z.object({ do: z.literal('open') }),
    /** *Update from design*: what would change in this proposal, and nothing is changed where anything gives way. */
    z.object({ do: z.literal('look'), proposalId: uuidSchema }),
    /** The person saw what changes and takes it: with the two prices as they saw them, for a rate may change since. */
    z.object({
      do: z.literal('take'),
      proposalId: uuidSchema,
      revision: z.number().int().nonnegative(),
      price: amountSchema.nullable(),
      batteryPrice: amountSchema.nullable(),
    }),
  ]),
});
export type DesignProposalWrite = z.infer<typeof designProposalWriteSchema>;

const partSchema = z.object({ brand: z.string(), count: z.number().int().positive().nullable() });

/** What a proposal says of a design, for a person to compare. */
const takenSchema = z.object({
  capacityKw: z.number().nullable(),
  systemType: systemTypeSchema,
  panels: z.array(partSchema),
  inverters: z.array(partSchema),
  batteryKwh: z.number().nullable(),
  yearlyKwh: z.number().nullable(),
  /** How much less the panels make each year; `null`: the savings count none. An api before it says nothing. */
  yearlyFallPercent: z.number().nullable().optional(),
  /** By the names the customer reads. */
  extras: z.array(z.string()),
  /** With the tax of the sale. */
  price: amountSchema.nullable(),
  batteryPrice: amountSchema.nullable(),
});
export type DesignTakenWire = z.infer<typeof takenSchema>;

export const designProposalAnswerSchema = z.discriminatedUnion('answer', [
  /** Go there. */
  z.object({ answer: z.literal('opened'), proposalId: uuidSchema, ...wanted }),
  /** The proposal has what the design has now. */
  z.object({ answer: z.literal('taken'), proposalId: uuidSchema, ...wanted }),
  /** Something that stands would give way: the person says. */
  z.object({
    answer: z.literal('asks'),
    proposalId: uuidSchema,
    revision: z.number().int().nonnegative(),
    /** The "Design N" the proposal is from; `null`: from none. */
    from: z.object({ ordinal: z.number().int().positive(), same: z.boolean() }).nullable(),
    before: takenSchema,
    after: takenSchema,
    /** What the person typed that stays. */
    stays: z.object({ price: z.boolean(), batteryPrice: z.boolean(), months: z.boolean() }),
    priceWaits: designPriceWaitSchema.nullable(),
  }),
]);
export type DesignProposalAnswer = z.infer<typeof designProposalAnswerSchema>;

/** The house's pictures, each a stored JPEG of this design (`subjectKind: 'design'`). */
export const keepHouseSchema = z
  .object({
    files: houseFilesSchema,
    /** Google's map lies under the house. */
    googleMap: z.boolean(),
  })
  .strict();
export type KeepHouse = z.infer<typeof keepHouseSchema>;

/** The sun on the house's panels: what was worked out of it, and its pictures, stored as the house's are. */
export const keepSunSchema = z
  .object({ facts: houseSunFactsSchema, files: sunFilesSchema, googleMap: z.boolean() })
  .strict();
export type KeepSun = z.infer<typeof keepSunSchema>;

/** The house in 3D: its model, a stored zip of this design, and the ground under it, a stored JPEG. */
export const keepHouse3dSchema = z
  .object({ files: house3dFilesSchema, googleMap: z.boolean() })
  .strict();
export type KeepHouse3d = z.infer<typeof keepHouse3dSchema>;

const versionParams = designParamsSchema.extend({ versionId: uuidSchema });

const notFound = errorEnvelope(baseError('NOT_FOUND'));

export const designProposalContract = c.router({
  read: {
    method: 'GET',
    path: '/designs/:id/proposal',
    pathParams: designParamsSchema,
    summary: 'The proposal a design has, and whether the design changed since',
    responses: { 200: designProposalSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  make: {
    method: 'POST',
    path: '/designs/:id/proposal',
    pathParams: designParamsSchema,
    body: designProposalWriteSchema,
    metadata: GROWING_BODY,
    summary: 'Open the proposal of a design, make it, or fill it again from the design',
    responses: {
      200: designProposalAnswerSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      /** The design was saved since the person looked, or the proposal was changed. */
      409: errorEnvelope(baseError('CONFLICT')),
      422: designActRefusedEnvelope,
    },
  },
  keepHouse: {
    method: 'PUT',
    path: '/designs/:id/versions/:versionId/house',
    pathParams: versionParams,
    body: keepHouseSchema,
    metadata: GROWING_BODY,
    summary:
      "Keep the pictures of a design version's house; one that has them already keeps its own",
    responses: {
      200: z.object({ kept: z.boolean() }),
      401: unauthenticatedEnvelope,
      404: notFound,
      422: designPictureFileRefusedEnvelope,
    },
  },
  keepSun: {
    method: 'PUT',
    path: '/designs/:id/versions/:versionId/sun',
    pathParams: versionParams,
    body: keepSunSchema,
    metadata: GROWING_BODY,
    summary:
      "Keep the sun on a design version's panels, its numbers and its pictures; one that has it already keeps its own",
    responses: {
      200: z.object({ kept: z.boolean() }),
      401: unauthenticatedEnvelope,
      404: notFound,
      422: designPictureFileRefusedEnvelope,
    },
  },
  keepHouse3d: {
    method: 'PUT',
    path: '/designs/:id/versions/:versionId/house-3d',
    pathParams: versionParams,
    body: keepHouse3dSchema,
    metadata: GROWING_BODY,
    summary: "Keep a design version's house in 3D; one that has it already keeps its own",
    responses: {
      200: z.object({ kept: z.boolean() }),
      401: unauthenticatedEnvelope,
      404: notFound,
      422: designPictureFileRefusedEnvelope,
    },
  },
});
