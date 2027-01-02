import { openErrorEnvelopeSchema } from '@raylinea/contracts';
import { ResponseValidationError, UnknownStatusError } from '@ts-rest/core';
import { ZodError } from 'zod';
import { ApiError, DataError, InvalidResponseError, UnauthorizedError } from './errors';

/**
 * Parse with the contract's OWN schema so no caller hand-declares the envelope shape.
 * The human-safe copy is on the thrown ApiError; code/details/requestId ride along for
 * the screen that words the refusal.
 */
export function toApiError(res: { status: number; body: unknown }): ApiError {
  const parsed = openErrorEnvelopeSchema.safeParse(res.body);
  const message = parsed.success ? parsed.data.error.message : `request failed (${res.status})`;
  const envelope = parsed.success
    ? {
        code: parsed.data.error.code,
        details: parsed.data.error.details,
        facts: parsed.data.error.facts,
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
