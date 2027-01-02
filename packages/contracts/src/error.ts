import { z } from 'zod';
import { extensibleEnum } from './common';

/**
 * Canonical error contract: every non-2xx body is
 * `{ error: { code, message, details?, requestId } }`.
 * `code` is UPPER_SNAKE from a per-contract enum — never free text.
 * `message` is human-safe — never stack traces or SQL.
 */

/** Platform-wide base codes; feature contracts extend with their own enums. */
export const baseErrorCodes = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'FORBIDDEN',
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
 * Nothing is written. Answered as 422 beside the route's own 422 codes, in an `extensibleEnum` set,
 * so a reader keeps a fallback for a code it does not know. Only a send that carries a key can meet it.
 */
export const IDEMPOTENCY_KEY_REUSED = 'IDEMPOTENCY_KEY_REUSED' as const;
export type BaseErrorCode = z.infer<typeof baseErrorCodeSchema>;

/**
 * The member that the caller shows now. One browser has one session and many windows: when it is not the
 * session's member any more, the api changes nothing and answers 409 with this code.
 */
export const MEMBER_HEADER = 'x-member-id' as const;
export const SEAT_MOVED = 'SEAT_MOVED' as const;

/**
 * On each answer to a signed-in person: a mark of what they may do now. Another one than `Me` named says
 * that their role changed, so the app asks who it shows again.
 */
export const RIGHTS_MARK_HEADER = 'x-rights-mark' as const;

export const errorDetailSchema = z.object({
  path: z.string(),
  issue: z.string(),
});
export type ErrorDetail = z.infer<typeof errorDetailSchema>;

export const errorFactsSchema = z.record(z.union([z.string(), z.number()]));
export type ErrorFacts = z.infer<typeof errorFactsSchema>;

/**
 * A single BASE code for a route's envelope, checked against the platform list — a typo does not
 * compile. A route-specific code has no list to check against and stays a `z.literal`.
 * Usage: `errorEnvelope(baseError('NOT_FOUND'))`.
 */
export const baseError = <C extends BaseErrorCode>(code: C) => z.literal(code);

interface ErrorBody<Code> {
  error: {
    code: Code;
    message: string;
    details?: ErrorDetail[];
    /** What the words of the refusal need: who changed it, how long to wait, which right. */
    facts?: ErrorFacts;
    requestId: string;
  };
}

/** Named, because every route carries several: written out each time, the contract's type is too long to emit. */
export interface ErrorEnvelope<C extends z.ZodType<string>>
  extends z.ZodType<ErrorBody<z.output<C>>, z.ZodTypeDef, ErrorBody<z.input<C>>> {}

/**
 * Build the envelope for a route's declared code union.
 * Usage: `errorEnvelope(z.enum(['NOT_FOUND', 'CONFLICT']))` for a list,
 * `errorEnvelope(baseError('NOT_FOUND'))` for one base code.
 */
export function errorEnvelope<C extends z.ZodType<string>>(code: C): ErrorEnvelope<C>;
export function errorEnvelope(code: z.ZodType<string>): ErrorEnvelope<z.ZodType<string>> {
  return z.object({
    error: z.object({
      code,
      message: z.string(),
      details: z.array(errorDetailSchema).optional(),
      facts: errorFactsSchema.optional(),
      requestId: z.string(),
    }),
  });
}

/**
 * The envelope of a route's own codes for one status. The set may grow: a reader keeps a fallback for a
 * code it does not know. Usage: `409: refusal('CONFLICT', 'LOGIN_TAKEN')`.
 */
export function refusal(...codes: readonly [string, ...string[]]) {
  return errorEnvelope(extensibleEnum(codes));
}

/** What every route behind the door can answer beside its own. */
export const signedInRefusals = { 401: errorEnvelope(baseError('UNAUTHENTICATED')) } as const;
/** The same for a route on one record, which can be gone or another company's. */
export const recordRefusals = {
  ...signedInRefusals,
  404: errorEnvelope(baseError('NOT_FOUND')),
} as const;
/** The same for a change of one record: somebody else can have changed it first (`facts.changedBy`). */
export const changeRefusals = {
  ...recordRefusals,
  409: refusal('CONFLICT', SEAT_MOVED),
} as const;

/**
 * Envelope with the code left open. Clients that only need the human-safe `message` parse
 * with this instead of re-declaring `{ error: { message } }` locally — route-specific
 * codes are not in the base union and would fail the base envelope. The envelope SHAPE stays defined exactly once, here.
 */
export const openErrorEnvelopeSchema = errorEnvelope(z.string());

/**
 * What the api's shared edges send on every route, whatever the route declares itself: the request
 * check's 400, the guard's 403 and 409, and the opaque 500. Mounted once, as `commonResponses` on the
 * root contract, so the spec and the typed client carry them on every operation; a route's own entry for
 * the same status wins, so a 403 it declares must still name `FORBIDDEN`, and a 409 `SEAT_MOVED`.
 */
export const sharedRefusals = {
  400: errorEnvelope(baseError('VALIDATION_FAILED')),
  403: errorEnvelope(baseError('FORBIDDEN')),
  409: refusal(SEAT_MOVED),
  500: errorEnvelope(baseError('INTERNAL')),
} as const;

/**
 * HTTP mapping:
 * 400 VALIDATION_FAILED · 401 UNAUTHENTICATED · 403 FORBIDDEN ·
 * 404 NOT_FOUND (not-found-or-not-yours — never reveal existence across tenants) ·
 * 409 CONFLICT (version/optimistic-concurrency) · 422 DOMAIN_RULE_VIOLATION ·
 * 413 PAYLOAD_TOO_LARGE · 429 RATE_LIMITED · 5xx INTERNAL (opaque).
 *
 * Not exported: `httpStatusFor` answers code to status, `genericErrorCodeByStatus` the other way. */
const HTTP_STATUS_BY_CODE: Record<BaseErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  DOMAIN_RULE_VIOLATION: 422,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

/** The status a code answers with. */
export function httpStatusFor(code: BaseErrorCode): number {
  return HTTP_STATUS_BY_CODE[code];
}

/**
 * Which code a plain framework exception becomes, per status. Explicit, because two codes may share
 * a status one day: a reverse lookup would then answer whichever was declared first. A code missing
 * here is one only a `ContractException` can send.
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
