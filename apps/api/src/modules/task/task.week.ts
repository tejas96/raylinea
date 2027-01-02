import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { dayAfter, dayAt, instantOf, isFirstWorkday, timeAt } from '@raylinea/domain';
import { systemActor } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb } from '../../common/db/company-db';
import { rightHolders } from '../../common/db/right-holders';
import { hadSince, recordEvent } from '../../common/events/event.repository';
import { NoticeRules } from '../../common/notices/notice-rules';
import { TaskAdminRepository } from './task.admin.repository';
import { readWeek, readWeekPlace } from './task.week.repository';

/** Before most people begin: it is in the bell when they come. */
const FROM = '07:00';
/** Two are never nearer than this, whatever day the clock is told that it is. */
const DAYS_APART = 5;
/** As much of a title as a line with several of them holds. */
const TITLE_MAX = 40;

const sayOf = ({ title, who }: { readonly title: string; readonly who: string }) =>
  `${title.length > TITLE_MAX ? `${title.slice(0, TITLE_MAX).trimEnd()}…` : title} (${who})`;

/** On the first working day of its week, whoever sees the team hears once what is late, whose, and what is due. */
@Injectable()
export class TaskWeek implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(TaskAdminRepository) private readonly all: TaskAdminRepository,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
  ) {}

  onModuleInit(): void {
    this.clock.register({
      name: 'task.week',
      every: 'hour',
      due: (now) => this.all.withWeek(now),
      run: (companyId, now) => this.tell(companyId, now),
    });
    this.notices.register({
      name: 'task.week',
      kind: 'task.week',
      types: ['task.week'],
      to: ({ tenantId }, tx) => rightHolders(tx, tenantId, 'task.seeTeam'),
    });
  }

  private tell(companyId: string, now: Date): Promise<void> {
    return this.db.write(companyId, async (tx) => {
      const place = await readWeekPlace(tx, companyId);
      // Who works alone has all of it on the first page.
      if (place === null || place.people < 2) return;
      const today = dayAt(place, +now);
      if (!isFirstWorkday(today, place.country) || timeAt(place, +now) < FROM) return;
      const since = new Date(instantOf(place, dayAfter(today, -DAYS_APART), 0));
      if (await hadSince(tx, companyId, 'task.week', companyId, since)) return;
      const { until, late, due } = await readWeek(tx, companyId, today);
      if (late.count + due.count === 0) return;
      await recordEvent(tx, systemActor(companyId), {
        type: 'task.week',
        subject: { id: companyId, label: place.name },
        facts: {
          day: until,
          late: late.count,
          lateOnes: late.first.map(sayOf),
          due: due.count,
          dueOnes: due.first.map(sayOf),
        },
      });
    });
  }
}
