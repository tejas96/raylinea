import type { ListQuery, TaskCounts } from '@raylinea/contracts';
import { task } from '@raylinea/db';
import { dayAfter, type TaskSection, type TaskView, taskSectionDays } from '@raylinea/domain';
import { and, asc, desc, eq, inArray, isNotNull, isNull, ne, or, type SQL, sql } from 'drizzle-orm';
import type { Actor } from '../../common/auth/actor';
import { type CreationKey, type Keyed, replayOf } from '../../common/creation-key';
import type { CompanyTx } from '../../common/db/company-db';
import { lockCreationKey } from '../../common/db/creation-key-lock';
import { foundOne } from '../../common/db/found-one';
import { holdsText, listClauses } from '../../common/db/list-clauses';

export type TaskRow = typeof task.$inferSelect;

export interface TaskScope {
  readonly view: TaskView;
  readonly subjectKind?: string;
  readonly subjectId?: string;
  readonly customerId?: string;
  readonly assigneeId?: string;
}

export const isThere = (companyId: string) =>
  and(eq(task.tenantId, companyId), isNull(task.archivedAt));
export const isOpen = isNull(task.doneAt);

/** One's own and those one gave; all of them only with the right. The same rule as `maySeeTask`. */
export function seenBy(actor: Actor): SQL | undefined {
  return and(
    isThere(actor.companyId),
    actor.rights.has('task.seeTeam')
      ? undefined
      : or(eq(task.assigneeId, actor.memberId), eq(task.giverId, actor.memberId)),
  );
}

export function inScope(
  actor: Actor,
  { view, subjectKind, subjectId, customerId, assigneeId }: TaskScope,
) {
  const views = {
    mine: eq(task.assigneeId, actor.memberId),
    // The next word with a customer is nobody's gift: it belongs to whoever handles the lead.
    given: and(
      eq(task.giverId, actor.memberId),
      ne(task.assigneeId, actor.memberId),
      ne(task.kind, 'followUp'),
    ),
    team: undefined,
  };
  return and(
    seenBy(actor),
    views[view],
    subjectKind === undefined ? undefined : eq(task.subjectKind, subjectKind),
    subjectId === undefined ? undefined : eq(task.subjectId, subjectId),
    customerId === undefined ? undefined : eq(task.customerId, customerId),
    assigneeId === undefined ? undefined : eq(task.assigneeId, assigneeId),
  );
}

/** The same sections as `taskSection` gives one to-do. */
function inSection(section: TaskSection | undefined, today: string): SQL | undefined {
  if (section === undefined) return isOpen;
  if (section === 'done') return isNotNull(task.doneAt);
  if (section === 'noDate') return and(isOpen, isNull(task.dueOn));
  const { from, to } = taskSectionDays(section, today);
  return and(
    isOpen,
    from === null ? undefined : sql`${task.dueOn} >= ${from}::date`,
    to === null ? undefined : sql`${task.dueOn} <= ${to}::date`,
  );
}

/** By day, then by time; one without a time stands at the end of its day. */
export const due = sql`(${task.dueOn} + coalesce(${task.dueTime}, '23:59:59')::time)`;

export async function listTasks(
  tx: CompanyTx,
  actor: Actor,
  query: ListQuery & TaskScope & { readonly section?: TaskSection },
  today: string,
): Promise<{ rows: TaskRow[]; totalCount: number }> {
  const clauses = listClauses(query, {
    id: task.id,
    sort: { dueOn: due, createdAt: task.createdAt, title: task.title, doneAt: task.doneAt },
    start:
      query.section === 'done'
        ? { sort: 'doneAt', direction: 'desc' }
        : { sort: 'dueOn', direction: 'asc' },
    search: [task.title, task.note],
    filter: {
      title: { value: task.title },
      assigneeId: { value: task.assigneeId },
      giverId: { value: task.giverId },
      subjectKind: { value: task.subjectKind },
      dueOn: { value: task.dueOn, as: 'day' },
      createdAt: { value: task.createdAt, as: 'instant' },
    },
    timeZone: actor.timeZone,
  });
  const where = and(inScope(actor, query), inSection(query.section, today), clauses.where);
  const [rows, totalCount] = await Promise.all([
    tx
      .select()
      .from(task)
      .where(where)
      .orderBy(...clauses.orderBy)
      .limit(clauses.limit)
      .offset(clauses.offset),
    tx.$count(task, where),
  ]);
  return { rows, totalCount };
}

export async function countTasks(
  tx: CompanyTx,
  actor: Actor,
  scope: TaskScope,
  today: string,
): Promise<TaskCounts> {
  const of = (section: TaskSection) =>
    sql<number>`count(*) filter (where ${inSection(section, today)})`.mapWith(Number);
  const [row] = await tx
    .select({
      late: of('late'),
      today: of('today'),
      tomorrow: of('tomorrow'),
      soon: of('soon'),
      later: of('later'),
      noDate: of('noDate'),
      done: of('done'),
    })
    .from(task)
    .where(inScope(actor, scope));
  if (row === undefined) throw new Error('a count gave no row');
  return row;
}

export async function readTasks(
  tx: CompanyTx,
  actor: Actor,
  ids: readonly string[],
): Promise<TaskRow[]> {
  return tx
    .select()
    .from(task)
    .where(and(seenBy(actor), inArray(task.id, [...ids])));
}

export async function findTasks(
  tx: CompanyTx,
  actor: Actor,
  text: string,
  limit: number,
): Promise<TaskRow[]> {
  return tx
    .select()
    .from(task)
    .where(and(seenBy(actor), holdsText([task.title], text)))
    .orderBy(sql`${task.doneAt} is not null`, asc(task.dueOn), desc(task.id))
    .limit(limit);
}

/** One to-do, held until the transaction ends, or the shared 404. */
export async function lockTask(tx: CompanyTx, actor: Actor, id: string): Promise<TaskRow> {
  const rows = await tx
    .select()
    .from(task)
    .where(and(seenBy(actor), eq(task.id, id)))
    .for('update');
  return foundOne(rows);
}

/** With a key, a second send finds what the first made. */
export async function addTask(
  tx: CompanyTx,
  values: typeof task.$inferInsert,
  key: CreationKey | null,
): Promise<Keyed<TaskRow>> {
  if (key !== null) {
    await lockCreationKey(tx, key);
    const [before] = await tx
      .select()
      .from(task)
      .where(and(eq(task.tenantId, values.tenantId), eq(task.creationKey, key.key)));
    if (before !== undefined) return replayOf(before, before.creationFingerprint, key);
  }
  const rows = await tx
    .insert(task)
    .values({ ...values, creationKey: key?.key, creationFingerprint: key?.fingerprint })
    .returning();
  return { outcome: 'created', row: foundOne(rows) };
}

export async function bySourceKey(
  tx: CompanyTx,
  companyId: string,
  sourceKey: string,
): Promise<TaskRow | null> {
  const [row] = await tx
    .select()
    .from(task)
    .where(and(eq(task.tenantId, companyId), eq(task.sourceKey, sourceKey)));
  return row ?? null;
}

export async function changeTask(
  tx: CompanyTx,
  companyId: string,
  id: string,
  values: Partial<TaskRow>,
): Promise<TaskRow> {
  const rows = await tx
    .update(task)
    .set(values)
    .where(and(eq(task.tenantId, companyId), eq(task.id, id)))
    .returning();
  return foundOne(rows);
}

/** The next word with a customer goes with the lead and not with the to-dos. */
const openOf = (companyId: string, memberId: string) =>
  and(isThere(companyId), isOpen, eq(task.kind, 'todo'), eq(task.assigneeId, memberId));

export async function countOpenOf(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
): Promise<number> {
  return tx.$count(task, openOf(companyId, memberId));
}

export async function lockOpenOf(
  tx: CompanyTx,
  companyId: string,
  memberId: string,
): Promise<TaskRow[]> {
  return tx
    .select()
    .from(task)
    .where(openOf(companyId, memberId))
    .orderBy(asc(task.id))
    .for('update');
}

/** The open ones whose reminder is still to come, for a company that changes its clock. */
export async function lockWithDay(
  tx: CompanyTx,
  companyId: string,
  today: string,
): Promise<TaskRow[]> {
  return tx
    .select()
    .from(task)
    .where(and(isThere(companyId), isOpen, sql`${task.dueOn} >= ${dayAfter(today, -1)}::date`))
    .orderBy(asc(task.id))
    .for('update');
}

const AT_ONCE = 500;

/** Takes the reminders that are due now. Each is given once: the row says so in the same step. */
export async function takeDue(tx: CompanyTx, companyId: string, now: Date): Promise<TaskRow[]> {
  const rows = await tx
    .select({ id: task.id })
    .from(task)
    .where(
      and(
        isThere(companyId),
        isOpen,
        isNull(task.remindedAt),
        sql`${task.remindAt} <= ${now.toISOString()}::timestamptz`,
      ),
    )
    .orderBy(asc(task.id))
    .limit(AT_ONCE)
    .for('update', { skipLocked: true });
  if (rows.length === 0) return [];
  return tx
    .update(task)
    .set({ remindedAt: now })
    .where(
      and(
        eq(task.tenantId, companyId),
        inArray(
          task.id,
          rows.map(({ id }) => id),
        ),
      ),
    )
    .returning();
}
