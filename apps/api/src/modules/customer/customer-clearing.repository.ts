import {
  connection,
  consent,
  customer,
  customerContact,
  customerPaper,
  dataRequest,
  event,
  file,
  lead,
  site,
  talk,
  task,
} from '@raylinea/db';
import { clearedBefore, dayAt } from '@raylinea/domain';
import { and, asc, count, desc, eq, inArray, isNull, type SQL, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import type { CompanySelf } from '../../common/db/company-self.repository';

/** As many as one run takes: the next night goes on. */
const AT_ONCE = 500;

/** The last word with a person: they asked, somebody talked to them, or the sale ended. */
const lastWord = sql`greatest(${customer.createdAt}, max(${lead.arrivedAt}), max(${lead.askedAgainAt}), max(${lead.lastTalkAt}), max(${lead.closedAt}))`;

/** Those who did not buy, with whom nobody spoke since a day and plans nothing. */
function silentSince(tx: CompanyTx, self: CompanySelf, before: string, today: string) {
  const { companyId, timeZone } = self;
  const midnight = sql`(${before}::date::timestamp at time zone ${timeZone})`;
  const isPlanned = sql`exists (select 1 from ${task} where ${task.tenantId} = ${companyId} and ${task.customerId} = ${customer.id} and ${task.doneAt} is null and ${task.archivedAt} is null and ${task.dueOn} >= ${today}::date)`;
  return tx
    .select({ id: customer.id })
    .from(customer)
    .leftJoin(lead, and(eq(lead.tenantId, customer.tenantId), eq(lead.customerId, customer.id)))
    .where(and(eq(customer.tenantId, companyId), isNull(customer.clearedAt), sql`not ${isPlanned}`))
    .groupBy(customer.id, customer.createdAt)
    .having(sql`count(*) filter (where ${lead.outcome} = 'won') = 0 and ${lastWord} < ${midnight}`)
    .orderBy(asc(lastWord), asc(customer.id));
}

/** Whose time is over today. */
export async function silentCustomers(
  tx: CompanyTx,
  self: CompanySelf,
  months: number,
  today: string,
): Promise<string[]> {
  const rows = await silentSince(tx, self, clearedBefore(today, months), today).limit(AT_ONCE);
  return rows.map(({ id }) => id);
}

/** How many go on a day when nobody speaks to them until then. */
export async function countSilent(
  tx: CompanyTx,
  self: CompanySelf,
  months: number,
  on: string,
): Promise<number> {
  const today = dayAt(self, Date.now());
  const some = silentSince(tx, self, clearedBefore(on, months), today).as('some');
  const [row] = await tx.select({ count: count() }).from(some);
  return row?.count ?? 0;
}

/** When the company was told last that old leads go, and how long it kept them then. */
export async function lastClearingWord(
  tx: CompanyTx,
  companyId: string,
): Promise<{ readonly at: Date; readonly months: number | null } | null> {
  const [row] = await tx
    .select({ at: event.at, facts: event.facts })
    .from(event)
    .where(and(eq(event.tenantId, companyId), eq(event.type, 'lead.clearingSoon')))
    .orderBy(desc(event.at))
    .limit(1);
  if (row === undefined) return null;
  const { months } = row.facts;
  return { at: row.at, months: typeof months === 'number' ? months : null };
}

/** The customers that were made one with this one: what is known of them is known of this person. */
export async function mergedFrom(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<string[]> {
  const rows = await tx.execute<{ id: string }>(
    sql`select distinct gone.customer_id as id from lead gone join lead kept on kept.tenant_id = gone.tenant_id and kept.id = gone.merged_into where gone.tenant_id = ${companyId} and kept.customer_id = ${customerId} and gone.customer_id <> ${customerId}`,
  );
  return [...rows].map(({ id }) => id);
}

const leadsOf = (tx: CompanyTx, companyId: string, customerId: string) =>
  tx
    .select({ id: lead.id })
    .from(lead)
    .where(and(eq(lead.tenantId, companyId), eq(lead.customerId, customerId)));
const sitesOf = (tx: CompanyTx, companyId: string, customerId: string) =>
  tx
    .select({ id: site.id })
    .from(site)
    .where(and(eq(site.tenantId, companyId), eq(site.customerId, customerId)));
const papersOf = (tx: CompanyTx, companyId: string, customerId: string) =>
  tx
    .select({ id: customerPaper.id })
    .from(customerPaper)
    .where(and(eq(customerPaper.tenantId, companyId), eq(customerPaper.customerId, customerId)));

/** The files that hang on the person, on a paper, a house or a lead of theirs. */
const filesOn = (tx: CompanyTx, companyId: string, customerId: string): SQL | undefined =>
  and(
    eq(file.tenantId, companyId),
    sql`(${file.subjectId} = ${customerId} or ${inArray(file.subjectId, papersOf(tx, companyId, customerId))} or ${inArray(file.subjectId, sitesOf(tx, companyId, customerId))} or ${inArray(file.subjectId, leadsOf(tx, companyId, customerId))})`,
  );

export async function countKept(tx: CompanyTx, companyId: string, customerId: string) {
  const ofCustomer = (table: typeof lead | typeof site | typeof talk | typeof consent) =>
    tx.$count(table, and(eq(table.tenantId, companyId), eq(table.customerId, customerId)));
  const [files] = await tx
    .select({ count: count() })
    .from(file)
    .where(filesOn(tx, companyId, customerId));
  return {
    leads: await ofCustomer(lead),
    sites: await ofCustomer(site),
    talks: await ofCustomer(talk),
    consents: await ofCustomer(consent),
    papers: (await papersOf(tx, companyId, customerId)).length,
    files: files?.count ?? 0,
  };
}

/** Every row about a person, as it is stored, without the ids that mean nothing outside. */
export async function readAllOf(tx: CompanyTx, companyId: string, customerId: string) {
  const mine = { tenantId: companyId, customerId };
  const is = (table: { tenantId: unknown; customerId: unknown }) =>
    and(sql`${table.tenantId} = ${mine.tenantId}`, sql`${table.customerId} = ${mine.customerId}`);
  const [person] = await tx
    .select()
    .from(customer)
    .where(and(eq(customer.tenantId, companyId), eq(customer.id, customerId)));
  const sites = await tx.select().from(site).where(is(site));
  const siteIds = sites.map(({ id }) => id);
  return {
    person,
    contacts: await tx.select().from(customerContact).where(is(customerContact)),
    sites,
    meters:
      siteIds.length === 0
        ? []
        : await tx
            .select()
            .from(connection)
            .where(and(eq(connection.tenantId, companyId), inArray(connection.siteId, siteIds))),
    leads: await tx.select().from(lead).where(is(lead)),
    talks: await tx.select().from(talk).where(is(talk)),
    consents: await tx.select().from(consent).where(is(consent)),
    papers: await tx.select().from(customerPaper).where(is(customerPaper)),
    requests: await tx.select().from(dataRequest).where(is(dataRequest)),
    files: await tx
      .select({ name: file.name, addedAt: file.declaredAt })
      .from(file)
      .where(filesOn(tx, companyId, customerId)),
  };
}

/**
 * Takes the person out of every row. Leads and houses stay without a name for the sums, and what they said
 * yes or no to stays as the proof that it is. Answers with the files that hung on them.
 */
export async function clearCustomer(
  tx: CompanyTx,
  companyId: string,
  customerId: string,
): Promise<string[]> {
  const now = new Date();
  const files = await tx
    .select({ id: file.id })
    .from(file)
    .where(filesOn(tx, companyId, customerId));
  await tx
    .update(customer)
    .set({
      name: '',
      phone: null,
      phone2: null,
      email: null,
      language: null,
      paperNames: {},
      isAccountLinked: null,
      clearedAt: now,
    })
    .where(and(eq(customer.tenantId, companyId), eq(customer.id, customerId)));
  await tx
    .delete(customerContact)
    .where(
      and(eq(customerContact.tenantId, companyId), eq(customerContact.customerId, customerId)),
    );
  await tx
    .update(connection)
    .set({ accountNumber: null, meterNumber: null, billAmount: null })
    .where(
      and(
        eq(connection.tenantId, companyId),
        inArray(connection.siteId, sitesOf(tx, companyId, customerId)),
      ),
    );
  await tx
    .update(site)
    .set({
      // The region and the town name nobody, and reports count by them.
      address: sql`jsonb_strip_nulls(jsonb_build_object('region', ${site.address} -> 'region', 'city', ${site.address} -> 'city'))`,
      addressKey: null,
      latitude: null,
      longitude: null,
      pinKind: null,
    })
    .where(and(eq(site.tenantId, companyId), eq(site.customerId, customerId)));
  await tx
    .update(lead)
    .set({
      lender: null,
      lostNote: null,
      own: {},
      archivedAt: sql`case when ${lead.outcome} = 'open' then coalesce(${lead.archivedAt}, ${now.toISOString()}::timestamptz) else ${lead.archivedAt} end`,
    })
    .where(and(eq(lead.tenantId, companyId), eq(lead.customerId, customerId)));
  await tx
    .update(talk)
    .set({ note: null })
    .where(and(eq(talk.tenantId, companyId), eq(talk.customerId, customerId)));
  await tx
    .delete(customerPaper)
    .where(and(eq(customerPaper.tenantId, companyId), eq(customerPaper.customerId, customerId)));
  return files.map(({ id }) => id);
}
