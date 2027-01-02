import { companyProfile, tenant } from '@raylinea/db';
import type { CompanyMarket } from '@raylinea/domain';
import { eq } from 'drizzle-orm';
import type { CompanyTx } from './company-db';
import { marketColumns, marketOf } from './company-market';

/** What a rule or a job needs to know of a company when nobody is signed in. An `Actor` is one too. */
export interface CompanySelf extends CompanyMarket {
  readonly companyId: string;
  readonly timeZone: string;
  readonly currencyCode: string;
}

export async function companySelf(tx: CompanyTx, companyId: string): Promise<CompanySelf> {
  const [row] = await tx
    .select({ ...marketColumns, timeZone: companyProfile.timeZone })
    .from(tenant)
    .innerJoin(companyProfile, eq(companyProfile.tenantId, tenant.id))
    .where(eq(tenant.id, companyId));
  if (row === undefined) throw new Error('there is no such company');
  const { timeZone, currencyCode } = row;
  return { companyId, timeZone, currencyCode, ...marketOf(row) };
}

/** ISO 3166: of a market of its own, or the country that a company under the general rules chose. */
export const countryOf = ({ marketCode, own }: CompanyMarket): string =>
  own?.countryCode ?? marketCode;
