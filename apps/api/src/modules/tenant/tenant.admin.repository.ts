import { Inject, Injectable } from '@nestjs/common';
import { type Db, membershipRole, tenant, tenantMembership, userAccount } from '@raylinea/db';
import { FOUNDER_ROLE, type UiLanguage } from '@raylinea/domain';
import { and, asc, eq, sql } from 'drizzle-orm';
import { type CreationKey, type Keyed, replayOf } from '../../common/creation-key';
import { ADMIN_DB } from '../../common/db/admin.token';
import { lockCreationKey } from '../../common/db/creation-key-lock';

export interface TenantRow {
  readonly id: string;
  readonly companyName: string;
  readonly city: string;
  readonly marketCode: string;
  readonly currencyCode: string;
  readonly defaultLanguage: UiLanguage;
  readonly timezone: string;
}

/**
 * The two writes that cross tenancy by nature, so they ride the admin pool: company signup —
 * the tenant, the owner membership and the owner role in ONE transaction, so the signer is EPC
 * Owner from the first moment — and the likely-existing-workspace read a
 * signup steers on before it has a tenant to be scoped by.
 */
/** What the steer can meaningfully show; a match beyond this changes no decision. */
const SIMILAR_TENANT_CEILING = 25;

@Injectable()
export class TenantAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async createWithOwner(input: {
    companyName: string;
    city: string;
    marketCode: string;
    currencyCode: string;
    defaultLanguage: UiLanguage;
    timezone: string;
    ownerUserId: string;
    ownerName: string;
    now: number;
    key: CreationKey | null;
  }): Promise<Keyed<TenantRow>> {
    const now = new Date(input.now);
    const { key } = input;
    return this.db.transaction(async (tx) => {
      // A signup retried with its key answers with the company the first send made;
      // the fingerprint binds the signer, so another person's key never reaches this company.
      if (key !== null) {
        await lockCreationKey(tx, key);
        const [made] = await tx
          .select({ ...tenantColumns(), fingerprint: tenant.creationFingerprint })
          .from(tenant)
          .where(eq(tenant.creationKey, key.key))
          .limit(1);
        if (made) {
          const { fingerprint, ...row } = made;
          return replayOf(row, fingerprint, key);
        }
      }
      const [created] = await tx
        .insert(tenant)
        .values({
          companyName: input.companyName,
          city: input.city,
          marketCode: input.marketCode,
          currencyCode: input.currencyCode,
          defaultLanguage: input.defaultLanguage,
          timezone: input.timezone,
          createdAt: now,
          creationKey: key?.key,
          creationFingerprint: key?.fingerprint,
        })
        .returning(tenantColumns());
      if (!created) throw new Error('tenant insert returned no row');
      const [membership] = await tx
        .insert(tenantMembership)
        .values({
          tenantId: created.id,
          userAccountId: input.ownerUserId,
          status: 'active',
          lastActiveAt: now,
          authorizationVersion: 0,
          createdAt: now,
        })
        .returning({ id: tenantMembership.id });
      if (!membership) throw new Error('tenant_membership insert returned no row');
      await tx
        .insert(membershipRole)
        .values({ tenantId: created.id, membershipId: membership.id, rolePreset: FOUNDER_ROLE });
      // The signer's name is a signup fact; it lands on the account with the company.
      // Only when it differs: an unchanged name taking the row lock would hold it for the rest
      // of this transaction, and every signup by the same person would queue behind it.
      await tx
        .update(userAccount)
        .set({ name: input.ownerName })
        .where(
          and(
            eq(userAccount.id, input.ownerUserId),
            sql`${userAccount.name} is distinct from ${input.ownerName}`,
          ),
        );
      return { outcome: 'created', row: created };
    });
  }

  /**
   * Workspaces with this exact company name and city — the request-to-join steer.
   * Oldest first, so the steer and the request it leads to name the same company. Bounded: the
   * steer shows a handful and a common name in a large city could match many, so the query stops
   * rather than reading every match to render three.
   */
  async similar(companyName: string, city: string): Promise<TenantRow[]> {
    return this.db
      .select(tenantColumns())
      .from(tenant)
      .where(
        and(
          eq(sql`lower(${tenant.companyName})`, sql`lower(${companyName})`),
          eq(sql`lower(${tenant.city})`, sql`lower(${city})`),
        ),
      )
      .orderBy(asc(tenant.createdAt), asc(tenant.id))
      .limit(SIMILAR_TENANT_CEILING);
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
  };
}
