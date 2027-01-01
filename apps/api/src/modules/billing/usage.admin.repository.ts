import { Inject, Injectable } from '@nestjs/common';
import { type Db, file, storageGaugeSnapshot, tenant } from '@raylinea/db';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';
import { and, asc, eq, gt, inArray, isNotNull, sql } from 'drizzle-orm';

/** The nightly gauge, across every company. It never updates a row; a repeat is a no-op on the table's own key. */
@Injectable()
export class UsageAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** One page of company ids, in id order after `after`, for the nightly gauge to weigh. */
  async companyPage(after: string | null, size: number): Promise<string[]> {
    const page = await this.db
      .select({ id: tenant.id })
      .from(tenant)
      .where(after === null ? undefined : gt(tenant.id, after))
      .orderBy(asc(tenant.id))
      .limit(size);
    return page.map(({ id }) => id);
  }

  /**
   * Weighs the named companies in one statement: each one's confirmed uploads summed on
   * `file_tenant_subject_idx`, 0 for a company with none. A document the platform made — an
   * invoice's PDF, no uploader — weighs nothing: a company is never billed for our own invoices. A second run on the same `snapshotDate`
   * writes nothing.
   */
  async weigh(ids: readonly string[], snapshotDate: string, takenAt: Date): Promise<void> {
    if (ids.length === 0) return;
    const weights = this.db
      .select({
        tenantId: tenant.id,
        snapshotDate: sql<string>`${snapshotDate}::date`.as('snapshot_date'),
        gaugeBytes: sql<number>`coalesce(sum(${file.byteSize}), 0)`.as('gauge_bytes'),
        takenAt: sql<Date>`${takenAt.toISOString()}::timestamptz`.as('taken_at'),
      })
      .from(tenant)
      .leftJoin(
        file,
        and(eq(file.tenantId, tenant.id), isNotNull(file.uploadedAt), isNotNull(file.uploadedBy)),
      )
      .where(inArray(tenant.id, [...ids]))
      .groupBy(tenant.id);
    await this.db.insert(storageGaugeSnapshot).select(weights).onConflictDoNothing();
  }
}
