import { HttpStatus } from '@nestjs/common';
import { type EditProposal } from '@raylinea/contracts';
import {
  brandsPicked,
  type MarketPack,
  PROPOSAL_LIMITS,
  type ProposalFieldSet,
} from '@raylinea/domain';
import { newDraftFieldSet } from '@raylinea/domain/server';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { type AssemblyContext } from '../proposals.assembler.service';

/*
 * What a draft starts from and the one limit its components keep.
 */

/** A new draft, filled from the company's templates and the market's starting figures. */
export function seededFieldSet(
  context: AssemblyContext,
  segment: Parameters<typeof newDraftFieldSet>[0]['segment'],
): ProposalFieldSet {
  const { pack, settings } = context;
  return newDraftFieldSet({
    settings: settings.inForce,
    coverPicture: settings.coverPicture,
    typicalSystemKwp: settings.inForce.companyIdentity.value.typicalSystemKwp,
    subsidy: pack.subsidy,
    supplyRates: supplyRatesOf(pack),
    market: pack.formats.proposal ?? null,
    segment,
  });
}

const supplyRatesOf = (pack: MarketPack) => pack.tax.systemSupplyRates;

/** A section holds one to three brands a person picks: a fourth is refused with the limit stated. */
export function refuseTooManyBrands(
  components: NonNullable<EditProposal['fields']>['components'],
): void {
  if (components === undefined) return;
  const limit = PROPOSAL_LIMITS.brandsPerCategory;
  for (const category of new Set(components.map((line) => line.category))) {
    if (brandsPicked(components.filter((line) => line.category === category)) > limit) {
      throw new ContractException(
        'DOMAIN_RULE_VIOLATION',
        `A section holds up to ${limit} brands.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
        [{ path: 'fields.components', issue: `at most ${limit} brands in ${category}` }],
      );
    }
  }
}
