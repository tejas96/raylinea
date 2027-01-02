import type { CompanyTx } from '../../common/db/company-db';
import { sightsOf } from '../../common/deal/lead-sight.repository';
import { refuse } from '../../common/errors/refuse';

/** A sale can only stand under the name of somebody who brings customers from outside. */
export async function refuseNoPartner(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
): Promise<void> {
  const [partner] = await sightsOf(tx, companyId, [memberId]);
  if (partner === undefined) return refuse('NOT_ACTIVE', 'This person is not in the company now.');
  if (!partner.isFromOutside) refuse('CANNOT_TAKE', 'This person is no partner.');
}
