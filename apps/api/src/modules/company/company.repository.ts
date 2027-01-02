import { companyProfile, event, file, membership } from '@raylinea/db';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import type { CompanyTx } from '../../common/db/company-db';
import { foundOne } from '../../common/db/found-one';

export type ProfileRow = typeof companyProfile.$inferSelect;

/** The profile, held until the transaction ends. */
export async function lockProfile(tx: CompanyTx, companyId: string): Promise<ProfileRow> {
  const rows = await tx
    .select()
    .from(companyProfile)
    .where(eq(companyProfile.tenantId, companyId))
    .for('update');
  return foundOne(rows);
}

export async function changeProfile(
  tx: CompanyTx,
  companyId: string,
  values: Partial<ProfileRow>,
): Promise<ProfileRow> {
  const rows = await tx
    .update(companyProfile)
    .set(values)
    .where(eq(companyProfile.tenantId, companyId))
    .returning();
  return foundOne(rows);
}

/** The last time somebody asked for all data, and the last file that came of it. */
export async function readDownload(tx: CompanyTx, companyId: string) {
  const [asked] = await tx
    .select({ at: event.at, id: event.id })
    .from(event)
    .where(and(eq(event.tenantId, companyId), eq(event.type, 'company.downloadAsked')))
    .orderBy(desc(event.at))
    .limit(1);
  const [made] = await tx
    .select({ id: file.id, at: file.uploadedAt })
    .from(file)
    .where(and(eq(file.tenantId, companyId), eq(file.kind, 'companyDownload')))
    .orderBy(desc(file.uploadedAt))
    .limit(1);
  return { asked: asked ?? null, made: made ?? null };
}

/** How far the download of one request came: the file takes the event's id, and a second event says that it is there. */
export async function readDownloadOf(tx: CompanyTx, companyId: string, askedId: string) {
  const isFile = and(eq(file.tenantId, companyId), eq(file.id, askedId));
  const isNews = and(
    eq(event.tenantId, companyId),
    eq(event.type, 'company.downloadReady'),
    sql`${event.facts} ->> 'fileId' = ${askedId}`,
  );
  const [files, news] = [await tx.$count(file, isFile), await tx.$count(event, isNews)];
  return { isMade: files > 0, isTold: news > 0 };
}

export async function activeMemberIds(tx: CompanyTx, companyId: string): Promise<string[]> {
  const rows = await tx
    .select({ id: membership.id })
    .from(membership)
    .where(and(eq(membership.tenantId, companyId), isNull(membership.offAt)));
  return rows.map(({ id }) => id);
}

export async function ownerIds(tx: CompanyTx, companyId: string): Promise<string[]> {
  const rows = await tx
    .select({ id: membership.id })
    .from(membership)
    .where(and(eq(membership.tenantId, companyId), eq(membership.isOwner, true)));
  return rows.map(({ id }) => id);
}
