import { Inject, Injectable } from '@nestjs/common';
import { companyProfile, type Db, membership, role, session, tenant, uuidv7 } from '@raylinea/db';
import { isTypedName, LOG_DAYS_START, type MarketPack } from '@raylinea/domain';
import { and, eq, isNotNull, lte, sql } from 'drizzle-orm';
import type { EventActor, RequestTrace } from '../../common/auth/actor';
import { ADMIN_DB } from '../../common/db/admin.token';
import type { AnyTx } from '../../common/db/company-db';
import { hasNumbers } from '../../common/db/number-series.repository';
import { recordEvent } from '../../common/events/event.repository';
import { outboxIdsOf } from '../../common/temporal/outbox.repository';
import type { Person } from '../auth/auth.public';
import { startRolesOf } from '../role/role.public';

interface Founded {
  readonly companyId: string;
  readonly outboxIds: readonly string[];
}

/** What only the admin path can do: make a company, change its market, and delete it whole. */
@Injectable()
export class CompanyAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** A second send of the same name by the same person finds the company that the first one made. */
  async create(
    owner: Person,
    name: string,
    pack: MarketPack,
    trace: RequestTrace,
  ): Promise<Founded> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`company:${owner.id}`}))`);
      const own = await tx
        .select({ companyId: membership.tenantId, name: companyProfile.brandName })
        .from(membership)
        .innerJoin(companyProfile, eq(companyProfile.tenantId, membership.tenantId))
        .where(and(eq(membership.personId, owner.id), eq(membership.isOwner, true)));
      const same = own.find((company) => isTypedName(name, company.name));
      if (same !== undefined) return { companyId: same.companyId, outboxIds: [] };
      return this.found(tx, owner, name, pack, trace);
    });
  }

  private async found(
    tx: AnyTx,
    owner: Person,
    name: string,
    { market, formats }: MarketPack,
    trace: RequestTrace,
  ): Promise<Founded> {
    const now = new Date();
    const companyId = uuidv7();
    const memberId = uuidv7();
    const currencyCode = formats.currency;
    await tx
      .insert(tenant)
      .values({ id: companyId, marketCode: market, currencyCode, createdAt: now });
    const roles = startRolesOf(companyId, now);
    await tx.insert(role).values(roles);
    const ownerRole = roles.find(({ preset }) => preset === 'owner');
    if (ownerRole === undefined) throw new Error('there is no role for an owner');
    await tx.insert(membership).values({
      id: memberId,
      tenantId: companyId,
      personId: owner.id,
      roleId: ownerRole.id,
      isOwner: true,
      name: owner.name,
      email: owner.email,
      phoneE164: owner.phoneE164,
      mutedNotices: [],
      joinedAt: now,
      lastSeenAt: now,
      version: 1,
      updatedAt: now,
    });
    await tx.insert(companyProfile).values({
      tenantId: companyId,
      brandName: name,
      address: {},
      taxRegistrations: {},
      timeZone: formats.timeZone,
      measurementSystem: formats.measurementSystem,
      logDays: LOG_DAYS_START,
      version: 1,
      updatedAt: now,
      updatedBy: memberId,
    });
    const actor: EventActor = {
      kind: 'person',
      companyId,
      memberId,
      name: owner.name,
      roleName: 'owner',
      acting: null,
      trace,
    };
    await recordEvent(tx, actor, {
      type: 'company.created',
      subject: { id: companyId, label: name },
      facts: { marketCode: market, currencyCode },
    });
    return { companyId, outboxIds: outboxIdsOf(tx) };
  }

  /** `null` once a paper has a number: its amounts and its tax are of the old market. */
  async changeMarket(
    actor: EventActor,
    { market, formats }: MarketPack,
  ): Promise<readonly string[] | null> {
    const { companyId } = actor;
    return this.db.transaction(async (tx) => {
      // The first number of a series waits for this lock, so none is given in between.
      const [before] = await tx.select().from(tenant).where(eq(tenant.id, companyId)).for('update');
      if (before === undefined || (await hasNumbers(tx, companyId))) return null;
      if (before.marketCode === market) return [];
      await tx
        .update(tenant)
        .set({ marketCode: market, currencyCode: formats.currency })
        .where(eq(tenant.id, companyId));
      const [profile] = await tx
        .update(companyProfile)
        .set({
          timeZone: formats.timeZone,
          measurementSystem: formats.measurementSystem,
          // A number of the old market's tax office means nothing in the new one.
          taxRegistrations: {},
          version: sql`${companyProfile.version} + 1`,
          updatedAt: new Date(),
          updatedBy: actor.memberId,
        })
        .where(eq(companyProfile.tenantId, companyId))
        .returning({ name: companyProfile.brandName });
      await recordEvent(tx, actor, {
        type: 'company.marketChanged',
        subject: { id: companyId, label: profile?.name ?? null },
        changes: {
          marketCode: { from: before.marketCode, to: market },
          currencyCode: { from: before.currencyCode, to: formats.currency },
        },
      });
      return outboxIdsOf(tx);
    });
  }

  async dueForDeletion(now: Date): Promise<string[]> {
    const rows = await this.db
      .select({ id: companyProfile.tenantId })
      .from(companyProfile)
      .where(and(isNotNull(companyProfile.deleteAfter), lte(companyProfile.deleteAfter, now)));
    return rows.map(({ id }) => id);
  }

  /**
   * Deletes every row of a company whose time is over, whatever tables it stands in: a later table is
   * in it without a word here. The logins stay, because a person can work in other companies.
   */
  async erase(companyId: string, now: Date): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [profile] = await tx
        .select({ deleteAfter: companyProfile.deleteAfter })
        .from(companyProfile)
        .where(eq(companyProfile.tenantId, companyId))
        .for('update');
      if (profile?.deleteAfter == null || profile.deleteAfter > now) return false;
      await tx.execute(sql`set constraints all deferred`);
      await tx
        .update(session)
        .set({ activeTenantId: null, actingMembershipId: null })
        .where(eq(session.activeTenantId, companyId));
      const tables = (await tx.execute(sql`
        select c.table_name as name
        from information_schema.columns c
        join information_schema.tables t
          on t.table_schema = c.table_schema and t.table_name = c.table_name
        where c.table_schema = 'public' and c.column_name = 'tenant_id'
          and t.table_type = 'BASE TABLE'
        order by 1
      `)) as unknown as { name: string }[];
      for (const { name } of tables) {
        await tx.execute(sql`delete from ${sql.identifier(name)} where tenant_id = ${companyId}`);
      }
      await tx.delete(tenant).where(eq(tenant.id, companyId));
      return true;
    });
  }
}
