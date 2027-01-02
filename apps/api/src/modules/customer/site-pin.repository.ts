import { site } from '@raylinea/db';
import { type PinKind, placeTextOf } from '@raylinea/domain';
import { and, eq, gte, inArray, isNull, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';

/** A house that came without a point on the map. */
export const isUnplaced = (since: Date) =>
  and(
    isNull(site.latitude),
    isNull(site.archivedAt),
    gte(site.updatedAt, since),
    sql`${site.address} <> '{}'::jsonb`,
  );

/** The houses without a point, by the town or the post code that they share. */
export async function unplacedTowns(
  tx: CompanyTx,
  companyId: string,
  since: Date,
): Promise<ReadonlyMap<string, readonly string[]>> {
  const rows = await tx
    .select({ id: site.id, address: site.address })
    .from(site)
    .where(and(eq(site.tenantId, companyId), isUnplaced(since)));
  const towns = new Map<string, string[]>();
  for (const { id, address } of rows) {
    const text = placeTextOf(address);
    if (text !== null) towns.set(text, [...(towns.get(text) ?? []), id]);
  }
  return towns;
}

/** Only where nobody put one meanwhile. It is no change of a person, so the version stays. */
export async function placeSites(
  tx: CompanyTx,
  companyId: string,
  ids: readonly string[],
  point: { readonly latitude: number; readonly longitude: number; readonly pinKind: PinKind },
): Promise<void> {
  await tx
    .update(site)
    .set(point)
    .where(and(eq(site.tenantId, companyId), inArray(site.id, [...ids]), isNull(site.latitude)));
}
