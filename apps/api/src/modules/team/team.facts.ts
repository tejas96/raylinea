import type { FactBook } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { type FactSubject, factsFrom } from '../../common/facts/fact-sources';
import { readMembers } from './team.repository';

/** Of whoever asks: the one who does something now. */
export async function personFacts(tx: CompanyTx, actor: Actor): Promise<FactBook> {
  const [seat] = await readMembers(tx, actor, [actor.memberId]);
  if (seat === undefined) return {};
  const { member } = seat;
  return factsFrom(
    { kind: 'member', id: member.id, at: member.updatedAt },
    {
      'person.name': ['name', member.name],
      'person.role': ['roleId', member.roleId],
      'person.isOwner': ['isOwner', member.isOwner],
      'person.language': ['language', actor.language],
    },
  );
}

/** Of the member that the subject is, or is given to. */
export async function memberFacts(
  tx: CompanyTx,
  actor: Actor,
  { memberId }: FactSubject,
): Promise<FactBook> {
  if (memberId == null) return {};
  const [seat] = await readMembers(tx, actor, [memberId]);
  if (seat === undefined) return {};
  const { member } = seat;
  return factsFrom(
    { kind: 'member', id: member.id, at: member.updatedAt },
    {
      'member.id': ['id', member.id],
      'member.name': ['name', member.name],
      'member.role': ['roleId', member.roleId],
      'member.isOwner': ['isOwner', member.isOwner],
      'member.email': ['email', member.email],
      'member.phone': ['phoneE164', member.phoneE164],
      'member.joinedAt': ['joinedAt', member.joinedAt],
      'member.isSwitchedOff': ['offAt', member.offAt !== null],
    },
  );
}
