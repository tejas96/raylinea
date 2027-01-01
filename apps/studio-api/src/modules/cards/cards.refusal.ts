import { HttpStatus } from '@nestjs/common';
import { ContractException } from '@raylinea/server/errors/contract-exception';

/** A card that is well written and still cannot be taken: `path` names the field, for the product's log. */
export function cardRefused(path: string, issue: string): ContractException {
  return new ContractException('DOMAIN_RULE_VIOLATION', issue, HttpStatus.UNPROCESSABLE_ENTITY, [
    { path, issue },
  ]);
}
