import { HttpException, type HttpStatus } from '@nestjs/common';
import type { ErrorDetail } from '@raylinea/contracts';

/**
 * Throw this whenever the route's contract declares a code that is NOT one of the base
 * codes — e.g. a deactivation declares 422 `LAST_OWNER`, while a plain
 * `UnprocessableEntityException` makes the filter emit the generic `DOMAIN_RULE_VIOLATION`.
 *
 * `status` is REQUIRED, and that is deliberate: `httpStatusFor` knows only BASE codes, so a default
 * would answer a route-specific literal with the right code and a 500. The throw site always knows
 * the status its contract declares.
 *
 * The code↔contract match itself stays procedural (Nest exceptions carry no contract type):
 * a route whose contract declares a non-base error code must throw this with that literal.
 */
export class ContractException extends HttpException {
  constructor(
    /** The literal declared in the route's `errorEnvelope(...)` union. */
    readonly code: string,
    message: string,
    status: HttpStatus | number,
    /** Field-addressable, the schema field path — what a refusal explains per field. */
    readonly details?: ErrorDetail[],
  ) {
    super(message, status);
  }
}
