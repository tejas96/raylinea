import { Inject, Injectable } from '@nestjs/common';
import { companyProfile, type Db, event, notice } from '@raylinea/db';
import { and, eq, exists, sql } from 'drizzle-orm';
import { systemActor } from '../../common/auth/actor';
import { ADMIN_DB } from '../../common/db/admin.token';
import { recordEvent } from '../../common/events/event.repository';

const isOver = (now: Date) =>
  sql`${event.at} < ${now.toISOString()}::timestamptz - make_interval(days => ${companyProfile.logDays})`;

/** The log only grows for everybody else: its old lines go by this path alone. */
@Injectable()
export class EventAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  async withOld(now: Date): Promise<string[]> {
    const rows = await this.db
      .select({ id: companyProfile.tenantId })
      .from(companyProfile)
      .where(
        exists(
          this.db
            .select({ id: event.id })
            .from(event)
            .where(and(eq(event.tenantId, companyProfile.tenantId), isOver(now))),
        ),
      );
    return rows.map(({ id }) => id);
  }

  /** Deletes what is older than the company keeps, and writes down how much it was. */
  async clear(companyId: string, now: Date): Promise<void> {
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
        .where(and(eq(event.tenantId, companyId), sql`${event.at} < ${before}`));
      if (count === 0) return;
      await recordEvent(tx, systemActor(companyId), {
        type: 'log.cleared',
        subject: { id: companyId, label: profile.name },
        facts: { count, days: profile.logDays },
      });
    });
  }
}
