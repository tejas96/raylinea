import { TEXT_WAYS } from '@raylinea/domain';
import { z } from 'zod';
import { paginationQuerySchema } from './common';

/** What every list of records takes: a page, a search, an order and filters by column. */

const SEARCH_MAX = 100;
const FILTERS_TEXT_MAX = 4_000;
const FILTERS_MAX = 20;
const FILTER_VALUES_MAX = 100;

/** The ways to filter one column. */
export const FILTER_WAYS = [
  'contains',
  'equals',
  'startsWith',
  'anyOf',
  'empty',
  'filled',
  'between',
] as const;

const filterValueSchema = z.string().max(SEARCH_MAX);

/** `between` takes its two ends, either of which may be left open as `null`; both belong to it. */
export const columnFilterSchema = z.discriminatedUnion('is', [
  z.object({
    field: z.string(),
    is: z.enum(TEXT_WAYS),
    value: filterValueSchema,
  }),
  z.object({
    field: z.string(),
    is: z.literal('anyOf'),
    values: z.array(filterValueSchema).min(1).max(FILTER_VALUES_MAX),
  }),
  z.object({ field: z.string(), is: z.enum(['empty', 'filled']) }),
  z.object({
    field: z.string(),
    is: z.literal('between'),
    from: filterValueSchema.nullable(),
    to: filterValueSchema.nullable(),
  }),
]);
export type ColumnFilter = z.infer<typeof columnFilterSchema>;
export const columnFiltersSchema = z.array(columnFilterSchema).max(FILTERS_MAX);

/**
 * The query of a list. `filters` is a `ColumnFilter[]` as JSON text, because an address holds only text;
 * `filtersText` in `packages/data` writes it, and the api's `listClauses` reads it. `columns` are the
 * names a list may be ordered by.
 */
export function listQuerySchema<const C extends readonly [string, ...string[]]>(columns: C) {
  return paginationQuerySchema.extend({
    search: z.string().trim().max(SEARCH_MAX).optional(),
    sort: z.enum(columns).optional(),
    direction: z.enum(['asc', 'desc']).optional(),
    filters: z.string().max(FILTERS_TEXT_MAX).optional(),
  });
}

export interface ListQuery {
  readonly limit: number;
  readonly page: number;
  readonly search?: string;
  readonly sort?: string;
  readonly direction?: 'asc' | 'desc';
  readonly filters?: string;
}
