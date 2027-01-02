import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { dayAt, type EventFacts, taskRemindAt } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { type EventActor, systemActor } from '../../common/auth/actor';
import { ClockJobs } from '../../common/clock/clock-jobs';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { rightHolders } from '../../common/db/right-holders';
import type { StoredEvent } from '../../common/db/stored-event';
import { memberNames, nextVersion } from '../../common/db/versions';
import { recordEvent } from '../../common/events/event.repository';
import { EventListeners } from '../../common/events/event-listeners';
import { FactSources } from '../../common/facts/fact-sources';
import { NoticeRules } from '../../common/notices/notice-rules';
import { PersonalData } from '../../common/personal-data/personal-data';
import { SearchSources } from '../../common/search/search-sources';
import { Subjects } from '../../common/subjects/subjects';
import { OpenWork } from '../../common/work/open-work';
import { readProfile } from '../auth/auth.public';
import { TaskAdminRepository } from './task.admin.repository';
import { taskFacts } from './task.facts';
import { TaskKinds } from './task.kinds';
import { clearTasksOf, countTasksOf, tasksOf } from './task.of-customer.repository';
import {
  changeTask,
  countOpenOf,
  findTasks,
  lockOpenOf,
  lockWithDay,
  readTasks,
  type TaskRow,
  takeDue,
} from './task.repository';

const idOf = (fact: EventFacts[string] | undefined) => (typeof fact === 'string' ? fact : null);

const dayIn = (value: unknown) => (typeof value === 'string' ? value : null);

/** Everything that ties to-dos to the rest: the bell, the clock, the search, a person who leaves. */
@Injectable()
export class TaskLinks implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(TaskAdminRepository) private readonly all: TaskAdminRepository,
    @Inject(ClockJobs) private readonly clock: ClockJobs,
    @Inject(EventListeners) private readonly listeners: EventListeners,
    @Inject(NoticeRules) private readonly notices: NoticeRules,
    @Inject(SearchSources) private readonly search: SearchSources,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(OpenWork) private readonly openWork: OpenWork,
    @Inject(FactSources) private readonly facts: FactSources,
    @Inject(TaskKinds) private readonly kinds: TaskKinds,
    @Inject(PersonalData) private readonly data: PersonalData,
  ) {}

  onModuleInit(): void {
    this.registerNotices();
    this.subjects.register({
      name: 'task',
      read: async (tx, actor, ids) =>
        namedAll(tx, actor, this.subjects, await readTasks(tx, actor, ids)),
    });
    this.data.register({
      name: 'task',
      kept: async (tx, companyId, customerId) => [
        { what: 'tasks', count: await countTasksOf(tx, companyId, customerId), stays: false },
      ],
      take: async (tx, companyId, customerId) => ({
        tasks: await tasksOf(tx, companyId, customerId),
      }),
      clear: clearTasksOf,
    });
    this.facts.register({ name: 'task', read: taskFacts });
    this.search.register({
      name: 'task',
      find: async (tx, actor, text, limit) => {
        if (!actor.rights.has('task.use') || actor.hiddenPages.has('tasks')) return [];
        return (await findTasks(tx, actor, text, limit)).map(({ id, title, dueOn }) => ({
          kind: 'task',
          id,
          label: title,
          detail: null,
          day: dueOn,
        }));
      },
    });
    this.openWork.register({
      name: 'task',
      count: countOpenOf,
      handOver: (tx, actor, fromId, toId) => this.handOver(tx, actor, fromId, toId),
    });
    this.clock.register({
      name: 'task.remind',
      every: 'minute',
      due: (now) => this.all.withDue(now),
      run: (companyId, now) => this.remind(companyId, now),
    });
    this.listeners.register({
      name: 'task.followClock',
      types: ['company.changed', 'company.marketChanged'],
      handle: (event) => this.followClock(event),
    });
  }

  private registerNotices(): void {
    this.notices.register({
      name: 'task.given',
      kind: 'task.given',
      types: ['task.created', 'task.changed'],
      // Work that was handed over as a whole is told of once (`team.workHandedOver`).
      to: async ({ type, changes, facts }) =>
        (type === 'task.created' || changes.assignee !== undefined) && facts.isHandedOver !== true
          ? [idOf(facts.assigneeId)]
          : [],
    });
    this.notices.register({
      name: 'task.due',
      kind: 'task.due',
      types: ['task.due'],
      to: async ({ facts }) => [idOf(facts.assigneeId)],
    });
    this.notices.register({
      name: 'task.givenDue',
      kind: 'task.givenDue',
      types: ['task.due'],
      to: async ({ facts }) => [idOf(facts.giverId)],
    });
    // Whoever sees the work of the team, and is not told of it as the one who does it or gave it.
    this.notices.register({
      name: 'task.teamDue',
      kind: 'task.teamDue',
      types: ['task.due'],
      to: ({ tenantId }, tx) => rightHolders(tx, tenantId, 'task.seeTeam'),
    });
    this.notices.register({
      name: 'task.done',
      kind: 'task.done',
      types: ['task.done'],
      to: async ({ facts }) => [idOf(facts.giverId)],
    });
    // Who gave a job and who does it hear what the other does with it.
    const both = async ({ facts }: StoredEvent) => [idOf(facts.giverId), idOf(facts.assigneeId)];
    this.notices.register({
      name: 'task.commented',
      kind: 'task.commented',
      types: ['task.commented'],
      to: both,
    });
    this.notices.register({
      name: 'task.fileAdded',
      kind: 'task.fileAdded',
      types: ['task.fileAdded'],
      to: both,
    });
    this.notices.register({
      name: 'task.moved',
      kind: 'task.moved',
      types: ['task.moved', 'task.changed'],
      to: async (event) => (event.changes.dueOn === undefined ? [] : both(event)),
      facts: ({ changes }) => ({ day: dayIn(changes.dueOn?.to) }),
    });
    this.notices.register({
      name: 'task.returned',
      kind: 'task.returned',
      types: ['task.returned'],
      to: async ({ facts }) => [idOf(facts.giverId)],
    });
    this.notices.register({
      name: 'task.deleted',
      kind: 'task.deleted',
      types: ['task.deleted'],
      to: both,
    });
  }

  private remind(companyId: string, now: Date): Promise<void> {
    return this.db.write(companyId, async (tx) => {
      for (const row of await takeDue(tx, companyId, now)) {
        if (await this.kinds.tell(tx, systemActor(companyId), row, 'task.due')) continue;
        await recordEvent(tx, systemActor(companyId), {
          type: 'task.due',
          subject: { id: row.id, label: row.title },
          customerId: row.customerId,
          leadId: row.leadId,
          projectId: row.projectId,
          facts: { assigneeId: row.assigneeId, giverId: row.giverId },
        });
      }
    });
  }

  private async handOver(
    tx: CompanyTx,
    actor: EventActor,
    fromId: string,
    toId: string,
  ): Promise<number> {
    const { companyId } = actor;
    const names = await memberNames(tx, companyId, [fromId, toId]);
    const rows = await lockOpenOf(tx, companyId, fromId);
    for (const row of rows) {
      await changeTask(tx, companyId, row.id, { assigneeId: toId, ...nextVersion(row, actor) });
      await recordEvent(tx, actor, {
        type: 'task.changed',
        subject: { id: row.id, label: row.title },
        customerId: row.customerId,
        leadId: row.leadId,
        projectId: row.projectId,
        changes: {
          assignee: { from: names.get(fromId) ?? null, to: names.get(toId) ?? null },
        },
        facts: { assigneeId: toId, giverId: row.giverId, isHandedOver: true },
      });
    }
    return rows.length;
  }

  /** Nine o'clock is another moment after a move to another time zone. */
  private async followClock({ tenantId: companyId, type, changes }: StoredEvent): Promise<void> {
    if (type === 'company.changed' && changes.timeZone === undefined) return;
    await this.db.write(companyId, async (tx) => {
      const { timeZone } = await readProfile(tx, companyId);
      const now = Date.now();
      for (const row of await lockWithDay(tx, companyId, dayAt({ timeZone }, now))) {
        const at = taskRemindAt(row, { timeZone }, now);
        if (row.remindedAt === null && at !== null) {
          await changeTask(tx, companyId, row.id, { remindAt: new Date(at) });
        }
      }
    });
  }
}

/** The next word with a customer has no words of its own: it goes by the customer's name. */
async function namedAll(tx: CompanyTx, actor: Actor, subjects: Subjects, rows: readonly TaskRow[]) {
  const leadOf = ({ title, leadId }: TaskRow) =>
    title === '' && leadId !== null ? [{ kind: 'lead', id: leadId } as const] : [];
  const label = await subjects.labels(tx, actor, rows.flatMap(leadOf));
  return rows.map((row) => ({
    ...row,
    label: leadOf(row).map(label)[0] ?? row.title,
    memberId: row.assigneeId,
  }));
}
