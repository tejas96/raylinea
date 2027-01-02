import type { EventFacts } from '@raylinea/domain';
import type { Request } from 'express';
import type { CompanyDb } from '../db/company-db';
import { lastNamed, recordEvent } from '../events/event.repository';
import { isUuid } from '../uuid';
import { matchedRouteKey } from './access';
import type { Actor } from './actor';

/** Where a request names the record it is about: in its address, or in what it sends. */
function reachedFor({ params, body }: Request): string | null {
  const sent = (body ?? {}) as Readonly<Record<string, unknown>>;
  const named = [params.id, sent.memberId, sent.assigneeId, sent.id];
  return named.find((each): each is string => typeof each === 'string' && isUuid(each)) ?? null;
}

/**
 * Writes down that somebody reached for more than they may: what it was, why not, and whom or what it was
 * about, by the last name the log knows. A try on a teammate stands in that person's history.
 */
export async function recordRefusedTry(
  db: CompanyDb,
  req: Request,
  actor: Actor,
  why: EventFacts,
): Promise<void> {
  const id = reachedFor(req);
  await db.write(actor.companyId, async (tx) => {
    const on = id === null ? null : await lastNamed(tx, actor.companyId, id);
    await recordEvent(tx, actor, {
      type: 'auth.refused',
      subject:
        on?.kind === 'member'
          ? { id: on.id, label: on.label }
          : { id: actor.memberId, label: actor.name },
      facts: {
        ...why,
        route: matchedRouteKey(req) ?? '',
        ...(on === null ? {} : { on: on.label }),
      },
    });
  });
}
