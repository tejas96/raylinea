import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { HomeLine } from '@raylinea/contracts';
import { dayAt, mayTakeWork } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { memberNames } from '../../common/db/versions';
import { HomeLines, HomeSteps, WaitingCounts } from '../../common/home/home-sources';
import { dueTasks, hasTasks } from './task.home.repository';
import { countTasks, type TaskRow } from './task.repository';

const uses = (actor: Actor) => mayTakeWork('task', actor);
const NONE = { late: 0, today: 0, others: 0, tomorrow: 0, noDay: 0 };

/** What the first page and the menu know of to-dos. */
@Injectable()
export class TaskHome implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(HomeSteps) private readonly steps: HomeSteps,
    @Inject(HomeLines) private readonly lines: HomeLines,
    @Inject(WaitingCounts) private readonly waiting: WaitingCounts,
  ) {}

  onModuleInit(): void {
    this.steps.register({
      name: 'task.first',
      isFor: uses,
      isDone: (tx, actor) => hasTasks(tx, actor.companyId),
    });
    this.lines.register({
      name: 'task',
      read: async (tx, actor, limit) =>
        uses(actor) ? linesOf(tx, actor, limit) : { lines: [], counts: NONE },
    });
    this.waiting.register({
      name: 'tasks',
      read: async (tx, actor) => {
        const { late, today } = uses(actor)
          ? await countTasks(tx, actor, { view: 'mine' }, dayAt(actor, Date.now()))
          : NONE;
        // As the first page counts them: two numbers for one day make a person look for the difference.
        return { count: late + today, isLate: late > 0 };
      },
    });
  }
}

/** My own that are late or due today, and the same of those that I gave to somebody else. */
async function linesOf(tx: CompanyTx, actor: Actor, limit: number) {
  const today = dayAt(actor, Date.now());
  const own = await dueTasks(tx, actor, 'mine', today, limit);
  const given = await dueTasks(tx, actor, 'given', today, limit);
  const mine = await countTasks(tx, actor, { view: 'mine' }, today);
  const others = await countTasks(tx, actor, { view: 'given' }, today);
  const names = await memberNames(tx, actor.companyId, [
    ...own.map(({ giverId }) => giverId),
    ...given.map(({ assigneeId }) => assigneeId),
  ]);
  const nameOf = (id: string | null) => (id === null ? null : (names.get(id) ?? null));
  const lineOf = (row: TaskRow): Omit<HomeLine, 'kind' | 'group' | 'personName'> => ({
    id: row.id,
    subject: { kind: 'task', id: row.id, label: row.title },
    detail: row.note,
    day: row.dueOn,
    time: row.dueTime?.slice(0, 'HH:mm'.length) ?? null,
  });
  return {
    lines: [
      ...own.map((row) => ({
        ...lineOf(row),
        kind: 'task.mine' as const,
        group: row.dueOn !== null && row.dueOn < today ? ('late' as const) : ('today' as const),
        personName: row.giverId === actor.memberId ? null : nameOf(row.giverId),
      })),
      ...given.map((row) => ({
        ...lineOf(row),
        kind: 'task.given' as const,
        group: 'others' as const,
        personName: nameOf(row.assigneeId),
      })),
    ],
    counts: {
      late: mine.late,
      today: mine.today,
      others: others.late + others.today,
      tomorrow: mine.tomorrow,
      noDay: mine.noDate,
    },
  };
}
