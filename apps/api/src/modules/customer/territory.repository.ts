import { lead, site, territory, territoryMember } from '@raylinea/db';
import type { Area, Place } from '@raylinea/domain';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';
import { isInPlaces } from '../../common/deal/lead-sight.repository';

export type TerritoryRow = typeof territory.$inferSelect;

export async function territoriesOf(tx: CompanyTx, companyId: string): Promise<TerritoryRow[]> {
  return tx
    .select()
    .from(territory)
    .where(eq(territory.tenantId, companyId))
    .orderBy(asc(sql`lower(${territory.name})`), asc(territory.id));
}

export async function membersOfTerritories(tx: CompanyTx, companyId: string) {
  return tx
    .select({ territoryId: territoryMember.territoryId, memberId: territoryMember.memberId })
    .from(territoryMember)
    .where(eq(territoryMember.tenantId, companyId))
    .orderBy(asc(territoryMember.memberId));
}

/** The areas as the rule that gives leads out reads them. */
export async function areasOfCompany(tx: CompanyTx, companyId: string): Promise<Area[]> {
  const rows = await territoriesOf(tx, companyId);
  const members = rows.length === 0 ? [] : await membersOfTerritories(tx, companyId);
  return rows.map(({ id, places }) => ({
    id,
    places,
    memberIds: members.filter((each) => each.territoryId === id).map(({ memberId }) => memberId),
  }));
}

/** The open leads whose house stands in one of the places; `null` for all open leads. */
export async function countOpenIn(
  tx: CompanyTx,
  companyId: string,
  places: readonly Place[] | null,
): Promise<number> {
  const [row] = await tx
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(lead)
    .innerJoin(site, and(eq(site.tenantId, lead.tenantId), eq(site.id, lead.siteId)))
    .where(
      and(
        eq(lead.tenantId, companyId),
        eq(lead.outcome, 'open'),
        isNull(lead.archivedAt),
        places === null ? undefined : isInPlaces(places),
      ),
    );
  return row?.count ?? 0;
}

export async function readTerritory(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<TerritoryRow> {
  const rows = await tx
    .select()
    .from(territory)
    .where(and(eq(territory.tenantId, companyId), eq(territory.id, id)));
  return foundOne(rows);
}

export async function lockTerritory(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<TerritoryRow> {
  const rows = await tx
    .select()
    .from(territory)
    .where(and(eq(territory.tenantId, companyId), eq(territory.id, id)))
    .for('update');
  return foundOne(rows);
}

export async function addTerritory(
  tx: CompanyTx,
  values: typeof territory.$inferInsert,
): Promise<string> {
  const rows = await tx.insert(territory).values(values).returning({ id: territory.id });
  return foundOne(rows).id;
}

export async function changeTerritory(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<TerritoryRow>,
): Promise<void> {
  await tx
    .update(territory)
    .set(values)
    .where(and(eq(territory.tenantId, companyId), eq(territory.id, id)));
}

export async function setMembers(
  tx: CompanyTx,
  companyId: string,
  territoryId: string,
  memberIds: readonly string[],
): Promise<void> {
  await tx
    .delete(territoryMember)
    .where(
      and(eq(territoryMember.tenantId, companyId), eq(territoryMember.territoryId, territoryId)),
    );
  if (memberIds.length === 0) return;
  await tx
    .insert(territoryMember)
    .values(memberIds.map((memberId) => ({ tenantId: companyId, territoryId, memberId })));
}

export async function removeTerritory(tx: CompanyTx, companyId: string, id: string): Promise<void> {
  await setMembers(tx, companyId, id, []);
  await tx.delete(territory).where(and(eq(territory.tenantId, companyId), eq(territory.id, id)));
}
