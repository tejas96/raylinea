import { type ErrorDetail, openErrorEnvelopeSchema } from '@raylinea/contracts';
import type { TransportFailure } from '@raylinea/domain';
import { ResponseValidationError, UnknownStatusError } from '@ts-rest/core';
import { ZodError } from 'zod';

export type ApiErrorDetail = ErrorDetail;

interface EnvelopeFields {
  code?: string;
  details?: readonly ErrorDetail[];
  requestId?: string;
}

/**
 * Stable base for failures crossing the data-layer boundary. `failure` is `null` only when the
 * server described the refusal itself; otherwise it names why no readable answer came,
 * and the screen words it with `attemptFailureMessageId` — never as "failed", because none of
 * these knows whether a write landed.
 */
export class DataError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
    readonly failure: TransportFailure | null,
  ) {
    super(message);
    this.name = 'DataError';
  }
}

/** No readable answer came (`failure` set, the person never left): their network or ours, never our refusal. */
export function isUnanswered(error: unknown): boolean {
  return error instanceof DataError && error.failure !== null && error.failure !== 'cancelled';
}

/** A non-2xx the server described with the canonical error envelope. */
export class ApiError extends DataError {
  readonly status: number;
  /**
   * UPPER_SNAKE envelope code ('VALIDATION_FAILED', route-specific literals…).
   * 'UNKNOWN' when the body was not the envelope (e.g. a proxy's HTML error page) — `failure` is
   * then `unreadable_answer`, whose words the screen shows instead of a code nobody wrote.
   */
  readonly code: string;
  readonly details?: readonly ApiErrorDetail[];
  readonly requestId?: string;

  constructor(status: number, message: string, envelope?: EnvelopeFields) {
    super(message, status >= 500 && status <= 599, envelope ? null : 'unreadable_answer');
    this.name = 'ApiError';
    this.status = status;
    this.code = envelope?.code ?? 'UNKNOWN';
    this.details = envelope?.details;
    this.requestId = envelope?.requestId;
  }
}

export class NetworkError extends DataError {
  constructor() {
    super('The network request failed.', true, 'no_connection');
    this.name = 'NetworkError';
  }
}

export class RequestTimeoutError extends DataError {
  /** `retryable`: false after a wait so long that a person is better told than kept waiting again. */
  constructor(retryable = true) {
    super('The network request timed out.', retryable, 'no_answer');
    this.name = 'RequestTimeoutError';
  }
}

export class RequestCancelledError extends DataError {
  constructor() {
    super('The request was cancelled.', false, 'cancelled');
    this.name = 'RequestCancelledError';
  }
}

export class InvalidResponseError extends DataError {
  constructor() {
    super('The server returned an invalid response.', false, 'unreadable_answer');
    this.name = 'InvalidResponseError';
  }
}

/** Named separately so a caller can branch on "signed out" without matching on 401. */
export class UnauthorizedError extends ApiError {
  constructor(message: string, envelope?: EnvelopeFields) {
    super(401, message, envelope);
    this.name = 'UnauthorizedError';
  }
}

/**
 * Parse with the contract's OWN schema so no caller hand-declares the envelope shape.
 * The human-safe copy is on the thrown ApiError; code/details/requestId ride along for
 * attemptFailureMessageId (i18n) and applyServerErrors (forms).
 */
export function toApiError(res: { status: number; body: unknown }): ApiError {
  const parsed = openErrorEnvelopeSchema.safeParse(res.body);
  const message = parsed.success ? parsed.data.error.message : `request failed (${res.status})`;
  const envelope = parsed.success
    ? {
        code: parsed.data.error.code,
        details: parsed.data.error.details,
        requestId: parsed.data.error.requestId,
      }
    : undefined;
  return res.status === 401
    ? new UnauthorizedError(message, envelope)
    : new ApiError(res.status, message, envelope);
}

/** Collapse ts-rest/Zod/provider internals into the stable errors exposed by this package. */
export function normalizeClientError(error: unknown): DataError {
  if (error instanceof DataError) return error;
  if (error instanceof UnknownStatusError) return toApiError(error.response);
  if (error instanceof ResponseValidationError || error instanceof ZodError) {
    return new InvalidResponseError();
  }
  return new InvalidResponseError();
}

/**
 * A read by its id alone that has nothing there for this reader: 404, or an id refused as no id at all — a
 * link cut short or typed wrong. Never the network's failure, which a second try may heal.
 */
export function isGone(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.code === 'VALIDATION_FAILED');
}

/** What the api answered to a write, as a screen's rule reads it; null when no answer came back. */
export function answerOf(error: unknown): { status: number; code: string } | null {
  return error instanceof ApiError ? { status: error.status, code: error.code } : null;
}

/**
 * One call's body at its expected status; every other answer, and every client fault, leaves as
 * a `DataError`. The status narrows the body, so the repository's type stays the contract's.
 */
export async function bodyAt<R extends { status: number; body: unknown }, S extends R['status']>(
  send: () => Promise<R>,
  expected: S,
): Promise<Extract<R, { status: S }>['body']> {
  try {
    const res = await send();
    if (!answeredAt(res, expected)) throw toApiError(res);
    return res.body;
  } catch (error) {
    throw normalizeClientError(error);
  }
}

/**
 * One call's answer at its expected status, or the one refusal a screen answers in place — the
 * record a number already belongs to, the owner who won a race — carried with its own facts, so
 * the screen draws it in one round trip. Every other answer leaves as a `DataError`.
 */
export async function bodyOrRefusalAt<
  R extends { status: number; body: unknown },
  S extends R['status'],
  F extends R['status'],
>(
  send: () => Promise<R>,
  expected: S,
  refusal: F,
): Promise<
  | { readonly answered: true; readonly body: Extract<R, { status: S }>['body'] }
  | { readonly answered: false; readonly refusal: Extract<R, { status: F }>['body'] }
> {
  try {
    const res = await send();
    if (answeredAt(res, expected)) return { answered: true, body: res.body };
    if (answeredAt(res, refusal)) return { answered: false, refusal: res.body };
    throw toApiError(res);
  } catch (error) {
    throw normalizeClientError(error);
  }
}

/**
 * One call's answer at its expected status, or one of several refusals a screen answers in place —
 * a draft changed on another device at 409, an act the record does not allow at 422 — each carried
 * whole with its status, so the caller tells them apart. Every other answer leaves as a `DataError`.
 */
export async function bodyOrRefusalsAt<
  R extends { status: number; body: unknown },
  S extends R['status'],
  F extends R['status'],
>(
  send: () => Promise<R>,
  expected: S,
  refusals: readonly F[],
): Promise<
  | { readonly answered: true; readonly body: Extract<R, { status: S }>['body'] }
  | { readonly answered: false; readonly refused: Extract<R, { status: F }> }
> {
  try {
    const res = await send();
    if (answeredAt(res, expected)) return { answered: true, body: res.body };
    for (const refusal of refusals) {
      if (answeredAt(res, refusal)) return { answered: false, refused: res };
    }
    throw toApiError(res);
  } catch (error) {
    throw normalizeClientError(error);
  }
}

function answeredAt<R extends { status: number }, S extends R['status']>(
  res: R,
  expected: S,
): res is Extract<R, { status: S }> {
  return res.status === expected;
}
