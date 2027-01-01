import { BILLING_CAPABILITIES, BILLING_PHASES, ENTITLEMENT_KEYS } from '@raylinea/domain';
import { z } from 'zod';
import { extensibleEnum } from './common';

/**
 * Canonical error contract (apps/api/CLAUDE.md): every non-2xx body is
 * `{ error: { code, message, details?, requestId } }`.
 * `code` is UPPER_SNAKE from a per-contract enum — never free text.
 * `message` is human-safe — never stack traces or SQL.
 */

/** Platform-wide base codes; feature contracts extend with their own enums. */
export const baseErrorCodes = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  /**
   * The request carried NO credential of any kind — no bearer, no token cookie, no session
   * cookie. Distinct from `UNAUTHENTICATED`, which means one was carried and did not work.
   *
   * The difference is the CLIENT's, not the server's: on a plain `UNAUTHENTICATED` the transport
   * spends one refresh, which is how a restarted phone with a lapsed token comes back signed in;
   * on this code there is nothing to refresh WITH, so it spends nothing. Without the distinction
   * every signed-out page load posted a refresh that could not succeed.
   */
  'NO_CREDENTIAL',
  'FORBIDDEN',
  'ENTITLEMENT_BLOCKED',
  'NOT_FOUND',
  'CONFLICT',
  'DOMAIN_RULE_VIOLATION',
  'PAYLOAD_TOO_LARGE',
  'RATE_LIMITED',
  'INTERNAL',
] as const;

export const baseErrorCodeSchema = z.enum(baseErrorCodes);

/**
 * A retry key that already made a record for a DIFFERENT request — another body, another person.
 * Nothing is written. Answered as 422 beside the route's own 422 codes, in an
 * `extensibleEnum` set: the create routes GAINED this code, and a closed set that grows is a
 * breaking change to every client built before it (oasdiff in CI) — so a reader keeps a fallback,
 * as the 401 set's readers do. Only a send that carries a key can meet it.
 */
export const IDEMPOTENCY_KEY_REUSED = 'IDEMPOTENCY_KEY_REUSED' as const;
export type BaseErrorCode = z.infer<typeof baseErrorCodeSchema>;

export const errorDetailSchema = z.object({
  path: z.string(),
  issue: z.string(),
});
export type ErrorDetail = z.infer<typeof errorDetailSchema>;

/**
 * A single BASE code for a route's envelope, checked against the platform list — a typo does not
 * compile. A route-specific code has no list to check against and stays a `z.literal`.
 * Usage: `errorEnvelope(baseError('NOT_FOUND'))`.
 */
export const baseError = <C extends BaseErrorCode>(code: C) => z.literal(code);

/**
 * Build the envelope for a route's declared code union.
 * Usage: `errorEnvelope(z.enum(['NOT_FOUND', 'LEAD_ALREADY_WON']))` for a list,
 * `errorEnvelope(baseError('NOT_FOUND'))` for one base code.
 */
export function errorEnvelope<C extends z.ZodTypeAny>(code: C) {
  return z.object({
    error: z.object({
      code,
      message: z.string(),
      details: z.array(errorDetailSchema).optional(),
      requestId: z.string(),
    }),
  });
}

/**
 * A create's 422 when it raises nothing of its own: the retry key already made a record for a
 * different request. Extensible, as the create routes' 422 sets are.
 */
export const keyReusedEnvelope = errorEnvelope(extensibleEnum([IDEMPOTENCY_KEY_REUSED]));

/**
 * The envelope of a refusal that carries what it was refused over — the record a number already
 * belongs to, the owner who won a race — so the screen answers in one round trip instead of asking
 * again. `facts` is the refusal's own shape; everything else is the canonical envelope.
 */
export function errorEnvelopeWithFacts<C extends z.ZodTypeAny, F extends z.ZodTypeAny>(
  code: C,
  facts: F,
) {
  return z.object({
    error: z.object({
      code,
      message: z.string(),
      details: z.array(errorDetailSchema).optional(),
      requestId: z.string(),
      facts,
    }),
  });
}

/** The generic envelope (any base code) — used by the global exception filter. */
export const genericErrorSchema = errorEnvelope(baseErrorCodeSchema);
export type ErrorEnvelope = z.infer<typeof genericErrorSchema>;

/**
 * Envelope with the code left open. Clients that only need the human-safe `message` parse
 * with this instead of re-declaring `{ error: { message } }` locally — route-specific
 * codes (ALREADY_ONBOARDED, LAST_OWNER…) are not in the base union and would fail
 * `genericErrorSchema`. The envelope SHAPE stays defined exactly once, here.
 */
export const openErrorEnvelopeSchema = errorEnvelope(z.string());

/**
 * What a refused mutation was refused for: the matrix row it belongs to, and
 * either the billing phase that pauses it — with the moment a `past_due` company halts, the one
 * dated fact that phase owns — or the full cap and the moment its cycle resets, if one does. What paused and
 * what still works are NOT carried: a reader derives both from the phase with `pauseNoticeOf`, so
 * the words cannot drift from the gate.
 */
/**
 * Values no api sends any more, kept on the wire. The breaking-change judge (oasdiff 1.31) cannot
 * match the union's unnamed members, so a value taken out of one reads as a NEW member on every
 * route that declares the 403, and a reader loses nothing by accepting a value it never gets.
 */
const RETIRED_ON_THE_WIRE = ['ai_roof_detections'] as const;

export const entitlementBlockedSchema = z.discriminatedUnion('reason', [
  z.object({
    reason: z.literal('billing_state'),
    capability: z.enum([...BILLING_CAPABILITIES, ...RETIRED_ON_THE_WIRE]),
    phase: z.enum(BILLING_PHASES),
    haltsAt: z.string().datetime().nullable(),
  }),
  z.object({
    reason: z.literal('cap'),
    capability: z.enum([...BILLING_CAPABILITIES, ...RETIRED_ON_THE_WIRE]),
    key: z.enum([...ENTITLEMENT_KEYS, ...RETIRED_ON_THE_WIRE]),
    /** `null` for a ceiling no cycle resets — design kW, storage — which only an upgrade lifts. */
    resetsAt: z.string().datetime().nullable(),
    /** How much of the cap is used, and the cap itself — "40 of 40" — where the refusal counts them. */
    used: z.number().int().nonnegative().optional(),
    limit: z.number().int().nonnegative().optional(),
  }),
]);
export type EntitlementBlocked = z.infer<typeof entitlementBlockedSchema>;

/** The refusal of a paused mutation: 403 `ENTITLEMENT_BLOCKED`, carrying what blocked it. */
export const entitlementBlockedEnvelope = z.object({
  error: z.object({
    code: z.literal('ENTITLEMENT_BLOCKED'),
    message: z.string(),
    requestId: z.string(),
    blocked: entitlementBlockedSchema,
  }),
});

/**
 * The 403 every route answers: the guard's `FORBIDDEN`, or the billing gate's typed refusal. A
 * route whose own 403 replaces the shared one names this too when its matrix row can pause.
 */
const forbiddenEnvelope = errorEnvelope(baseError('FORBIDDEN'));

/**
 * An interface, not an inferred type, because every route carries this 403: written out in full on
 * each of them, the root router's type grows past what the compiler will serialize.
 */
export interface ForbiddenOrBlockedEnvelope
  extends z.ZodUnion<[typeof forbiddenEnvelope, typeof entitlementBlockedEnvelope]> {}

export const forbiddenOrBlockedEnvelope: ForbiddenOrBlockedEnvelope = z.union([
  forbiddenEnvelope,
  entitlementBlockedEnvelope,
]);

/**
 * What the api's shared edges send on every route, whatever the route declares itself: the request
 * check's 400, the guards' 403 (`FORBIDDEN`, or the billing gate's `ENTITLEMENT_BLOCKED`) and the
 * opaque 500. Mounted once, as `commonResponses` on the root
 * contract, so the spec and the typed client carry them on every operation; a route's own entry for
 * the same status wins, so a 403 it declares must still name `FORBIDDEN` for the guard's refusal,
 * and the blocked envelope too when its billing row can pause.
 */
export const sharedRefusals = {
  400: errorEnvelope(baseError('VALIDATION_FAILED')),
  403: forbiddenOrBlockedEnvelope,
  500: errorEnvelope(baseError('INTERNAL')),
} as const;

/** Every route answers in the declared statuses only, and carries the shared 400, 403 and 500. */
export const ROOT_OPTIONS = { strictStatusCodes: true, commonResponses: sharedRefusals } as const;

/**
 * HTTP mapping (apps/api/CLAUDE.md — binding):
 * 400 VALIDATION_FAILED · 401 UNAUTHENTICATED / NO_CREDENTIAL · 403 FORBIDDEN / ENTITLEMENT_BLOCKED ·
 * 404 NOT_FOUND (not-found-or-not-yours — never reveal existence across tenants) ·
 * 409 CONFLICT (version/optimistic-concurrency) · 422 DOMAIN_RULE_VIOLATION ·
 * 413 PAYLOAD_TOO_LARGE · 429 RATE_LIMITED · 5xx INTERNAL (opaque).
 */
/**
 * The status each base code answers with. NOT exported, and that is what holds it.
 *
 * Several codes share a status — 401 is both `UNAUTHENTICATED` and `NO_CREDENTIAL`, 403 both
 * `FORBIDDEN` and `ENTITLEMENT_BLOCKED` — so a REVERSE scan of this map returns whichever was
 * declared first, and re-ordering it silently changes what every framework exception says. It
 * did: `NO_CREDENTIAL` added above `UNAUTHENTICATED` turned every ordinary 401 in the api into
 * "you sent nothing", and only a real request showed it. Unexported, there is nothing to scan —
 * `httpStatusFor` answers the forward question and `genericErrorCodeByStatus` the reverse one,
 * each explicitly. Biome has no syntax-level rule, so this is held by a TYPE rather than a lint.
 */
const HTTP_STATUS_BY_CODE: Record<BaseErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  NO_CREDENTIAL: 401,
  FORBIDDEN: 403,
  ENTITLEMENT_BLOCKED: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  DOMAIN_RULE_VIOLATION: 422,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

/** The status a code answers with. A function, so no caller can scan the map behind it. */
export function httpStatusFor(code: BaseErrorCode): number {
  return HTTP_STATUS_BY_CODE[code];
}

/**
 * The 401 envelope EVERY guarded route declares. One declaration, so a new authentication code
 * is one edit here rather than one per route, and the eight routes cannot drift apart.
 *
 * EXTENSIBLE, deliberately. A closed set would make every future authentication code a breaking
 * change: a client built before it — an installer's phone in the field above all — validates the
 * response and refuses the whole reply, so the app never sees the error at all. The known codes
 * still travel as `x-extensible-enum` for readers and for the breaking-change judge (oasdiff in
 * CI), and a reader keeps a fallback for a code it does not know.
 *
 * The two codes differ for the CLIENT, not the person: both read "sign in", but a credential
 * that did not work is worth one refresh — a restarted phone with a lapsed token comes back
 * signed in that way — and no credential at all is worth none.
 */
export const AUTHENTICATION_CODES = ['UNAUTHENTICATED', 'NO_CREDENTIAL'] as const;
export const unauthenticatedEnvelope = errorEnvelope(extensibleEnum(AUTHENTICATION_CODES));

/**
 * Which code a plain framework exception becomes, per status.
 *
 * EXPLICIT, and that is the whole point. Several codes share a status — 401 is both
 * `UNAUTHENTICATED` and `NO_CREDENTIAL`, 403 both `FORBIDDEN` and `ENTITLEMENT_BLOCKED` — so a
 * reverse `find` over `HTTP_STATUS_BY_CODE` answers with whichever happens to be declared
 * FIRST, and re-ordering that map then silently changes what every 401 in the API says. It did:
 * adding `NO_CREDENTIAL` above `UNAUTHENTICATED` turned every ordinary refusal into
 * "you sent nothing", and only a real request showed it.
 *
 * The others are reachable ONLY through `ContractException`, deliberately, at a throw site that
 * knows which it means. A code missing here is one no framework exception can produce.
 */
export const genericErrorCodeByStatus: Record<number, BaseErrorCode> = {
  400: 'VALIDATION_FAILED',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'DOMAIN_RULE_VIOLATION',
  429: 'RATE_LIMITED',
  500: 'INTERNAL',
};
