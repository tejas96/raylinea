import type { CustomerLink } from '@raylinea/contracts';
import { customerLink, type DbTransaction, linkEvent, userAccount } from '@raylinea/db/studio';
import { type Reader } from '@raylinea/server/auth/reader';
import { memberNameOf } from '@raylinea/server/db/members.repository';
import { memberRefOf } from '@raylinea/server/wire-parts';
import { and, asc, eq, sql } from 'drizzle-orm';
import {
  type DealRef,
  dealContact,
  dealContactRows,
  dealOfCompany,
  dealOfReader,
} from '../deal/deal.public';
import { servedVersionOf } from '../proposals/proposals.public';
import type { CustomerProjectsRegistry } from './customer-link.projects.repository';

/*
 * A deal's links as the company reads them: each with who it is for,
 * its state, and the opens attributed to it. A link's address is never read here — it is the key.
 */

/**
 * The deal a member may work links on: one their own deal reads reach, or — once the deal is won —
 * the project they manage (a customer who loses their phone mid-install is served by
 * the person they deal with). Anything else answers `null`, as another company's does.
 */
export async function mayOpenDeal(
  tx: DbTransaction,
  reader: Reader,
  dealId: string,
  projects: CustomerProjectsRegistry,
): Promise<DealRef | null> {
  const { tenantId } = reader;
  const own = await dealOfReader(tx, reader, dealId);
  if (own !== null) return own;
  const project = await projects.phaseFactsOf(tx, tenantId, dealId);
  if (project === null || project.managerId !== reader.actorId) return null;
  return dealOfCompany(tx, tenantId, dealId);
}

const opens = sql<number>`(select count(*)::int from ${linkEvent} where ${linkEvent.tenantId} = ${customerLink.tenantId} and ${linkEvent.linkId} = ${customerLink.id} and ${linkEvent.eventType} = 'opened')`;
const lastOpen = (column: 'occurred_at' | 'device_class') =>
  sql`(select ${sql.raw(column)} from ${linkEvent} where ${linkEvent.tenantId} = ${customerLink.tenantId} and ${linkEvent.linkId} = ${customerLink.id} and ${linkEvent.eventType} = 'opened' order by ${linkEvent.occurredAt} desc limit 1)`;
const answeredOn = (version: number | null) =>
  version === null
    ? sql<boolean>`false`
    : sql<boolean>`exists (select 1 from ${linkEvent} where ${linkEvent.tenantId} = ${customerLink.tenantId} and ${linkEvent.linkId} = ${customerLink.id} and ${linkEvent.eventType} in ('accepted', 'negotiate_requested', 'declined') and ${linkEvent.proposalVersion} = ${version})`;

type LinkRow = Awaited<ReturnType<typeof linkRows>>[number];

function linkRows(
  tx: DbTransaction,
  tenantId: string,
  where: ReturnType<typeof eq>,
  version: number | null,
) {
  return tx
    .select({
      id: customerLink.id,
      dealId: customerLink.dealId,
      label: customerLink.label,
      contactId: customerLink.contactId,
      contactName: dealContact.name,
      status: customerLink.status,
      mintedAt: customerLink.mintedAt,
      mintedBy: customerLink.mintedBy,
      minterName: memberNameOf(userAccount),
      revokedAt: customerLink.revokedAt,
      opens,
      lastOpenedAt: lastOpen('occurred_at').mapWith(customerLink.mintedAt),
      lastDeviceClass: lastOpen('device_class').mapWith(linkEvent.deviceClass),
      answered: answeredOn(version),
    })
    .from(customerLink)
    .leftJoin(
      dealContactRows(),
      and(
        eq(dealContact.tenantId, customerLink.tenantId),
        eq(dealContact.id, customerLink.contactId),
      ),
    )
    .leftJoin(userAccount, eq(userAccount.id, customerLink.mintedBy))
    .where(and(eq(customerLink.tenantId, tenantId), where))
    .orderBy(asc(customerLink.mintedAt), asc(customerLink.id));
}

function linkWire(row: LinkRow): CustomerLink {
  return {
    id: row.id,
    label: row.label,
    contact: row.contactId === null ? null : { id: row.contactId, name: row.contactName ?? '' },
    status: row.status,
    mintedAt: row.mintedAt.toISOString(),
    mintedBy: memberRefOf(row.mintedBy, row.minterName),
    opens: row.opens,
    lastOpenedAt: row.lastOpenedAt?.toISOString() ?? null,
    lastDeviceClass: row.lastDeviceClass ?? null,
    answered: row.answered,
    revokedAt: row.revokedAt?.toISOString() ?? null,
  };
}

/** The version the deal's link serves now, which `answered` is read against; `null` for none. */
async function servedVersionNumber(tx: DbTransaction, tenantId: string, dealId: string) {
  return (await servedVersionOf(tx, tenantId, dealId))?.version ?? null;
}

/** Every link of a deal, oldest first. */
export async function linksOfDeal(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
): Promise<CustomerLink[]> {
  const version = await servedVersionNumber(tx, tenantId, dealId);
  const rows = await linkRows(tx, tenantId, eq(customerLink.dealId, dealId), version);
  return rows.map(linkWire);
}

/** One link as the wire reads it, with the deal it is on; `null` where the company holds no such link. */
export async function linkById(
  tx: DbTransaction,
  tenantId: string,
  linkId: string,
): Promise<{ readonly link: CustomerLink; readonly dealId: string } | null> {
  const [found] = await tx
    .select({ dealId: customerLink.dealId })
    .from(customerLink)
    .where(and(eq(customerLink.tenantId, tenantId), eq(customerLink.id, linkId)));
  if (found === undefined) return null;
  const version = await servedVersionNumber(tx, tenantId, found.dealId);
  const [row] = await linkRows(tx, tenantId, eq(customerLink.id, linkId), version);
  return row === undefined ? null : { link: linkWire(row), dealId: found.dealId };
}
