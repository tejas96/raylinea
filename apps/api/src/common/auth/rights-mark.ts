import { createHash } from 'node:crypto';
import type { SignedIn } from './actor';

const MARK_LENGTH = 16;

/**
 * A short mark of who the person is here and what they may do. It changes with their role, its name, its
 * rights and its pages, and with whom they work as, so an open window sees that it shows an old state.
 */
export function rightsMarkOf({ actor, actingEnded, mustChoosePassword }: SignedIn): string {
  const seat =
    actor === null
      ? null
      : [
          actor.memberId,
          actor.role.id,
          actor.role.name,
          actor.isOwner,
          [...actor.rights].sort(),
          [...actor.hiddenPages].sort(),
          actor.acting?.memberId ?? null,
          actor.looking,
        ];
  return createHash('sha256')
    .update(JSON.stringify([seat, actingEnded !== null, mustChoosePassword]))
    .digest('hex')
    .slice(0, MARK_LENGTH);
}
