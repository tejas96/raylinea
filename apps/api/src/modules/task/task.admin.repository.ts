import { Inject, Injectable } from '@nestjs/common';
import { type Db, task } from '@raylinea/db';
import { dayAfter, dayAt } from '@raylinea/domain';
import { and, isNull, lte } from 'drizzle-orm';
import { ADMIN_DB } from '../../common/db/admin.token';

const WEEK_DAYS = 7;

@Injectable()
export class TaskAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** The companies with a reminder to give now. */
  async withDue(now: Date): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ companyId: task.tenantId })
      .from(task)
      .where(
        and(
          lte(task.remindAt, now),
          isNull(task.remindedAt),
          isNull(task.doneAt),
          isNull(task.archivedAt),
        ),
      );
    return rows.map(({ companyId }) => companyId);
  }

  /** The companies with something late, or due within a week and a day: theirs can begin a day later. */
  async withWeek(now: Date): Promise<string[]> {
    const until = dayAfter(dayAt({ timeZone: 'UTC' }, +now), WEEK_DAYS);
    const rows = await this.db
      .selectDistinct({ companyId: task.tenantId })
      .from(task)
      .where(and(lte(task.dueOn, until), isNull(task.doneAt), isNull(task.archivedAt)));
    return rows.map(({ companyId }) => companyId);
  }
}
