import type { Member } from '@raylinea/contracts';
import { isRight, mayActAs, permissionsOf, rightBeyond } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { refuse } from '../../common/errors/refuse';
import { refuseBeyond } from '../role/role.public';
import type { Seat } from './team.repository';

/** The owner keeps the door of the company, and nobody reaches above their own rights. */
export function refuseUntouchable(actor: Actor, { member, role }: Seat): void {
  if (member.isOwner && member.id !== actor.memberId) {
    refuse('OWNER_STAYS', 'Only the owner changes the owner.');
  }
  refuseBeyond(actor, role.rights);
}

export function memberWire(actor: Actor, { member, role }: Seat): Member {
  const { rights } = permissionsOf(role, member.isOwner);
  const isMe = member.id === actor.memberId;
  return {
    id: member.id,
    name: member.name,
    email: member.email,
    phoneE164: member.phoneE164,
    photoFileId: member.photoFileId,
    role: { id: role.id, name: role.name, preset: role.preset },
    isOwner: member.isOwner,
    isMe,
    isOn: member.offAt === null,
    joinedAt: member.joinedAt.toISOString(),
    lastSeenAt: member.lastSeenAt?.toISOString() ?? null,
    version: member.version,
    may: {
      change:
        !isMe &&
        !member.isOwner &&
        actor.rights.has('team.manage') &&
        rightBeyond(actor.rights, role.rights.filter(isRight)) === null,
      actAs:
        !isMe &&
        member.offAt === null &&
        mayActAs(actor.rights, { isOwner: member.isOwner, rights }),
    },
  };
}
