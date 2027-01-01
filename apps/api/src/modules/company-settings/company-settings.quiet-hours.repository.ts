import { Inject, Injectable } from '@nestjs/common';
import { notificationSettings, type TenantPool, type TenantScopedDb, tenant } from '@raylinea/db';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { eq } from 'drizzle-orm';

/** The window as the table holds it — `HH:MM:SS`, or null where no row exists — on the company's clock. */
export interface StoredQuietHours {
  readonly start: string | null;
  readonly end: string | null;
  readonly marketCode: string;
  readonly timezone: string;
}

/**
 * The company's own quiet window.
 *
 * No row is the MARKET's default, resolved by the service from the pack — so a company that has
 * never set a window stores nothing, and no number is written here.
 */
@Injectable()
export class QuietHoursRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** `null` where the company itself is not visible. */
  async read(tenantId: string): Promise<StoredQuietHours | null> {
    return this.db.withTenantTransaction(tenantId, (tx) => storedIn(tx, tenantId));
  }

  /** An upsert over the one row per company: two devices setting it at once settle on one. */
  async save(
    tenantId: string,
    window: { start: string; end: string },
  ): Promise<StoredQuietHours | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const values = { quietHoursStart: window.start, quietHoursEnd: window.end };
      await tx
        .insert(notificationSettings)
        .values({ tenantId, ...values })
        .onConflictDoUpdate({ target: notificationSettings.tenantId, set: values });
      return storedIn(tx, tenantId);
    });
  }
}

async function storedIn(tx: TenantScopedDb, tenantId: string): Promise<StoredQuietHours | null> {
  const [row] = await tx
    .select({
      start: notificationSettings.quietHoursStart,
      end: notificationSettings.quietHoursEnd,
      marketCode: tenant.marketCode,
      timezone: tenant.timezone,
    })
    .from(tenant)
    .leftJoin(notificationSettings, eq(notificationSettings.tenantId, tenant.id))
    .where(eq(tenant.id, tenantId));
  return row ?? null;
}
