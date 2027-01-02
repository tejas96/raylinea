import { Inject, Injectable } from '@nestjs/common';
import type { MarketPack, WorkHours } from '@raylinea/domain';
import type { CompanyTx } from '../../common/db/company-db';
import { type CompanySelf, countryOf } from '../../common/db/company-self.repository';
import { MarketPackService } from '../market/market.public';
import { ensureSetUp, type RulesRow } from './lead-set-up.repository';

/** What every act on a lead goes by: the market, and how this company works. */
export interface LeadCompany {
  readonly self: CompanySelf;
  readonly pack: MarketPack;
  readonly rules: RulesRow;
  readonly hours: WorkHours;
}

@Injectable()
export class LeadCompanies {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(MarketPackService) private readonly market: MarketPackService) {}

  /** A company that works with leads for the first time gets its boards and lists here. */
  async of(tx: CompanyTx, self: CompanySelf): Promise<LeadCompany> {
    const pack = await this.market.packFor(self);
    const place = { companyId: self.companyId, country: countryOf(self) };
    const rules = await ensureSetUp(tx, place, pack);
    const hours = { from: rules.workFrom, to: rules.workTo, days: rules.workDays };
    return { self, pack, rules, hours };
  }
}
