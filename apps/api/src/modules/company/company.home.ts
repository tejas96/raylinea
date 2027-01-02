import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { missingAddressParts } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { HomeSteps } from '../../common/home/home-sources';
import { readProfile } from '../auth/auth.public';
import { MarketPackService } from '../market/market.public';

const mayEdit = ({ rights }: Actor) => rights.has('company.edit');

/** The first days' steps about the company itself. */
@Injectable()
export class CompanyHome implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(HomeSteps) private readonly steps: HomeSteps,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
  ) {}

  onModuleInit(): void {
    this.steps.register({
      name: 'company.address',
      isFor: mayEdit,
      isDone: (tx, actor) => this.hasAddress(tx, actor),
    });
    this.steps.register({
      name: 'company.look',
      isFor: mayEdit,
      isDone: async (tx, { companyId }) => {
        const { logoFileId, colour } = await readProfile(tx, companyId);
        return logoFileId !== null || colour !== null;
      },
    });
  }

  /** Every part that the market puts on a paper, and the tax number or the word that there is none. */
  private async hasAddress(tx: CompanyTx, { companyId, marketCode }: Actor): Promise<boolean> {
    const [{ address, taxRegistrations, hasNoTaxNumber }, market] = await Promise.all([
      readProfile(tx, companyId),
      this.markets.packOf(marketCode),
    ]);
    const isAnswered = hasNoTaxNumber || Object.keys(taxRegistrations).length > 0;
    return (
      isAnswered &&
      market !== null &&
      missingAddressParts(market.pack.address, address).length === 0
    );
  }
}
