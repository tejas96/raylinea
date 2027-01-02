import { mayTakeWork, type WorkKindName } from '@raylinea/domain';
import type { CompanyTx } from '../db/company-db';
import { permissionsOfMember } from '../db/member-permissions';
import { refuse } from '../errors/refuse';

/** Work goes only to somebody who is here and whose role sees it. */
export async function refuseNoTaker(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
  kind: WorkKindName,
): Promise<void> {
  const permissions = await permissionsOfMember(tx, companyId, memberId);
  if (permissions === null) return refuse('NOT_ACTIVE', 'This person is not in the company now.');
  if (!mayTakeWork(kind, permissions)) {
    refuse('CANNOT_TAKE', 'The role of this person does not have this kind of work.');
  }
}
