import { Inject, Injectable } from '@nestjs/common';
import { entitlement, type TenantPool } from '@raylinea/db';
import type { EntitlementLimitKind, EntitlementSource } from '@raylinea/domain';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { eq } from 'drizzle-orm';

export interface StoredEntitlement {
  readonly key: string;
  readonly limitKind: EntitlementLimitKind;
  readonly limitValue: number | null;
  readonly source: EntitlementSource;
}

/**
 * The hot-path read every gate makes: one company's limits, by the table's primary key,
 * on the tenant pool — the policy and the predicate both, so a gate can only ever read its own.
 */
@Injectable()
export class EntitlementRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  async limitsOf(tenantId: string): Promise<StoredEntitlement[]> {
    return this.db.withTenantTransaction(tenantId, (tx) =>
      tx
        .select({
          key: entitlement.entitlementKey,
          limitKind: entitlement.limitKind,
          limitValue: entitlement.limitValue,
          source: entitlement.source,
        })
        .from(entitlement)
        .where(eq(entitlement.tenantId, tenantId)),
    );
  }
}
