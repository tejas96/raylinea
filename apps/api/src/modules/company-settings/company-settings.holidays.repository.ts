import { isDeepStrictEqual } from 'node:util';
import { Inject, Injectable } from '@nestjs/common';
import { type TenantPool, type TenantScopedDb, tenantHoliday } from '@raylinea/db';
import type { TenantHoliday } from '@raylinea/domain';
import { memberAct, recordAuditEntry } from '@raylinea/server/audit';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, asc, eq, notInArray } from 'drizzle-orm';

/** The company's own holidays: its additions to the market's calendar, whose days are never here. */
@Injectable()
export class HolidaysRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  async read(tenantId: string): Promise<TenantHoliday[]> {
    return this.db.withTenantTransaction(tenantId, (tx) => holidaysOf(tx, tenantId));
  }

  /** The list replaced whole. One equal to what is stored writes and records nothing. */
  async replace(
    tenantId: string,
    holidays: readonly TenantHoliday[],
    act: Act,
  ): Promise<TenantHoliday[]> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const stored = await holidaysOf(tx, tenantId);
      const sent = [...holidays].sort((a, b) => a.date.localeCompare(b.date));
      if (isDeepStrictEqual(stored, sent)) return stored;
      const kept = holidays.map((holiday) => holiday.date);
      await tx
        .delete(tenantHoliday)
        .where(
          kept.length === 0
            ? eq(tenantHoliday.tenantId, tenantId)
            : and(eq(tenantHoliday.tenantId, tenantId), notInArray(tenantHoliday.date, kept)),
        );
      for (const holiday of holidays) {
        await tx
          .insert(tenantHoliday)
          .values({ tenantId, ...holiday, createdAt: new Date(act.now) })
          .onConflictDoUpdate({
            target: [tenantHoliday.tenantId, tenantHoliday.date],
            set: { label: holiday.label },
          });
      }
      await recordAuditEntry(
        tx,
        memberAct('settings.holidays_changed', tenantId, { kind: 'tenant', ref: tenantId }, act),
      );
      return holidaysOf(tx, tenantId);
    });
  }
}

async function holidaysOf(tx: TenantScopedDb, tenantId: string): Promise<TenantHoliday[]> {
  return tx
    .select({ date: tenantHoliday.date, label: tenantHoliday.label })
    .from(tenantHoliday)
    .where(eq(tenantHoliday.tenantId, tenantId))
    .orderBy(asc(tenantHoliday.date));
}
