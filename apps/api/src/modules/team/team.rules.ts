import type { Member } from '@raylinea/contracts';
import { isRight, mayActAs, permissionsOf, rightBeyond, type StoredRole } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { refuse } from '../../common/errors/refuse';
import { refuseBeyond } from '../role/role.public';
import type { MemberRow, Seat } from './team.repository';

/** What the company holds of a login, as the login has it now. */
export const detailsOf = ({
  name,
  email,
  phoneE164,
}: Pick<MemberRow, 'name' | 'email' | 'phoneE164'>) => ({ name, email, phoneE164 });

const isOwnSeat = (actor: Actor, id: string) =>
  id === actor.memberId || id === actor.acting?.memberId;

/** What nobody does for themselves, and least of all from behind the mask of a teammate. */
export function refuseOwnSeat(actor: Actor, id: string): void {
  if (isOwnSeat(actor, id)) refuse('OWN_SEAT', 'Somebody else does this for you.');
}

/** The owner keeps the door of the company, and nobody reaches above their own rights. */
export function refuseUntouchable(actor: Actor, { member, role }: Seat): void {
  if (actor.acting !== null && isOwnSeat(actor, member.id)) refuseOwnSeat(actor, member.id);
  if (member.isOwner && member.id !== actor.memberId) {
    refuse('OWNER_STAYS', 'Only the owner changes the owner.');
  }
  refuseBeyond(actor, role.rights);
}

/** An invite counts while its sender is here, looks after the team, and may do all that it gives. */
export function isVouched(invite: {
  readonly role: StoredRole;
  readonly sender: MemberRow;
  readonly senderRole: StoredRole;
}): boolean {
  const { role, sender, senderRole } = invite;
  const { rights } = permissionsOf(senderRole, sender.isOwner);
  return (
    sender.offAt === null &&
    rights.has('team.manage') &&
    rightBeyond(rights, role.rights.filter(isRight)) === null
  );
}

/** When a colleague was here last is for who looks after the team, and no news for everybody. */
const mayWatch = (actor: Actor, isMe: boolean) => isMe || actor.rights.has('team.manage');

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
    lastSeenAt: mayWatch(actor, isMe) ? (member.lastSeenAt?.toISOString() ?? null) : null,
    showsLastSeen: mayWatch(actor, isMe),
    version: member.version,
    may: {
      change:
        !isOwnSeat(actor, member.id) &&
        !member.isOwner &&
        actor.rights.has('team.manage') &&
        rightBeyond(actor.grants.rights, role.rights.filter(isRight)) === null,
      actAs:
        !isMe &&
        member.offAt === null &&
        mayActAs(actor.rights, { isOwner: member.isOwner, rights }),
    },
  };
}
