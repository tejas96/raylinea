import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { type EventFacts, mayGiveLead } from '@raylinea/domain';
import type { Actor, EventActor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { memberNames, nextVersion } from '../../common/db/versions';
import { sightOf } from '../../common/deal/lead-sight.repository';
import { recordEvent } from '../../common/events/event.repository';
import { refuseNoTaker } from '../../common/work/work-taker';
import { passLeadTasks } from '../task/task.public';
import { noteLead } from './lead.notes';
import { changeLead, type LeadRow, lockLeads } from './lead.repository';

/** Whose lead it is: one or many at once, by hand or because somebody leaves. */
@Injectable()
export class LeadGiving {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(CompanyDb) private readonly db: CompanyDb) {}

  give(actor: Actor, ids: readonly string[], ownerId: string | null): Promise<number> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      if (ownerId !== null) await refuseNoTaker(tx, companyId, ownerId, 'lead');
      const rows = await lockLeads(tx, await sightOf(tx, actor), ids);
      if (rows.some((row) => !mayGiveLead(actor, row, ownerId))) {
        throw new ForbiddenException('Your role gives on its own leads only.');
      }
      const others = rows.filter((row) => row.ownerId !== ownerId);
      // Many at once are one notice, not one for each.
      await passOn(tx, actor, others, ownerId, others.length > 1 ? { isTogether: true } : {});
      if (others.length > 1) {
        await recordEvent(tx, actor, {
          type: 'lead.givenMany',
          subject: { id: companyId, label: null },
          facts: {
            ownerId,
            owner: (await memberNames(tx, companyId, [ownerId])).get(ownerId ?? '') ?? null,
            count: others.length,
          },
        });
      }
      return others.length;
    });
  }
}

/** Each lead goes to somebody, with what is open of it. */
export async function passOn(
  tx: CompanyTx,
  actor: EventActor,
  rows: readonly LeadRow[],
  ownerId: string | null,
  told: EventFacts = {},
): Promise<void> {
  const names = await memberNames(tx, actor.companyId, [
    ownerId,
    ...rows.map((row) => row.ownerId),
  ]);
  const nameOf = (id: string | null) => names.get(id ?? '') ?? null;
  for (const row of rows) {
    await changeLead(tx, actor.companyId, row.id, { ownerId, ...nextVersion(row, actor) });
    if (ownerId !== null) {
      await passLeadTasks(tx, actor, row.id, { from: row.ownerId, to: ownerId });
    }
    await noteLead(tx, actor, row, 'lead.given', {
      changes: { owner: { from: nameOf(row.ownerId), to: nameOf(ownerId) } },
      facts: { ownerId, ...told },
    });
  }
}
