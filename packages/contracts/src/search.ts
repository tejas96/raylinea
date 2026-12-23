import { LEAD_SOURCES, PROPOSAL_STANDINGS } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { catalogItemSourceSchema, componentKindSchema } from './catalog-query';
import { extensibleEnum, phoneE164Schema, uuidSchema } from './common';
import { leadLifecycleStateSchema, leadStageSchema } from './crm/vocabulary';
import { unauthenticatedEnvelope } from './error';

const c = initContract();

/*
 * Global search: one read over leads, customers, people
 * and catalog items, each group scoped as its own domain is and never billing-gated. A number
 * normalises and an exact match ranks first, then name and city prefixes. Each later module adds
 * its group as a new property (Law 9).
 */

/** What was typed; `limit` is how many rows each group returns first. */
export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(20).default(5),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;

/** A group: how many records match in all, and the first of them. */
function groupOf<T extends z.ZodTypeAny>(row: T) {
  return z.object({ total: z.number().int().nonnegative(), items: z.array(row) });
}

/** A lead row carries its R9 state — a junk lead is found here and nowhere else. */
export const searchLeadSchema = z.object({
  id: uuidSchema,
  name: z.string().nullable(),
  phoneE164: phoneE164Schema,
  city: z.string().nullable(),
  stage: leadStageSchema,
  state: leadLifecycleStateSchema.nullable(),
  source: extensibleEnum(LEAD_SOURCES),
  ownerName: z.string().nullable(),
});

export const searchCustomerSchema = z.object({
  id: uuidSchema,
  name: z.string().nullable(),
  phoneE164: phoneE164Schema,
  city: z.string().nullable(),
});

/** A team member, by name only — the roster's phones are not every searcher's to read. */
export const searchPersonSchema = z.object({ userId: uuidSchema, name: z.string() });

export const searchCatalogItemSchema = z.object({
  id: uuidSchema,
  source: catalogItemSourceSchema,
  kind: componentKindSchema,
  brand: z.string(),
  model: z.string(),
});

/**
 * A proposal: found by its number, its customer's name or city, and by the words people
 * still type for a priced offer — an alias of the query only, never a word the product shows.
 */
export const searchProposalSchema = z.object({
  id: uuidSchema,
  /** `null` while it is a draft never generated. */
  number: z.string().nullable(),
  customerName: z.string().nullable(),
  city: z.string().nullable(),
  standing: extensibleEnum(PROPOSAL_STANDINGS),
});

export const searchResultsSchema = z.object({
  leads: groupOf(searchLeadSchema),
  customers: groupOf(searchCustomerSchema),
  people: groupOf(searchPersonSchema),
  catalog: groupOf(searchCatalogItemSchema),
  /** Absent on an api built before proposals. */
  proposals: groupOf(searchProposalSchema).optional(),
});
export type SearchResults = z.infer<typeof searchResultsSchema>;

export const searchContract = c.router({
  search: {
    method: 'GET',
    path: '/search',
    query: searchQuerySchema,
    summary:
      'Find any lead, customer, proposal, team member or catalog item by name, number or city — only what the searcher may open, in every billing state',
    responses: { 200: searchResultsSchema, 401: unauthenticatedEnvelope },
  },
});
