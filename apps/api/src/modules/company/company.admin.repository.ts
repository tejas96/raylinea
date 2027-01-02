import { Inject, Injectable } from '@nestjs/common';
import {
  companyAccount,
  companyProfile,
  companyRegistration,
  type Db,
  membership,
  numberFormat,
  numberSeries,
  role,
  session,
  tenant,
  uuidv7,
} from '@raylinea/db';
import {
  addressIn,
  changesBetween,
  DATE_FORMS,
  isTypedName,
  LOG_DAYS_START,
  type MarketPack,
  type OwnRules,
  type PlainValue,
} from '@raylinea/domain';
import { and, eq, isNotNull, isNull, lte, ne, or, sql } from 'drizzle-orm';
import type { EventActor, RequestTrace } from '../../common/auth/actor';
import { ADMIN_DB } from '../../common/db/admin.token';
import type { AnyTx } from '../../common/db/company-db';
import { hasNumbers, lockNumbers } from '../../common/db/number-series.repository';
import { nextVersion } from '../../common/db/versions';
import { recordEvent } from '../../common/events/event.repository';
import { outboxIdsOf } from '../../common/temporal/outbox.repository';
import { endOpenings, type Person } from '../auth/auth.public';
import { startRolesOf } from '../role/role.public';
import { changeProfile, lockProfile } from './company.repository';

/** The pack as the company will read it, and what it chose itself: `null` where its country has a pack. */
export interface ChosenMarket {
  readonly pack: MarketPack;
  readonly own: OwnRules | null;
}

interface Founded {
  readonly companyId: string;
  readonly outboxIds: readonly string[];
}

/** What the two rows of a company hold of its market. */
function storedMarket({ pack: { market, formats }, own }: ChosenMarket) {
  return {
    place: {
      marketCode: market,
      countryCode: own?.countryCode ?? null,
      currencyCode: formats.currency,
    },
    rules: {
      measurementSystem: formats.measurementSystem,
      taxName: own?.taxName ?? null,
      taxRate: own?.taxRate ?? null,
      dateForm: DATE_FORMS.find((form) => form === own?.dateForm) ?? null,
    },
  };
}

/** What of the profile meant something in the old market alone is gone: its numbers, and its money year. */
const startIn = ({ formats, address }: MarketPack, before: Readonly<Record<string, string>>) => ({
  timeZone: formats.timeZone,
  taxRegistrations: {},
  companyNumbers: {},
  hasNoTaxNumber: false,
  answeredDoubts: [],
  moneyYearStartMonth: null,
  address: addressIn(address, before),
});

/** No number is given yet, and a format can break the new market's rule for an invoice. */
async function startAnew(tx: AnyTx, companyId: string): Promise<void> {
  await tx.delete(numberFormat).where(eq(numberFormat.tenantId, companyId));
  await tx.delete(numberSeries).where(eq(numberSeries.tenantId, companyId));
  await tx.delete(companyRegistration).where(eq(companyRegistration.tenantId, companyId));
  await tx.delete(companyAccount).where(eq(companyAccount.tenantId, companyId));
}

/** What only the admin path can do: make a company, change its market, and delete it whole. */
@Injectable()
export class CompanyAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** A second send of the same name by the same person finds the company that the first one made. */
  async create(
    owner: Person,
    start: { readonly name: string; readonly timeZone: string },
    market: ChosenMarket,
    trace: RequestTrace,
  ): Promise<Founded> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`company:${owner.id}`}))`);
      const own = await tx
        .select({ companyId: membership.tenantId, name: companyProfile.brandName })
        .from(membership)
        .innerJoin(companyProfile, eq(companyProfile.tenantId, membership.tenantId))
        .where(and(eq(membership.personId, owner.id), eq(membership.isOwner, true)));
      const same = own.find((company) => isTypedName(start.name, company.name));
      if (same !== undefined) return { companyId: same.companyId, outboxIds: [] };
      return this.found(tx, owner, start, market, trace);
    });
  }

  private async found(
    tx: AnyTx,
    owner: Person,
    { name, timeZone }: { readonly name: string; readonly timeZone: string },
    { pack, own }: ChosenMarket,
    trace: RequestTrace,
  ): Promise<Founded> {
    const now = new Date();
    const companyId = uuidv7();
    const memberId = uuidv7();
    const { place, rules } = storedMarket({ pack, own });
    await tx.insert(tenant).values({ id: companyId, ...place, createdAt: now });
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
      timeZone,
      ...rules,
      logDays: LOG_DAYS_START,
      version: 1,
      updatedAt: now,
      updatedBy: memberId,
    });
    await endOpenings(tx, [owner.id], null);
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
      facts: { ...place },
    });
    return { companyId, outboxIds: outboxIdsOf(tx) };
  }

  /**
   * `null` once a paper has a number: its amounts and its tax are of the old market. Who stays in the same
   * country, and only said its currency or its tax wrong, keeps everything else.
   */
  async changeMarket(
    actor: EventActor,
    { pack, own }: ChosenMarket,
  ): Promise<readonly string[] | null> {
    const { companyId } = actor;
    const { place, rules } = storedMarket({ pack, own });
    return this.db.transaction(async (tx) => {
      await lockNumbers(tx, companyId);
      const [market] = await tx.select().from(tenant).where(eq(tenant.id, companyId)).for('update');
      if (market === undefined || (await hasNumbers(tx, companyId))) return null;
      const before = { ...market, ...(await lockProfile(tx, companyId)) };
      const changes = changesBetween(before as unknown as Record<string, PlainValue>, {
        ...place,
        ...rules,
      });
      if (Object.keys(changes).length === 0) return [];
      const isSamePlace =
        before.marketCode === place.marketCode && before.countryCode === place.countryCode;
      await tx.update(tenant).set(place).where(eq(tenant.id, companyId));
      if (!isSamePlace) await startAnew(tx, companyId);
      await changeProfile(tx, companyId, {
        ...rules,
        ...(isSamePlace ? {} : startIn(pack, before.address)),
        ...nextVersion(before, actor),
      });
      await recordEvent(tx, actor, {
        type: isSamePlace ? 'company.changed' : 'company.marketChanged',
        subject: { id: companyId, label: before.brandName },
        changes,
      });
      return outboxIdsOf(tx);
    });
  }

  /** The companies with a licence that ends up to a day and that nobody was told of yet. */
  async isThere(companyId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: companyProfile.tenantId })
      .from(companyProfile)
      .where(eq(companyProfile.tenantId, companyId));
    return rows.length > 0;
  }

  async withEndingRegistration(upTo: string): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ id: companyRegistration.tenantId })
      .from(companyRegistration)
      .where(
        and(
          isNotNull(companyRegistration.validUntil),
          lte(companyRegistration.validUntil, upTo),
          or(
            isNull(companyRegistration.remindedFor),
            ne(companyRegistration.remindedFor, companyRegistration.validUntil),
          ),
        ),
      );
    return rows.map(({ id }) => id);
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
   *
   * `removeFiles` takes the bytes away while the profile is held: after the decision is sure, and before
   * the rows are gone, or nobody would know of the bytes any more.
   */
  async erase(companyId: string, now: Date, removeFiles: () => Promise<void>): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      const [profile] = await tx
        .select({ deleteAfter: companyProfile.deleteAfter })
        .from(companyProfile)
        .where(eq(companyProfile.tenantId, companyId))
        .for('update');
      if (profile?.deleteAfter == null || profile.deleteAfter > now) return false;
      await removeFiles();
      await tx.execute(sql`set constraints all deferred`);
      await tx
        .update(session)
        .set({ activeTenantId: null, actingMembershipId: null, lookingMembershipId: null })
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
