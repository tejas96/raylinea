import { extendZodWithOpenApi } from '@anatine/zod-openapi';
import { z } from 'zod';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from './page-size';

/** Shared conventions every feature contract builds on. */

// Lets a schema carry OpenAPI metadata the emitter writes through — `extensibleEnum` below is the
// one caller. Run once, here, because every contract file imports this module first.
extendZodWithOpenApi(z);

export const uuidSchema = z.string().uuid();

/** The largest request body the api reads, in bytes: a larger one answers `PAYLOAD_TOO_LARGE`. */
export const REQUEST_BODY_MAX_BYTES = 2 * 1_048_576;

/**
 * The retry key every create route carries: the same key sent again answers with the
 * record the first send made, never a second one. OPTIONAL: a request without one is applied as it
 * is.
 */
export const IDEMPOTENCY_KEY_HEADER = 'idempotency-key' as const;
export const createHeadersSchema = z.object({ [IDEMPOTENCY_KEY_HEADER]: uuidSchema.optional() });
export type CreateHeaders = z.infer<typeof createHeadersSchema>;

/**
 * A vocabulary that GROWS with the modules, as a RESPONSE carries it. A closed `z.enum` here would
 * make every module's new value a breaking change: a client built before it validates the response
 * and refuses the whole list. So the wire accepts every known value AND any value a
 * newer server has learned, and the known list travels as `x-extensible-enum` for readers and
 * for the breaking-change judge (oasdiff in CI). The closed `z.enum` still exists beside it for
 * every WRITE and for the pgEnum mirror (invariant `enum-parity`) — but a write that sends back what
 * it read takes any string, the set the api takes now as its spec `enum`, and the api refuses
 * anything else; a consumer rendering one of these keeps a fallback for a value it does not know,
 * never a `Record` that must be total. A
 * FIXED set stays a closed enum: growing one IS a product release.
 */
export function extensibleEnum<const K extends readonly [string, ...string[]]>(
  known: K,
): z.ZodType<K[number] | (string & {})> {
  return z.string().openapi({ 'x-extensible-enum': [...known] });
}

/** E.164 — the only phone shape stored or transported. */
export const phoneE164Schema = z.string().regex(/^\+[1-9]\d{6,14}$/, 'must be E.164');

const ISO_DAY = /^(19|20|21)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** `Date` rolls the 31st of February over into March. Anything that is no day at all is no day here too. */
function isInCalendar(day: string): boolean {
  const at = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().startsWith(day);
}

/** A day as `2027-03-31`, and one that the calendar has. */
export const daySchema = z.string().regex(ISO_DAY).refine(isInCalendar, {
  message: 'There is no such day.',
});

/** ISO 4217 — the tenant's one currency, server-assigned from its market's pack. */
export const currencyCodeSchema = z.string().length(3);

/** An amount in the currency's smallest unit: "1250000" is 12,500.00. A `currencyCode` stands beside it. */
export const amountSchema = z.string().regex(/^(0|[1-9]\d{0,14})$/);

/** `HH:MM` on the company's clock. */
export const clockTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/**
 * Our request-correlation header. The API assigns one per request before CORS and body
 * parsing (so even a parser 413 carries it) and echoes it on the response; a server render
 * forwards it so one user action has ONE id end to end.
 *
 * Here, not in an app: written in `apps/api` AND `packages/data` separately, a header the two
 * sides spell differently correlates nothing:
 * contracts is the wire truth, and this is wire, not business truth. It is not in the OpenAPI
 * document: the transport sets it, no route declares it.
 */
export const REQUEST_ID_HEADER = 'x-request-id';

/**
 * The last page a list serves: past it the row offset outgrows what the database counts in, an
 * opaque 500. A million rows at the largest page is far beyond any list a person pages through.
 */
const MAX_PAGE = 10_000;

/**
 * Pagination convention: offset-based, tenant-scoped, STABLE order (indexed sort key +
 * id tiebreaker — repository recipe in apps/api/CLAUDE.md). Offset over cursor, because per-tenant
 * volumes never hit offset's deep-page cost, and counts / jump-to-page / column sorting
 * are product needs.
 */
export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
  page: z.coerce
    .number()
    .int()
    .min(1)
    // No screen ever asked for a page past this (each pages one "next" at a time), so refusing
    // it breaks no reader; a refine keeps the emitted spec's shape for the clients already out.
    .refine((page) => page <= MAX_PAGE, { message: `At most page ${MAX_PAGE}.` })
    .default(1),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function paginated<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    items: z.array(item),
    /** Rows matching the SAME filters — `page × limit < totalCount` derives hasNextPage. */
    totalCount: z.number().int().nonnegative(),
  });
}

/** Wire shape of `paginated()` — keep the two in step (one fact, two artefacts). */
export type Paginated<T> = { items: T[]; totalCount: number };

/**
 * Tenancy convention: tenant_id NEVER travels in request bodies or params — it comes from
 * the verified session claim on the request context (guard → repository filter → RLS
 * backstop). Contracts therefore never declare a tenantId input field on tenant-scoped
 * routes. It constrains every module still to come.
 */
