import {
  CATALOG_SORTS,
  CATALOG_SOURCES,
  COMPONENT_KINDS,
  PANEL_TECHNOLOGIES,
} from '@raylinea/domain';
import { z } from 'zod';
import { paginationQuerySchema, queryFlagSchema } from './common';

/**
 * The catalog list's query: what the picker and Catalog settings
 * narrow and order the resolved list by, and the two vocabularies it narrows by. Split from
 * `catalog.ts` by subarea; `catalog.ts` re-exports each.
 */

/** What a catalog item is. */
export const componentKindSchema = z.enum(COMPONENT_KINDS);
export type ComponentKind = z.infer<typeof componentKindSchema>;

/** Which tier supplied a resolved value. */
export const catalogSourceSchema = z.enum(CATALOG_SOURCES);
export const catalogItemSourceSchema = catalogSourceSchema.extract(['platform_item', 'own_item']);

/** The list's orders; `preferred` is the default. */
export const catalogSortSchema = z.enum(CATALOG_SORTS);

/** A comma list of a vocabulary's members; the pattern admits only them, so every part parses. */
const listOf = <const Members extends readonly [string, ...string[]]>(members: Members) => {
  const member = z.enum(members);
  const any = `(${members.join('|')})`;
  return z
    .string()
    .regex(new RegExp(`^${any}(,${any})*$`))
    .transform((list) =>
      [...new Set(list.split(','))].flatMap((part) => {
        const read = member.safeParse(part);
        return read.success ? [read.data] : [];
      }),
    );
};

/** A comma list of scheme keys; which keys there are is the market's. */
const schemeListSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,40}(,[A-Za-z0-9_-]{1,40}){0,9}$/)
  .transform((list) => [...new Set(list.split(','))]);

/**
 * The picker's and Catalog settings' list: `schemes` is a comma list and
 * keeps items holding every one; a watt or technology filter keeps panels only; `archived`
 * lists the archived alone. `kinds` keeps any kind listed and wins over `kind`, as `technologies`
 * does over `technology`; `schemesFirst` drops nothing and lists the items holding every one of its
 * schemes before the others, each part in the list's own order; `includeHidden`
 * keeps the items a tenant hid from its pickers, which only Catalog settings lists; `changed` keeps
 * only what the tenant changed — its own SKUs, and platform items its override sets something on.
 */
export const catalogItemsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(100).optional(),
  source: catalogItemSourceSchema.optional(),
  kind: componentKindSchema.optional(),
  kinds: listOf(COMPONENT_KINDS).optional(),
  includeHidden: queryFlagSchema.optional(),
  changed: queryFlagSchema.optional(),
  sort: catalogSortSchema.optional(),
  wattMin: z.coerce.number().positive().optional(),
  wattMax: z.coerce.number().positive().optional(),
  technology: z.enum(PANEL_TECHNOLOGIES).optional(),
  technologies: listOf(PANEL_TECHNOLOGIES).optional(),
  schemes: schemeListSchema.optional(),
  schemesFirst: schemeListSchema.optional(),
  preferred: queryFlagSchema.optional(),
  archived: queryFlagSchema.optional(),
});
export type CatalogItemsQuery = z.infer<typeof catalogItemsQuerySchema>;
