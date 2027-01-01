import type { event } from '@raylinea/db';
import type { EventType, SubjectKind } from '@raylinea/domain';

/** An event as it was written. Its type and its subject's kind are those this release knows. */
export type StoredEvent = Omit<typeof event.$inferSelect, 'type' | 'subjectKind'> & {
  readonly type: EventType;
  readonly subjectKind: SubjectKind;
};
