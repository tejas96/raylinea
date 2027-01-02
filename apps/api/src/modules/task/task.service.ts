import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import {
  type CreateHeaders,
  type NewTask,
  type Task,
  type TaskChange,
  taskContract,
} from '@raylinea/contracts';
import {
  changesBetween,
  type EventType,
  mayChangeTask,
  mayDeleteTask,
  mayGiveTaskTo,
  mayReturnTask,
  taskRemindAt,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CreationReplies, creationKeyOf } from '../../common/creation-key';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import {
  firstVersion,
  hasRoleOf,
  memberFaces,
  nextVersion,
  refuseStale,
} from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { recordEvent } from '../../common/events/event.repository';
import { type Subject, type SubjectRef, Subjects } from '../../common/subjects/subjects';
import { refuseNoTaker } from '../../common/work/work-taker';
import { TaskKinds } from './task.kinds';
import { refuseSecond } from './task.of-lead';
import { addTask, changeTask, lockTask, type TaskRow } from './task.repository';
import { subjectOf, TaskWriter } from './task.writer';

/** What the log compares: the assignee and the record by their names, as a person reads them. */
interface Said {
  readonly title: string;
  readonly note: string | null;
  readonly dueOn: string | null;
  readonly dueTime: string | null;
  readonly assignee: string | null;
  readonly subject: string | null;
}

/** What a person does with a to-do. */
@Injectable()
export class TaskService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
    @Inject(TaskWriter) private readonly writer: TaskWriter,
    @Inject(TaskKinds) private readonly kinds: TaskKinds,
  ) {}

  async create(actor: Actor, sent: NewTask, headers: CreateHeaders): Promise<Task> {
    const { companyId, memberId } = actor;
    const route = taskContract.create;
    const key = creationKeyOf(headers, memberId, route, sent);
    return this.db.write(companyId, async (tx) => {
      const assigneeId = sent.assigneeId ?? memberId;
      await this.checkAssignee(tx, actor, assigneeId);
      const about = await this.about(tx, actor, sent.subject ?? null);
      const due = { dueOn: sent.dueOn ?? null, dueTime: sent.dueTime ?? null };
      const keyed = await addTask(
        tx,
        {
          tenantId: companyId,
          title: sent.title,
          note: sent.note || null,
          assigneeId,
          giverId: memberId,
          ...due,
          remindAt: remindOf(actor, due),
          ...about,
          ...firstVersion(actor),
        },
        key,
      );
      const row = this.replies.rowOf(keyed, route, companyId);
      if (keyed.outcome === 'created') {
        await this.note(tx, actor, row, 'task.created', { facts: peopleOf(row) });
      }
      return this.writer.one(tx, actor, row);
    });
  }

  change(actor: Actor, id: string, { version, ...sent }: TaskChange): Promise<Task> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const row = await this.lockOwn(tx, actor, id);
      await refuseStale(tx, companyId, row, version);
      const { assigneeId = row.assigneeId } = sent;
      if (assigneeId !== row.assigneeId) await this.checkAssignee(tx, actor, assigneeId);
      const next = {
        title: sent.title ?? row.title,
        note: sent.note === undefined ? row.note : sent.note || null,
        dueOn: sent.dueOn === undefined ? row.dueOn : sent.dueOn,
        dueTime: sent.dueTime === undefined ? row.dueTime : sent.dueTime,
        assigneeId,
        ...(sent.subject === undefined ? {} : await this.about(tx, actor, sent.subject)),
      };
      return this.write(tx, actor, row, 'task.changed', next);
    });
  }

  /** The time of day stays; without a day there is none. */
  move(actor: Actor, id: string, dueOn: string | null): Promise<Task> {
    return this.db.write(actor.companyId, async (tx) => {
      const row = await this.lockOwn(tx, actor, id);
      const dueTime = dueOn === null ? null : row.dueTime;
      return this.write(tx, actor, row, 'task.moved', { dueOn, dueTime });
    });
  }

  /** Ticked twice, it is done once. */
  setDone(actor: Actor, id: string, isDone: boolean): Promise<Task> {
    return this.db.write(actor.companyId, async (tx) => {
      const row = await this.lockOwn(tx, actor, id);
      if ((row.doneAt !== null) === isDone) return this.writer.one(tx, actor, row);
      if (!isDone) await refuseSecond(tx, row);
      const changed = await changeTask(tx, actor.companyId, id, {
        doneAt: isDone ? new Date() : null,
        doneBy: isDone ? actor.memberId : null,
        ...(isDone ? {} : { remindAt: remindOf(actor, row), remindedAt: null }),
        ...nextVersion(row, actor),
      });
      await this.note(tx, actor, changed, isDone ? 'task.done' : 'task.reopened', {
        facts: peopleOf(row),
      });
      return this.writer.one(tx, actor, changed);
    });
  }

  async remove(actor: Actor, id: string): Promise<void> {
    await this.db.write(actor.companyId, async (tx) => {
      const row = await lockTask(tx, actor, id);
      if (!mayDeleteTask(actor, row)) {
        throw new ForbiddenException('Only who gave this to-do can delete it.');
      }
      await changeTask(tx, actor.companyId, id, {
        archivedAt: new Date(),
        ...nextVersion(row, actor),
      });
      // The record is gone from every list, so the log says whose it was and for when.
      const gone = { assignee: null, dueOn: null };
      await this.note(tx, actor, row, 'task.deleted', {
        changes: changesBetween({ ...(await this.said(tx, actor, row)) }, gone),
        facts: peopleOf(row),
      });
    });
  }

  /** Whoever sees a to-do can answer on it. */
  async comment(actor: Actor, id: string, text: string): Promise<void> {
    await this.db.write(actor.companyId, async (tx) => {
      const row = await lockTask(tx, actor, id);
      await this.note(tx, actor, row, 'task.commented', { facts: { text, ...peopleOf(row) } });
    });
  }

  /** "I cannot do this": it goes back to who gave it, who then reads why. */
  async giveBack(actor: Actor, id: string, reason: string): Promise<void> {
    const { companyId } = actor;
    await this.db.write(companyId, async (tx) => {
      const row = await lockTask(tx, actor, id);
      const { giverId } = row;
      if (giverId === null || !mayReturnTask(actor, { ...row, isDone: row.doneAt !== null })) {
        throw new ForbiddenException('Nobody gave you this to-do.');
      }
      await refuseNoTaker(tx, companyId, giverId, 'task');
      const names = await memberFaces(tx, companyId, [giverId]);
      const changed = await changeTask(tx, companyId, id, {
        assigneeId: giverId,
        ...nextVersion(row, actor),
      });
      await this.note(tx, actor, changed, 'task.returned', {
        changes: { assignee: { from: actor.name, to: names.get(giverId)?.name ?? null } },
        facts: { text: reason, giverId },
      });
    });
  }

  private async lockOwn(tx: CompanyTx, actor: Actor, id: string): Promise<TaskRow> {
    const row = await lockTask(tx, actor, id);
    if (mayChangeTask(actor, row)) return row;
    throw new ForbiddenException('This to-do belongs to somebody else.');
  }

  private async checkAssignee(tx: CompanyTx, actor: Actor, assigneeId: string): Promise<void> {
    if (!mayGiveTaskTo(actor, assigneeId)) {
      refuse('MAY_NOT_GIVE', 'You can write to-dos for yourself only.', { right: 'task.give' });
    }
    const { givesTo } = actor;
    if (givesTo !== null && assigneeId !== actor.memberId) {
      const isOne = await hasRoleOf(tx, actor.companyId, assigneeId, givesTo);
      if (!isOne)
        refuse('MAY_NOT_GIVE', 'Your role gives to-dos to some roles only.', { to: 'some' });
    }
    await refuseNoTaker(tx, actor.companyId, assigneeId, 'task');
  }

  /** The record a to-do is about, and the customer, lead and project in whose history it then stands. */
  private async about(tx: CompanyTx, actor: Actor, ref: SubjectRef | null) {
    const found: Subject | null = ref === null ? null : await this.subjects.one(tx, actor, ref);
    if (ref !== null && found === null) {
      return refuse('SUBJECT_UNKNOWN', 'There is no such record.');
    }
    return {
      subjectKind: ref?.kind ?? null,
      subjectId: ref?.id ?? null,
      customerId: found?.customerId ?? null,
      leadId: found?.leadId ?? null,
      projectId: found?.projectId ?? null,
    };
  }

  private async write(
    tx: CompanyTx,
    actor: Actor,
    row: TaskRow,
    type: 'task.changed' | 'task.moved',
    next: Partial<TaskRow>,
  ): Promise<Task> {
    const after = { ...row, ...next };
    if (after.dueOn === null && after.dueTime !== null) {
      return refuse('TIME_WITHOUT_DAY', 'A time needs a day.');
    }
    const changes = changesBetween(
      { ...(await this.said(tx, actor, row)) },
      { ...(await this.said(tx, actor, after)) },
    );
    const isSame = Object.keys(changes).length === 0 && after.subjectId === row.subjectId;
    if (isSame) return this.writer.one(tx, actor, row);
    const isDueMoved = after.dueOn !== row.dueOn || after.dueTime !== row.dueTime;
    const changed = await changeTask(tx, actor.companyId, row.id, {
      ...next,
      ...(isDueMoved ? { remindAt: remindOf(actor, after), remindedAt: null } : {}),
      ...nextVersion(row, actor),
    });
    await this.note(tx, actor, changed, type, {
      changes,
      facts: peopleOf(changed),
    });
    return this.writer.one(tx, actor, changed);
  }

  private async said(tx: CompanyTx, actor: Actor, row: TaskRow): Promise<Said> {
    const subject = subjectOf(row);
    const faces = await memberFaces(tx, actor.companyId, [row.assigneeId]);
    const found = subject === null ? null : await this.subjects.one(tx, actor, subject);
    return {
      title: row.title,
      note: row.note,
      dueOn: row.dueOn,
      dueTime: row.dueTime,
      assignee: faces.get(row.assigneeId)?.name ?? null,
      subject: found?.label ?? null,
    };
  }

  private async note(
    tx: CompanyTx,
    actor: Actor,
    row: TaskRow,
    type: Extract<EventType, `task.${string}`>,
    more: Pick<Parameters<typeof recordEvent>[2], 'changes' | 'facts'>,
  ): Promise<void> {
    // The next word with a customer stands in the customer's history and not in that of a to-do.
    if (await this.kinds.tell(tx, actor, row, type)) return;
    const about = subjectOf(row);
    const label = row.title || (about && (await this.subjects.one(tx, actor, about))?.label);
    await recordEvent(tx, actor, {
      type,
      subject: { id: row.id, label: label || null },
      customerId: row.customerId,
      leadId: row.leadId,
      projectId: row.projectId,
      ...more,
    });
  }
}

/** Whom the bell tells. */
const peopleOf = ({ assigneeId, giverId }: TaskRow) => ({ assigneeId, giverId });

function remindOf(
  { timeZone }: Actor,
  due: { readonly dueOn: string | null; readonly dueTime: string | null },
): Date | null {
  if (due.dueOn === null && due.dueTime !== null) refuse('TIME_WITHOUT_DAY', 'A time needs a day.');
  const at = taskRemindAt(due, { timeZone }, Date.now());
  return at === null ? null : new Date(at);
}
