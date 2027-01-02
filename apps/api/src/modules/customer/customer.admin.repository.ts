import { Inject, Injectable } from '@nestjs/common';
import {
  type Db,
  dataRequest,
  event,
  lead,
  leadImport,
  leadImportRow,
  leadRules,
  notice,
  site,
} from '@raylinea/db';
import { and, eq, exists, inArray, isNotNull, isNull, lt, lte, or, sql } from 'drizzle-orm';
import { ADMIN_DB } from '../../common/db/admin.token';
import { isUnplaced } from './site-pin.repository';

/** What the clock asks of all companies at once, and the one way to take a person out of the log. */
@Injectable()
export class CustomerAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** The companies with a new lead that nobody tried to reach in time. */
  async withUnanswered(now: Date): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ id: lead.tenantId })
      .from(lead)
      .where(
        and(
          isNotNull(lead.answerDueAt),
          lte(lead.answerDueAt, now),
          isNull(lead.triedAt),
          isNull(lead.lateToldAt),
          isNull(lead.archivedAt),
          eq(lead.outcome, 'open'),
        ),
      );
    return rows.map(({ id }) => id);
  }

  /** The companies with a house of these days that has a town and no point on the map. */
  async withUnplaced(since: Date): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ id: site.tenantId })
      .from(site)
      .where(isUnplaced(since));
    return rows.map(({ id }) => id);
  }

  /** The companies that chose how long they keep who did not buy. */
  async withKeepTime(): Promise<string[]> {
    const rows = await this.db
      .select({ id: leadRules.tenantId })
      .from(leadRules)
      .where(isNotNull(leadRules.keepMonths));
    return rows.map(({ id }) => id);
  }

  /** The companies with rows of a sheet that nobody can take back any more. */
  async withOldSheets(before: Date): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ id: leadImportRow.tenantId })
      .from(leadImportRow)
      .innerJoin(leadImport, eq(leadImport.id, leadImportRow.importId))
      .where(lt(leadImport.updatedAt, before));
    return rows.map(({ id }) => id);
  }

  async withOpenRequests(): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ id: dataRequest.tenantId })
      .from(dataRequest)
      .where(and(isNull(dataRequest.answeredAt), isNotNull(dataRequest.answerBy)));
    return rows.map(({ id }) => id);
  }

  /** The log keeps that something happened, and no longer with whom. */
  async forget(companyId: string, customerIds: readonly string[]): Promise<void> {
    const ids = [...customerIds];
    if (ids.length === 0) return;
    const isTheirs = and(
      eq(event.tenantId, companyId),
      or(inArray(event.customerId, ids), inArray(event.subjectId, ids)),
    );
    await this.db.transaction(async (tx) => {
      await tx.delete(notice).where(
        and(
          eq(notice.tenantId, companyId),
          exists(
            tx
              .select({ one: sql`1` })
              .from(event)
              .where(and(isTheirs, eq(event.id, notice.eventId))),
          ),
        ),
      );
      await tx.update(event).set({ subjectLabel: null, changes: {}, facts: {} }).where(isTheirs);
    });
  }
}
