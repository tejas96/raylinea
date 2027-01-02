import { Inject, Injectable } from '@nestjs/common';
import type { Lead } from '@raylinea/contracts';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { nextVersion } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { rehangNotes } from '../note/note.public';
import { moveLeadTasks } from '../task/task.public';
import { type CustomerRow, changeCustomer, lockCustomer } from './customer.repository';
import { mergeCustomer, passMerged } from './customer-merge.repository';
import { noteLead } from './lead.notes';
import { changeLead, type LeadRow, lockLead } from './lead.repository';
import { LeadService } from './lead.service';
import { rehangTalks } from './talk.repository';

/** What can be taken from the other record; all else of it that is missing here comes along by itself. */
const FIELDS = ['name', 'type', 'phone', 'phone2', 'email', 'language'] as const;

/** Two records of one customer become one. The other one leads nowhere any more and its history is here. */
@Injectable()
export class LeadMerge {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(LeadService) private readonly leads: LeadService) {}

  merge(actor: Actor, id: string, otherId: string, takes: readonly string[]): Promise<Lead> {
    if (id === otherId) refuse('SAME_LEAD', 'This is the same lead.');
    return this.leads.act(actor, id, async (tx, row, sight) => {
      const other = await lockLead(tx, sight, otherId);
      const to = { leadId: id, customerId: row.customerId };
      await moveLeadTasks(tx, actor, otherId, to);
      await rehangTalks(tx, actor.companyId, otherId, to);
      await rehangNotes(tx, actor.companyId, otherId, to);
      const isOtherPerson = other.customerId !== row.customerId;
      const gone = isOtherPerson ? await lockCustomer(tx, sight, other.customerId) : null;
      if (gone !== null) {
        const kept = await lockCustomer(tx, sight, row.customerId);
        await joinPeople(tx, actor, kept, gone, takes);
        await mergeCustomer(tx, {
          companyId: actor.companyId,
          from: { customerId: gone.id, leadId: otherId },
          to,
        });
      }
      await joinLeads(tx, actor, row, other);
      await passMerged(tx, actor.companyId, otherId, id);
      await changeLead(tx, actor.companyId, otherId, {
        mergedInto: id,
        archivedAt: new Date(),
        ...nextVersion(other, actor),
      });
      await noteLead(tx, actor, row, 'lead.merged', { facts: { other: gone?.name ?? null } });
    });
  }
}

/** Everything of the other person hangs on this one; a second number stays as the second number. */
async function joinPeople(
  tx: CompanyTx,
  actor: Actor,
  kept: CustomerRow,
  gone: CustomerRow,
  takes: readonly string[],
): Promise<void> {
  const taken = Object.fromEntries(
    FIELDS.map((field) => [
      field,
      takes.includes(field) || kept[field] === null ? gone[field] : kept[field],
    ]),
  ) as Pick<CustomerRow, (typeof FIELDS)[number]>;
  const others = [kept.phone, gone.phone, gone.phone2].filter(
    (phone) => phone !== null && phone !== taken.phone,
  );
  await changeCustomer(tx, actor.companyId, kept.id, {
    ...taken,
    phone2: taken.phone2 ?? others[0] ?? null,
    paperNames: { ...gone.paperNames, ...kept.paperNames },
    isAccountLinked: kept.isAccountLinked ?? gone.isAccountLinked,
    informedAt: kept.informedAt ?? gone.informedAt,
    informedWay: kept.informedWay ?? gone.informedWay,
    ...nextVersion(kept, actor),
  });
  await changeCustomer(tx, actor.companyId, gone.id, {
    archivedAt: new Date(),
    ...nextVersion(gone, actor),
  });
}

const earliest = (one: Date | null, other: Date | null) =>
  one === null || (other !== null && other < one) ? other : one;
const latest = (one: Date | null, other: Date | null) =>
  one === null || (other !== null && other > one) ? other : one;

/** What the lead that stays does not know yet it takes from the other one. */
async function joinLeads(tx: CompanyTx, actor: Actor, kept: LeadRow, gone: LeadRow): Promise<void> {
  await changeLead(tx, actor.companyId, kept.id, {
    ownerId: kept.ownerId ?? gone.ownerId,
    designerId: kept.designerId ?? gone.designerId,
    partnerId: kept.partnerId ?? gone.partnerId,
    source: kept.source === 'unknown' ? gone.source : kept.source,
    pays: kept.pays ?? gone.pays,
    lender: kept.lender ?? gone.lender,
    valueAmount: kept.valueAmount ?? gone.valueAmount,
    sizeKwp: kept.sizeKwp ?? gone.sizeKwp,
    own: { ...gone.own, ...kept.own },
    arrivedAt: earliest(kept.arrivedAt, gone.arrivedAt) ?? kept.arrivedAt,
    triedAt: earliest(kept.triedAt, gone.triedAt),
    reachedAt: earliest(kept.reachedAt, gone.reachedAt),
    lastTalkAt: latest(kept.lastTalkAt, gone.lastTalkAt),
    ...nextVersion(kept, actor),
  });
}
