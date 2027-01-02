import { Inject, Injectable } from '@nestjs/common';
import { companyProfile, type Db, event, notice, tenant } from '@raylinea/db';
import { PROOF_EVENT_TYPES } from '@raylinea/domain';
import { and, eq, exists, lt, notInArray, or, sql } from 'drizzle-orm';
import { systemActor } from '../../common/auth/actor';
import { ADMIN_DB } from '../../common/db/admin.token';
import { marketColumns, marketOf } from '../../common/db/company-market';
import { recordEvent } from '../../common/events/event.repository';

const isProof = [...PROOF_EVENT_TYPES];

/** The log only grows for everybody else: its old lines go by this path alone. */
@Injectable()
export class EventAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async withOld(now: Date): Promise<string[]> {
    const isOver = sql`${event.at} < ${now.toISOString()}::timestamptz - make_interval(days => ${companyProfile.logDays})`;
    const rows = await this.db
      .select({ id: companyProfile.tenantId })
      .from(companyProfile)
      .where(
        exists(
          this.db
            .select({ id: event.id })
            .from(event)
            .where(and(eq(event.tenantId, companyProfile.tenantId), isOver)),
        ),
      );
    return rows.map(({ id }) => id);
  }

  async companyOf(companyId: string) {
    const [row] = await this.db
      .select({
        ...marketColumns,
        timeZone: companyProfile.timeZone,
        moneyYearStartMonth: companyProfile.moneyYearStartMonth,
      })
      .from(tenant)
      .innerJoin(companyProfile, eq(companyProfile.tenantId, tenant.id))
      .where(eq(tenant.id, companyId));
    if (row === undefined) throw new Error('a company has no profile');
    const { timeZone, moneyYearStartMonth } = row;
    return { market: marketOf(row), timeZone, moneyYearStartMonth };
  }

  /**
   * Deletes what is older than the company keeps, and writes down how much it was. A line about money or a
   * paper also has to be older than `provenSince`: the law asks for it longer than most companies choose.
   */
  async clear(companyId: string, now: Date, provenSince: Date): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [profile] = await tx
        .select({ logDays: companyProfile.logDays, name: companyProfile.brandName })
        .from(companyProfile)
        .where(eq(companyProfile.tenantId, companyId));
      if (profile === undefined) return;
      const before = sql`${now.toISOString()}::timestamptz - make_interval(days => ${profile.logDays})`;
      await tx
        .delete(notice)
        .where(and(eq(notice.tenantId, companyId), sql`${notice.createdAt} < ${before}`));
      const { count } = await tx
        .delete(event)
        .where(
          and(
            eq(event.tenantId, companyId),
            sql`${event.at} < ${before}`,
            or(notInArray(event.type, isProof), lt(event.at, provenSince)),
          ),
        );
      if (count === 0) return;
      await recordEvent(tx, systemActor(companyId), {
        type: 'log.cleared',
        subject: { id: companyId, label: profile.name },
        facts: { count, days: profile.logDays },
      });
    });
  }
}
