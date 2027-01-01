import { HttpStatus } from '@nestjs/common';
import type { ErrorFacts } from '@raylinea/contracts';
import { ContractException } from './contract-exception';

/** A rule of the product says no (422), by the code that the route's contract names. */
export function refuse(code: string, message: string, facts?: ErrorFacts): never {
  throw new ContractException(code, message, HttpStatus.UNPROCESSABLE_ENTITY, undefined, facts);
}

/** It collides with what is there already (409). */
export function refuseConflict(code: string, message: string, facts?: ErrorFacts): never {
  throw new ContractException(code, message, HttpStatus.CONFLICT, undefined, facts);
}

/** A link that was used, taken back or is over (410): all three look the same. */
export function refuseOver(): never {
  throw new ContractException('LINK_OVER', 'This link does not work any more.', HttpStatus.GONE);
}
