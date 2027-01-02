import { connection, customer, customerPaper, lead, site, talk, task } from '@raylinea/db';
import {
  dayAt,
  isReached,
  type LeadFacts,
  type MarketPack,
  openChannels,
  TALK_RESULTS,
  type TaskKind,
  wantsSilence,
  yearlyUseOf,
} from '@raylinea/domain';
import { and, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import type { CompanySelf } from '../../common/db/company-self.repository';
import type { DealRef } from '../../common/deal/deal-sources';
import { consentsOf } from './consent.repository';

export type LeadTaskRow = typeof task.$inferSelect;

/** The follow-up and the visit of each lead: the open one, or the last one that was done. */
export async function leadTasksOf(
  tx: CompanyTx,
  companyId: string,
  leadIds: readonly string[],
): Promise<(leadId: string, kind: TaskKind) => LeadTaskRow | null> {
  const rows =
    leadIds.length === 0
      ? []
      : await tx
          .selectDistinctOn([task.leadId, task.kind])
          .from(task)
          .where(
            and(
              eq(task.tenantId, companyId),
              inArray(task.leadId, [...leadIds]),
              inArray(task.kind, ['followUp', 'visit']),
              isNull(task.archivedAt),
            ),
          )
          .orderBy(task.leadId, task.kind, desc(isNull(task.doneAt)), desc(task.doneAt));
  const found = new Map(rows.map((row) => [`${row.leadId}:${row.kind}`, row]));
  return (leadId, kind) => found.get(`${leadId}:${kind}`) ?? null;
}

/** Calls in a row without an answer since somebody was last reached. */
async function triesOf(tx: CompanyTx, companyId: string, leadIds: readonly string[]) {
  const reached = TALK_RESULTS.filter(isReached);
  const last = tx
    .select({
      leadId: talk.leadId,
      at: sql<string | null>`max(${talk.at}) filter (where ${inArray(talk.result, reached)})`.as(
        'reached_last',
      ),
    })
    .from(talk)
    .where(
      and(
        eq(talk.tenantId, companyId),
        inArray(talk.leadId, [...leadIds]),
        isNull(talk.archivedAt),
      ),
    )
    .groupBy(talk.leadId)
    .as('last');
  const rows = await tx
    .select({
      leadId: talk.leadId,
      tries:
        sql<number>`count(*) filter (where ${talk.result} in ('noAnswer', 'busy') and (${last.at} is null or ${talk.at} > ${last.at}))`.mapWith(
          Number,
        ),
      result: sql<LeadFacts['lastResult']>`(array_agg(${talk.result} order by ${talk.at} desc))[1]`,
    })
    .from(talk)
    .innerJoin(last, eq(last.leadId, talk.leadId))
    .where(and(eq(talk.tenantId, companyId), isNull(talk.archivedAt)))
    .groupBy(talk.leadId);
  return new Map(rows.map(({ leadId, ...row }) => [leadId, row]));
}

/** The main meter of each house. */
export async function mainConnections(
  tx: CompanyTx,
  companyId: string,
  siteIds: readonly string[],
): Promise<ReadonlyMap<string, typeof connection.$inferSelect>> {
  if (siteIds.length === 0) return new Map();
  const rows = await tx
    .select()
    .from(connection)
    .where(
      and(
        eq(connection.tenantId, companyId),
        inArray(connection.siteId, [...siteIds]),
        eq(connection.isMain, true),
      ),
    );
  return new Map(rows.map((row) => [row.siteId, row]));
}

const BILL = 'electricityBill';

/** The bills that were asked for and did not come, by customer. */
async function billsAsked(tx: CompanyTx, companyId: string, customerIds: readonly string[]) {
  const rows = await tx
    .select({ customerId: customerPaper.customerId, askedAt: customerPaper.askedAt })
    .from(customerPaper)
    .where(
      and(
        eq(customerPaper.tenantId, companyId),
        inArray(customerPaper.customerId, [...customerIds]),
        eq(customerPaper.type, BILL),
        isNotNull(customerPaper.askedAt),
        isNull(customerPaper.receivedAt),
      ),
    );
  return new Map(rows.map(({ customerId, askedAt }) => [customerId, askedAt]));
}

/** What the part `lead` of a sale knows: the source that the line and the next step are made from. */
export async function leadFactsOf(
  tx: CompanyTx,
  self: CompanySelf,
  deals: readonly DealRef[],
  pack: MarketPack,
): Promise<ReadonlyMap<string, LeadFacts>> {
  const { companyId } = self;
  const ids = deals.map(({ leadId }) => leadId);
  const rows = await tx
    .select({
      lead,
      person: { id: customer.id, phone: customer.phone, email: customer.email },
      address: site.address,
    })
    .from(lead)
    .innerJoin(
      customer,
      and(eq(customer.tenantId, lead.tenantId), eq(customer.id, lead.customerId)),
    )
    .innerJoin(site, and(eq(site.tenantId, lead.tenantId), eq(site.id, lead.siteId)))
    .where(and(eq(lead.tenantId, companyId), inArray(lead.id, ids)));
  const taskOf = await leadTasksOf(tx, companyId, ids);
  const tries = await triesOf(tx, companyId, ids);
  const meters = await mainConnections(
    tx,
    companyId,
    deals.map(({ siteId }) => siteId),
  );
  const bills = await billsAsked(
    tx,
    companyId,
    deals.map(({ customerId }) => customerId),
  );
  const words = await consentsOf(
    tx,
    companyId,
    rows.map(({ person }) => person),
  );
  const day = (at: Date | null | undefined) => (at == null ? null : dayAt(self, +at));
  return new Map(
    rows.map(({ lead: row, person, address }) => {
      const said = words.get(person.id) ?? [];
      const followUp = taskOf(row.id, 'followUp');
      const visit = taskOf(row.id, 'visit');
      const meter = meters.get(row.siteId);
      const last = tries.get(row.id);
      return [
        row.id,
        {
          outcome: row.outcome,
          arrivedOn: dayAt(self, +row.arrivedAt),
          closedOn: day(row.closedAt),
          hasOwner: row.ownerId !== null,
          hasPhone: person.phone !== null,
          hasEmail: person.email !== null,
          wantsSilence: wantsSilence(said, openChannels(pack, person, said)),
          triedOn: day(row.triedAt),
          reachedOn: day(row.reachedAt),
          lastTalkOn: day(row.lastTalkAt),
          lastResult: last?.result ?? null,
          triesInRow: last?.tries ?? 0,
          followUp: followUp === null || followUp.doneAt !== null ? null : dueOf(followUp),
          visit: visit === null ? null : { ...dueOf(visit), isDone: visit.doneAt !== null },
          hasUse: meter !== undefined && (yearlyUseOf(meter) !== null || meter.billAmount !== null),
          billAskedOn: day(bills.get(row.customerId)),
          hasAddress: Object.keys(address).length > 0,
        },
      ];
    }),
  );
}

const TIME = 'HH:mm'.length;
const dueOf = ({ dueOn, dueTime }: LeadTaskRow) => ({
  dueOn,
  dueTime: dueTime?.slice(0, TIME) ?? null,
});
