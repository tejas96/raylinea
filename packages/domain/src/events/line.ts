import type { TimelinePart } from '../leads';

/** What an event did, for the log's filter. */
export const EVENT_ACTIONS = [
  'create',
  'update',
  'delete',
  'signIn',
  'export',
  'approve',
  'reject',
  'refuse',
  'assistant',
  'other',
] as const;
export type EventAction = (typeof EVENT_ACTIONS)[number];

/** What a record can be about: the kind of an event's, a task's, a file's or a notice's subject. */
export const SUBJECT_KINDS = [
  'company',
  'member',
  'role',
  'invitation',
  'session',
  'file',
  'task',
  'customer',
  'site',
  'lead',
  'talk',
  'note',
  'paper',
  'quote',
  'proposal',
  'project',
] as const;
export type SubjectKind = (typeof SUBJECT_KINDS)[number];

export interface EventLine {
  readonly action: EventAction;
  readonly subject: SubjectKind;
  /** Whether an automation may begin with it. */
  readonly starts?: true;
  /** It proves something about money or a paper, so the law says how long its lines stay. */
  readonly isProof?: true;
  /** It stands on the timeline of the customer it is about, in this part. */
  readonly shows?: TimelinePart;
}
