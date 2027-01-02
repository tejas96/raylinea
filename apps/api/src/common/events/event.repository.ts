import { businessEventWorkflow } from '@raylinea/contracts/workflows';
import { event, uuidv7 } from '@raylinea/db';
import {
  type EventChanges,
  type EventFacts,
  type EventType,
  eventLineOf,
  isEventType,
  type SubjectKind,
  secretNameIn,
} from '@raylinea/domain';
import { and, count, eq, gte, inArray } from 'drizzle-orm';
import type { EventActor } from '../auth/actor';
import type { AnyTx, CompanyTx } from '../db/company-db';
import type { StoredEvent } from '../db/stored-event';
import { recordOutboxEvent } from '../temporal/outbox.repository';
import { isHeard } from './event-listeners';

export interface EventInput {
  readonly type: EventType;
  /** Its kind is the type's own (`packages/domain/src/events`). The label is its name on this day. */
  readonly subject: { readonly id: string; readonly label: string | null };
  /** What it also belongs to: it then stands in the history of each of them. */
  readonly customerId?: string | null;
  readonly leadId?: string | null;
  readonly projectId?: string | null;
  /** From `changesBetween(before, after)`. */
  readonly changes?: EventChanges;
  /** More that its sentence needs. */
  readonly facts?: EventFacts;
}

/**
 * Writes down what happened, in the transaction of the change itself: the two stand together or not at
 * all. Whatever follows from it (a notice, an automation) is a listener's work after the commit.
 */
export async function recordEvent(
  tx: AnyTx,
  actor: EventActor,
  { type, subject, customerId, leadId, projectId, changes = {}, facts = {} }: EventInput,
): Promise<string> {
  const secret = secretNameIn(changes) ?? secretNameIn(facts);
  if (secret !== null) throw new Error(`the event ${type} would keep a secret: ${secret}`);
  const id = uuidv7();
  const { companyId } = actor;
  await tx.insert(event).values({
    id,
    tenantId: companyId,
    at: new Date(),
    type,
    subjectKind: eventLineOf(type).subject,
    subjectId: subject.id,
    subjectLabel: subject.label,
    customerId,
    leadId,
    projectId,
    actorKind: actor.kind,
    actorId: actor.memberId,
    actorName: actor.name,
    actorRole: actor.roleName,
    actingId: actor.acting?.memberId,
    actingName: actor.acting?.name,
    changes,
    facts,
    address: actor.trace?.address,
    device: actor.trace?.device,
    requestId: actor.trace?.requestId,
  });
  if (isHeard(type)) {
    await recordOutboxEvent(tx, companyId, businessEventWorkflow, {
      tenantId: companyId,
      eventId: id,
    });
  }
  return id;
}

/** Whether the same happened to the same record since then. */
export async function hadSince(
  tx: CompanyTx,
  companyId: string,
  type: EventType,
  subjectId: string,
  since: Date,
): Promise<boolean> {
  const same = and(
    eq(event.tenantId, companyId),
    eq(event.subjectKind, eventLineOf(type).subject),
    eq(event.subjectId, subjectId),
    gte(event.at, since),
    eq(event.type, type),
  );
  return (await tx.$count(event, same)) > 0;
}

/** How often something happened to each of some records. */
export async function countOfSubjects(
  tx: CompanyTx,
  companyId: string,
  type: EventType,
  ids: readonly string[],
): Promise<ReadonlyMap<string, number>> {
  if (ids.length === 0) return new Map();
  const rows = await tx
    .select({ id: event.subjectId, times: count() })
    .from(event)
    .where(
      and(
        eq(event.tenantId, companyId),
        eq(event.subjectKind, eventLineOf(type).subject),
        inArray(event.subjectId, [...ids]),
        eq(event.type, type),
      ),
    )
    .groupBy(event.subjectId);
  return new Map(rows.map(({ id, times }) => [id, times]));
}

/** `null` when it is gone, or when only a newer release knows its type. */
export async function readEvent(
  tx: CompanyTx,
  companyId: string,
  id: string,
): Promise<StoredEvent | null> {
  const [row] = await tx
    .select()
    .from(event)
    .where(and(eq(event.tenantId, companyId), eq(event.id, id)));
  if (row === undefined || !isEventType(row.type)) return null;
  return { ...row, type: row.type, subjectKind: row.subjectKind as SubjectKind };
}
