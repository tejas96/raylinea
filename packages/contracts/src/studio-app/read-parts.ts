import { PROPOSAL_STANDINGS } from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum, uuidSchema } from '../common';
import { designSizeSchema } from '../studio/design';
import { designMountReadSchema } from '../studio/vocabulary';
import { refSchema } from './card-parts';

/* What two or more of a product's reads say in the same way (`reads.ts`). */

/** Just before the studio read its rows: a product keeps an answer only where this is newer than what it has. */
export const readAt = z.string().datetime();
export const versionNumber = z.number().int().positive();

/** A person by the product's own id; `ref` `null`: one that the product never sent. */
export const personReadSchema = z.object({ ref: refSchema.nullable(), name: z.string() });
export type PersonRead = z.infer<typeof personReadSchema>;

/** The link that a customer used: its name, and the contact it was made for (`null`: the customer's own). */
export const linkReadSchema = z.object({ label: z.string(), contactName: z.string().nullable() });

const signAskReadSchema = z.object({
  to: personReadSchema,
  by: personReadSchema,
  at: z.string().datetime(),
  note: z.string().nullable(),
});

/** What both the deal and the design say of a design. */
export const designShape = {
  id: uuidSchema,
  /** The N of "Design N". */
  number: z.number().int().positive(),
  mount: designMountReadSchema,
  /** `null` with no panels. */
  size: designSizeSchema.nullable(),
  /** Its house as it was last pictured. The address works for some minutes: keep a copy, not the address. */
  picture: z.object({ url: z.string().url(), googleMap: z.boolean() }).nullable(),
  /** The one that the company puts first for the customer. */
  recommended: z.boolean(),
  /** Who was asked last to sign it. */
  signAsked: signAskReadSchema.nullable(),
  updatedAt: z.string().datetime(),
};

/** What both the deal and the proposal say of a proposal. */
export const proposalShape = {
  id: uuidSchema,
  /** `null` until its first version is made. */
  number: z.string().nullable(),
  standing: extensibleEnum(PROPOSAL_STANDINGS),
  /** A newer version that was made and not sent yet; `null`: none waits. */
  newerVersion: versionNumber.nullable(),
  updatedAt: z.string().datetime(),
};
