import type { Right } from '../rights';

/** Whose leads somebody looks at. */
export interface LeadSight {
  readonly memberId: string;
  readonly rights: ReadonlySet<Right>;
  /** The owner and the admins: no area narrows what they see. */
  readonly seesCompany: boolean;
  /** A partner sees only what they brought, and no lead that waits for somebody. */
  readonly isFromOutside: boolean;
  readonly hasArea: boolean;
}

export interface LeadPeople {
  readonly ownerId: string | null;
  readonly designerId: string | null;
  readonly partnerId: string | null;
}

const isOn = (memberId: string, { ownerId, designerId, partnerId }: LeadPeople) =>
  [ownerId, designerId, partnerId].includes(memberId);

/**
 * One's own always. With the right also the others', of one's area where one has an area; without it only
 * those that nobody has yet.
 */
export function maySeeLead(
  sight: LeadSight,
  lead: LeadPeople & { readonly isInArea: boolean },
): boolean {
  if (sight.seesCompany || isOn(sight.memberId, lead)) return true;
  if (sight.hasArea && !lead.isInArea) return false;
  return sight.rights.has('lead.seeAll') || (!sight.isFromOutside && lead.ownerId === null);
}

/** A free lead can be taken by who sees it; one that somebody has goes on by the right alone, or from their own hand. */
export const mayGiveLead = (
  actor: Pick<LeadSight, 'memberId' | 'rights'>,
  lead: LeadPeople,
  to: string | null,
): boolean =>
  actor.rights.has('lead.assign') ||
  (lead.ownerId === null && to === actor.memberId) ||
  lead.ownerId === actor.memberId;
