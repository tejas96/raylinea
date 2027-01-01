/**
 * What a person is inside ONE company. The status lives on the membership,
 * never on the account: a person deactivated in one company stays active in another, and an
 * account with no membership is a signup that verified and has not yet created its company.
 * A readonly tuple, so contracts derives its `z.enum` and the migration mirrors the
 * pgEnum from this one list.
 */
export const MEMBERSHIP_STATUSES = ['invited', 'active', 'deactivated'] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

/**
 * Whether a person's access to one company can end now. The owner's never does — a company
 * always keeps the person who can manage it — an ended one has nothing left to end, and an invited
 * person has not joined yet.
 */
export type DeactivationVerdict = 'end' | 'ended' | 'not-active' | 'last-owner';

export function judgeDeactivation(member: {
  readonly status: MembershipStatus;
  readonly isOwner: boolean;
}): DeactivationVerdict {
  if (member.status === 'deactivated') return 'ended';
  if (member.status !== 'active') return 'not-active';
  return member.isOwner ? 'last-owner' : 'end';
}
