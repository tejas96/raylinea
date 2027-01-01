import { Inject, Injectable } from '@nestjs/common';
import { type TenantPool, tenantMembership, userAccount } from '@raylinea/db/studio';
import { and, asc, eq, isNotNull, sql } from 'drizzle-orm';
import { companyPeople } from '../db/company-people';
import { TENANT_DB } from '../db/tenant.token';

/**
 * The company's active owners by name, for any member: names only, never a phone. The window count
 * runs over the same `where` before the limit, so the total can never drift from the names.
 */
@Injectable()
export class CompanyOwnersRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  async owners(
    tenantId: string,
    shown: number,
  ): Promise<{ readonly names: readonly string[]; readonly total: number }> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const rows = await tx
        .select({ name: userAccount.name, total: sql<number>`count(*) over ()`.mapWith(Number) })
        .from(tenantMembership)
        .innerJoin(userAccount, eq(userAccount.id, tenantMembership.userAccountId))
        .where(
          and(
            eq(tenantMembership.tenantId, tenantId),
            companyPeople().isOwner(),
            eq(tenantMembership.status, 'active'),
            isNotNull(userAccount.name),
          ),
        )
        .orderBy(asc(userAccount.name), asc(tenantMembership.id))
        .limit(shown);
      return {
        names: rows.flatMap((row) => (row.name === null ? [] : [row.name])),
        total: rows[0]?.total ?? 0,
      };
    });
  }
}
