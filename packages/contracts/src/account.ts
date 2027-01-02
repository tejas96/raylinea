import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { uuidSchema } from './common';
import { changeRefusals, recordRefusals, refusal, signedInRefusals } from './error';

const c = initContract();

const NAME_MAX = 40;
const VALUE_MAX = 260;

/** Values by the names of the market's account form: `holder`, `iban`. */
const accountFieldsSchema = z.record(z.string().max(NAME_MAX), z.string().trim().max(VALUE_MAX));

/** A bank account on which the company is paid. */
export const accountSchema = z.object({
  id: uuidSchema,
  /** The hidden ones by their last four signs. */
  fields: accountFieldsSchema,
  /** The same whole, for who may change them; else `null`. */
  whole: accountFieldsSchema.nullable(),
  isOnInvoices: z.boolean(),
  version: z.number().int(),
  updatedAt: z.string().datetime(),
  updatedByName: z.string().nullable(),
});
export type CompanyAccount = z.infer<typeof accountSchema>;

const one = z.object({ id: uuidSchema });

/** Where the company is paid. Exactly one account stands on its invoices, and each change tells the owners. */
export const accountRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      summary: 'The bank accounts of the company',
      responses: { 200: z.object({ items: z.array(accountSchema) }), ...signedInRefusals },
    },
    add: {
      method: 'POST',
      path: '',
      body: z.object({ fields: accountFieldsSchema }),
      summary: 'Add an account; the first one stands on invoices, and the same one is there once',
      responses: { 201: accountSchema, ...signedInRefusals, 422: refusal('TOO_MANY') },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: one,
      body: z.object({ version: z.number().int(), fields: accountFieldsSchema }),
      summary: 'Change the fields that are sent',
      responses: { 200: accountSchema, ...changeRefusals },
    },
    putOnInvoices: {
      method: 'PUT',
      path: '/:id/on-invoices',
      pathParams: one,
      body: c.noBody(),
      summary: 'Print this account on invoices from now on, and no other',
      responses: { 200: accountSchema, ...recordRefusals },
    },
    remove: {
      method: 'DELETE',
      path: '/:id',
      pathParams: one,
      body: c.noBody(),
      summary: 'Take an account away; the one on invoices only when it is the last',
      responses: { 204: c.noBody(), ...recordRefusals, 422: refusal('ACCOUNT_ON_INVOICES') },
    },
  },
  { pathPrefix: '/company/accounts' },
);
