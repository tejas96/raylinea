import { extendZodWithOpenApi } from '@anatine/zod-openapi';
import {
  AMOUNT_WHOLE_DIGITS_MAX,
  HEX_COLOUR,
  LOGIN_PROVIDERS,
  MEASUREMENT_SYSTEMS,
  MEMBERSHIP_STATUSES,
  OTP_CHANNELS,
  PLATFORM_KINDS,
  PROVENANCE_STANDINGS,
  PROVENANCE_TIERS,
  ROLE_PRESETS,
  SUBJECT_KINDS,
  TENANT_SEGMENTS,
} from '@raylinea/domain';
import { z } from 'zod';

/** Shared conventions every feature contract builds on. */

// Lets a schema carry OpenAPI metadata the emitter writes through — `extensibleEnum` below is the
// one caller. Run once, here, because every contract file imports this module first.
extendZodWithOpenApi(z);

export const uuidSchema = z.string().uuid();

/** A name a person types, and one line of their words. */
export const labelSchema = z.string().trim().min(1).max(120);
export const lineSchema = z.string().trim().min(1).max(200);

/** `#RRGGBB` or `#RGB` — the same pattern the derivation accepts. */
export const hexColourSchema = z.string().regex(HEX_COLOUR, 'a colour is #RRGGBB');

/**
 * The largest request body the api reads, in bytes: a larger one answers `PAYLOAD_TOO_LARGE`. A
 * body that grows with what a person makes (a design's document) is capped so it stays under it.
 */
export const REQUEST_BODY_MAX_BYTES = 2 * 1_048_576;

/**
 * The mark (`metadata`) of a route whose body grows with what a person makes, or with the size of the
 * site: a big design, or a height map of some MB that its source needs seconds for, takes far longer on a
 * slow phone line than any other request, so the client waits longer before it gives up.
 */
export const GROWING_BODY = { body: 'grows' } as const;
export const bodyGrows = (route: { readonly metadata?: unknown }): boolean =>
  (route.metadata as Partial<typeof GROWING_BODY> | undefined)?.body === GROWING_BODY.body;

/**
 * The retry key every create route carries: the same key sent again answers with the
 * record the first send made, never a second one. OPTIONAL, because an app in the field sends
 * none until it updates, and a request without one is applied exactly as before.
 * `tests/create-retry-key.test.ts` fails for a route that answers 201 without it.
 */
export const IDEMPOTENCY_KEY_HEADER = 'idempotency-key' as const;
export const createHeadersSchema = z.object({ [IDEMPOTENCY_KEY_HEADER]: uuidSchema.optional() });
export type CreateHeaders = z.infer<typeof createHeadersSchema>;

/**
 * A vocabulary that GROWS with the slices (Law 9) — the audit events, later the notification
 * types — as a RESPONSE carries it. A closed `z.enum` here would make every module's new value a
 * breaking change: a client built before it, a mobile app in the field above all, validates the
 * response and refuses the whole list. So the wire accepts every known value AND any value a
 * newer server has learned, and the known list travels as `x-extensible-enum` for readers and
 * for the breaking-change judge (oasdiff in CI). The closed `z.enum` still exists beside it for
 * every WRITE and for the pgEnum mirror (invariant `enum-parity`) — but a write that sends back what
 * it read (the price book's publish) takes any string, the set the api takes now as its spec
 * `enum`, and the api refuses anything else; a consumer rendering one of
 * these keeps a fallback for a value it does not know, never a `Record` that must be total. A
 * FIXED set — the twelve presets, a membership's status — stays a closed enum: growing one IS a
 * product release.
 */
export function extensibleEnum<const K extends readonly [string, ...string[]]>(
  known: K,
): z.ZodType<K[number] | (string & {})> {
  return z.string().openapi({ 'x-extensible-enum': [...known] });
}

/**
 * When the person did it, by their device's clock — shown and audited, never what orders a
 * timeline: the server's apply order does.
 */
export const capturedAtSchema = z.string().datetime();

/** A short-lived signed address of a stored file, which saves it under its own name. */
export const fileDownloadSchema = z.object({
  url: z.string().url(),
  expiresAt: z.string().datetime(),
});
export type FileDownload = z.infer<typeof fileDownloadSchema>;
/** No file system takes a longer one. */
const FILE_NAME_MAX = 255;
/** What a file is saved as on a device, its ending with it: a name, never a path. */
export const fileNameSchema = z
  .string()
  .min(1)
  .max(FILE_NAME_MAX)
  .regex(/^[^/\\]+$/);
/** A file made on the first ask and kept from then on; `null` while it is made. */
export const madeFileSchema = z.object({ download: fileDownloadSchema.nullable() });
export type MadeFile = z.infer<typeof madeFileSchema>;

/** A member as a record names them — an owner, an assignee, an author, an actor. */
export const memberRefSchema = z.object({ userId: uuidSchema, name: z.string() });
export type MemberRef = z.infer<typeof memberRefSchema>;

/** A point on the ground, decimal degrees, WGS 84. */
export const geoPointSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export type GeoPoint = z.infer<typeof geoPointSchema>;

/** A site's region and district, as the market pack names them. */
export const areaRefSchema = z.object({
  /** The market pack's region code — `IN-MH`. */
  area: z.string().min(1).max(12),
  district: z.string().min(1).max(120).nullable(),
});
export type AreaRefWire = z.infer<typeof areaRefSchema>;

/** E.164 — the only phone shape stored or transported (the identity spine). */
export const phoneE164Schema = z
  .string()
  .regex(/^\+[1-9]\d{6,14}$/, 'must be E.164, e.g. +919876543210');

/**
 * Money travels as a decimal STRING scaled to the currency's minor unit (INR: exactly 2
 * fraction digits; numeric(14,3) in the DB) — never a float. A money-bearing payload
 * carries ONE document-level currencyCode; the route's object schema refines the scale
 * against it. Rendering uses formatMoney(amount, currency, locale) exclusively — market
 * grouping per currency (lakh/crore for INR).
 */
export const amountSchema = z
  .string()
  .regex(
    new RegExp(`^-?\\d{1,${AMOUNT_WHOLE_DIGITS_MAX}}(\\.\\d{1,3})?$`),
    'amount as decimal string scaled to the currency minor unit',
  );

/** An amount never below zero — a price, a monthly bill. Zero is an amount; a negative one is not. */
export const nonNegativeAmountSchema = amountSchema.refine(
  (amount) => !amount.startsWith('-'),
  'never below zero',
);

/** ISO 4217 — the tenant's one currency, server-assigned from its market's pack. */
export const currencyCodeSchema = z.string().length(3);

/** Percentages: numeric(5,2) as string, 0.00–100.00. */
export const percentSchema = z
  .string()
  .regex(/^\d{1,3}\.\d{2}$/)
  .refine((v) => Number(v) <= 100, 'percent ≤ 100.00');

/**
 * Provenance tier — product law: every user-visible number carries one. `PROVENANCE_TIERS`
 * in domain, derived here, so the format layer that must carry a tier and the surfaces that render
 * one read one list.
 */
export const provenanceTierSchema = z.enum(PROVENANCE_TIERS);
export type ProvenanceTier = z.infer<typeof provenanceTierSchema>;

/**
 * How far a figure can be relied on as FINAL — the second axis, orthogonal to the tier.
 * `PROVENANCE_STANDINGS` in domain, derived here; the design system reads this type rather than
 * declaring its own list beside it.
 */
export const provenanceStandingSchema = z.enum(PROVENANCE_STANDINGS);
export type ProvenanceStanding = z.infer<typeof provenanceStandingSchema>;

/** Per-USER measurement preference — `MEASUREMENT_SYSTEMS` in domain, derived here, mirrored as a pgEnum (invariant `enum-parity`). */
export const measurementSystemSchema = z.enum(MEASUREMENT_SYSTEMS);
export type MeasurementSystem = z.infer<typeof measurementSystemSchema>;

/**
 * The TWELVE preset roles. They supersede the retired six-value set, which must
 * not be restored.
 *
 * Built from `ROLE_PRESETS` in `@raylinea/domain`, never restated: domain is the bottom
 * layer, so the list is written once and this enum is derived. `z.enum` needs a non-empty
 * literal tuple, which the `as const` tuple already is.
 *
 * OR across held roles; widest visibility wins, per domain. Both live
 * in `@raylinea/domain/authz` — they are policy, not wire shape.
 */
export const rolePresetSchema = z.enum(ROLE_PRESETS);
export type RolePreset = z.infer<typeof rolePresetSchema>;

/**
 * The presets a person holds — at least one, always: a person with no role signs in and
 * sees nothing, so the invite, the role-set write and the session projection all refuse the
 * empty set through this ONE schema. Ending access is a deactivation, never an empty set.
 */
export const roleSetSchema = z.array(rolePresetSchema).min(1);
export type RoleSet = z.infer<typeof roleSetSchema>;

/** What an EPC sells — `TENANT_SEGMENTS` in domain, derived here, mirrored as a pgEnum (invariant `enum-parity`). */
export const tenantSegmentSchema = z.enum(TENANT_SEGMENTS);
export type TenantSegment = z.infer<typeof tenantSegmentSchema>;

/** A person's state inside ONE company — on the membership, never on the account. */
export const membershipStatusSchema = z.enum(MEMBERSHIP_STATUSES);
export type MembershipStatus = z.infer<typeof membershipStatusSchema>;

/** Which platform a session was opened on; the lifetime rules differ. */
export const platformKindSchema = z.enum(PLATFORM_KINDS);
export type PlatformKind = z.infer<typeof platformKindSchema>;

/**
 * What a record points AT — the kind half of the suite's ONE polymorphic pointer.
 * The audit entry and the notification read this same union, so a subject named on one
 * wire cannot be a subject the other has never heard of. Mirrored as a pgEnum (invariant
 * `enum-parity`).
 */
export const subjectKindSchema = z.enum(SUBJECT_KINDS);
export type SubjectKind = z.infer<typeof subjectKindSchema>;

/** A sign-in provider beside the phone — `LOGIN_PROVIDERS` in domain; mirrored as a pgEnum (invariant `enum-parity`). */
export const loginProviderSchema = z.enum(LOGIN_PROVIDERS);
export type LoginProvider = z.infer<typeof loginProviderSchema>;

/** How a code is delivered: SMS, or the user-initiated voice call. */
export const otpChannelSchema = z.enum(OTP_CHANNELS);
export type OtpChannel = z.infer<typeof otpChannelSchema>;

/**
 * The customer-journey pipeline status shared by leads, proposals and projects, and by
 * every surface that renders one (StatusChip on both platforms, list filters, reports).
 * Lives here — not in a UI package — because this is the only definition — one definition per fact; the
 * owning module's migration adds the matching pgEnum from THIS list.
 */
export const workflowStatusSchema = z.enum([
  'lead',
  'survey-scheduled',
  'design-in-progress',
  'approved',
  'installing',
  'commissioned',
  'on-hold',
]);
export type WorkflowStatus = z.infer<typeof workflowStatusSchema>;

/**
 * Our request-correlation header. The API assigns one per request before CORS and body
 * parsing (so even a parser 413 carries it) and echoes it on the response; a server render
 * forwards it so one user action has ONE id end to end.
 *
 * Here, not in an app: written in `apps/api` AND `packages/data` separately, a header the two
 * sides spell differently correlates nothing. Owner ruling —
 * contracts is the wire truth, and this is wire, not business truth. It is not in the OpenAPI
 * document: the transport sets it, no route declares it.
 */
export const REQUEST_ID_HEADER = 'x-request-id';

/**
 * Pagination convention: offset-based, tenant-scoped, STABLE order (indexed sort key +
 * id tiebreaker — repository recipe in apps/api/CLAUDE.md). Offset over cursor is a
 * owner decision: per-tenant CRM
 * volumes never hit offset's deep-page cost, and counts / jump-to-page / column sorting
 * are product needs. A hot endpoint may go cursor-based per-route ONLY with an owner ruling.
 */
export const DEFAULT_PAGE_LIMIT = 25;
export const MAX_PAGE_LIMIT = 100;
/**
 * The last page a list serves: past it the row offset outgrows what the database counts in, an
 * opaque 500. A million rows at the largest page is far beyond any list a person pages through.
 */
const MAX_PAGE = 10_000;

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

/** A yes or no in a query string: `true` or `false`, read as a boolean. */
export const queryFlagSchema = z.enum(['true', 'false']).transform((flag) => flag === 'true');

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
 * routes. The rule outlives the auth teardown; it constrains every module still to come.
 *
 * The token's claims are `sessionClaimsSchema` in `session.ts`, beside the projection the
 * guard resolves them into; the tenant claim inside them IS `membershipSchema`.
 */
