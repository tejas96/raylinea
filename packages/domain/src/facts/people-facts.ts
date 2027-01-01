import type { FactLine } from './line';

/** Of the person who does something now. */
export const PERSON_FACTS = {
  'person.name': { kind: 'text' },
  'person.role': { kind: 'oneOf', options: 'roles' },
  'person.isOwner': { kind: 'yesNo' },
  'person.language': { kind: 'oneOf', options: 'languages' },
} as const satisfies Readonly<Record<string, FactLine>>;

/** Of the member a record is about, or is given to. */
export const MEMBER_FACTS = {
  'member.id': { kind: 'oneOf', options: 'members' },
  'member.name': { kind: 'text' },
  'member.role': { kind: 'oneOf', options: 'roles' },
  'member.isOwner': { kind: 'yesNo' },
  'member.email': { kind: 'text' },
  'member.phone': { kind: 'text' },
  'member.joinedAt': { kind: 'date' },
  'member.isSwitchedOff': { kind: 'yesNo' },
} as const satisfies Readonly<Record<string, FactLine>>;
