import type { FactBook } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { factsFrom } from '../../common/facts/fact-sources';
import { readProfile } from '../auth/auth.public';

/** Of the company that the actor works in, whatever the subject is. */
export async function companyFacts(tx: CompanyTx, actor: Actor): Promise<FactBook> {
  const row = await readProfile(tx, actor.companyId);
  const { region, city, postCode } = row.address;
  return factsFrom(
    { kind: 'company', id: actor.companyId, at: row.updatedAt },
    {
      'company.name': ['brandName', row.brandName],
      'company.market': ['marketCode', actor.marketCode],
      'company.region': ['address.region', region ?? null],
      'company.city': ['address.city', city ?? null],
      'company.postCode': ['address.postCode', postCode ?? null],
      'company.phone': ['phoneE164', row.phoneE164],
      'company.email': ['email', row.email],
      'company.hasTaxNumber': ['taxRegistrations', Object.keys(row.taxRegistrations).length > 0],
    },
  );
}
