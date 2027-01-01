import { Inject, Injectable } from '@nestjs/common';
import type { Tenant } from '@raylinea/contracts';
import { type TenantPool, tenant } from '@raylinea/db/studio';
import type { UiLanguage } from '@raylinea/domain';
import { eq } from 'drizzle-orm';
import { TENANT_DB } from '../db/tenant.token';

export interface TenantRow {
  readonly id: string;
  readonly companyName: string;
  readonly city: string;
  readonly marketCode: string;
  readonly currencyCode: string;
  readonly defaultLanguage: UiLanguage;
  readonly timezone: string;
  readonly segment: Tenant['segment'];
  readonly typicalSystemKwp: string | null;
}

/** The company's own row, as the people in it read it. */
@Injectable()
export class CompanyRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  async me(tenantId: string): Promise<TenantRow | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select(tenantColumns())
        .from(tenant)
        .where(eq(tenant.id, tenantId))
        .limit(1);
      return row ?? null;
    });
  }
}

export function tenantColumns() {
  return {
    id: tenant.id,
    companyName: tenant.companyName,
    city: tenant.city,
    marketCode: tenant.marketCode,
    currencyCode: tenant.currencyCode,
    defaultLanguage: tenant.defaultLanguage,
    timezone: tenant.timezone,
    segment: tenant.segment,
    typicalSystemKwp: tenant.typicalSystemKwp,
  };
}
