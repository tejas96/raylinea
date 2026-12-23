import {
  ACTIVITY_KINDS,
  BLOCKER_CLEARS,
  BLOCKER_PARTIES,
  BLOCKER_REASONS,
  DOCUMENT_STATES,
  LEAD_SOURCES,
  MERGE_FIELDS,
  MESSAGE_TEMPLATE_KEYS,
  PROJECT_CHANGED_FACTS,
  PROJECT_MOVE_CAUSES,
  PROJECT_STAGES,
  TASK_KINDS,
  TRANSITION_CAUSES,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, paginated, paginationQuerySchema, uuidSchema } from '../common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from '../error';
import { calendarDateSchema, clockTimeSchema } from '../tenant-settings';
import { entryOf, entryShape } from './activity-entry';
import { proposalActivityEntries } from './activity-proposals';
import { leadFieldSchema } from './lead-edits';
import { leadParamsSchema } from './leads';
import { mergeSideSchema } from './merge';
import { memberRefSchema } from './schemas';
import {
  callOutcomeSchema,
  dealSegmentSchema,
  disqualifyReasonSchema,
  leadLifecycleStateSchema,
  leadStageSchema,
  lostReasonSchema,
} from './vocabulary';

const c = initContract();

/*
 * The timeline: one append-only stream per customer, each entry
 * optionally naming its lead, newest first by the server's apply order. A customer's stream reads
 * through the merge tombstone: every entry of the customer and of each customer merged into it.
 */

const cause = extensibleEnum(TRANSITION_CAUSES);
const visitFacts = {
  visitId: uuidSchema,
  date: calendarDateSchema,
  time: clockTimeSchema,
  surveyor: memberRefSchema,
  address: z.string(),
};

/**
 * An entry of a kind this build knows; its `kind` narrows its `body`. Every kind domain declares has
 * its body here (`tests/crm-activity.test.ts`).
 */
export const knownActivitySchema = z.discriminatedUnion('kind', [
  entryOf('lead_created', {
    source: extensibleEnum(LEAD_SOURCES),
    segment: dealSegmentSchema.nullable(),
  }),
  entryOf('note', { text: z.string() }),
  entryOf('call', { outcome: callOutcomeSchema, note: z.string().nullable() }),
  /** What the capture typed; `askedBy` is the colleague who asked the owner. */
  entryOf('enquiry', {
    channel: extensibleEnum(LEAD_SOURCES),
    name: z.string().nullable(),
    city: z.string().nullable(),
    segment: dealSegmentSchema.nullable(),
    phoneE164: z.string(),
    askedBy: memberRefSchema.nullable(),
  }),
  entryOf('stage_change', { from: leadStageSchema.nullable(), to: leadStageSchema, cause }),
  /** `null` on either side is the active lead; a close names its reason, a snooze its wake day. */
  entryOf('state_change', {
    from: leadLifecycleStateSchema.nullable(),
    to: leadLifecycleStateSchema.nullable(),
    cause,
    disqualifyReason: disqualifyReasonSchema.nullable(),
    lostReason: lostReasonSchema.nullable(),
    wakeOn: calendarDateSchema.nullable(),
  }),
  /** The assignee's open count at that moment, and why, on a reassignment. */
  entryOf('assignment', {
    from: memberRefSchema.nullable(),
    to: memberRefSchema,
    openCount: z.number().int().nonnegative(),
    reason: z.string().nullable(),
  }),
  /** A value as stored — text, an amount, a vocabulary key, `true` or `false`; `null` is a gap. */
  entryOf('field_change', {
    field: extensibleEnum(leadFieldSchema.options),
    from: z.string().nullable(),
    to: z.string().nullable(),
  }),
  entryOf('duplicate_kept', {
    otherCustomerId: uuidSchema,
    otherName: z.string().nullable(),
    reason: z.string(),
  }),
  /** On the referred lead it names the referrer; on the referrer's stream, the lead referred. */
  entryOf('referral', {
    referrerCustomerId: uuidSchema.nullable(),
    referrerName: z.string().nullable(),
    referredLeadId: uuidSchema,
  }),
  /** Text handed to the person to send themselves — no delivery is ever claimed. */
  entryOf('message_copied', {
    templateKey: extensibleEnum(MESSAGE_TEMPLATE_KEYS),
    visitId: uuidSchema.nullable(),
  }),
  entryOf('visit_booked', visitFacts),
  entryOf('visit_rescheduled', { ...visitFacts, previousVisitId: uuidSchema }),
  entryOf('task_done', {
    taskId: uuidSchema,
    kind: extensibleEnum(TASK_KINDS),
    title: z.string().nullable(),
  }),
  /** What merged into what, and the side each differing field was taken from. */
  entryOf('customer_merged', {
    survivorId: uuidSchema,
    mergedId: uuidSchema,
    choices: z.array(z.object({ field: extensibleEnum(MERGE_FIELDS), kept: mergeSideSchema })),
  }),
  /**
   * A project's entries join its lead's stream: a won deal IS the project. A move names
   * where from (null at its creation), where to, what moved it and the proof that did.
   */
  entryOf('project_moved', {
    projectId: uuidSchema,
    from: extensibleEnum(PROJECT_STAGES).nullable(),
    to: extensibleEnum(PROJECT_STAGES),
    cause: extensibleEnum(PROJECT_MOVE_CAUSES),
    proof: z.string().nullable(),
  }),
  /** A wait started or ended: who, why, since when, and how it ended. */
  entryOf('project_wait', {
    projectId: uuidSchema,
    party: extensibleEnum(BLOCKER_PARTIES),
    reason: extensibleEnum(BLOCKER_REASONS),
    startedOn: calendarDateSchema,
    ended: extensibleEnum(BLOCKER_CLEARS).nullable(),
  }),
  /** A checklist row's state changed, and the file that did it where one did. */
  entryOf('project_document', {
    projectId: uuidSchema,
    row: z.string(),
    state: extensibleEnum(DOCUMENT_STATES),
    fileName: z.string().nullable(),
  }),
  /** An install step ticked or taken back, and who did the work. */
  entryOf('project_step', {
    projectId: uuidSchema,
    step: z.string(),
    ticked: z.boolean(),
    doneBy: z.string().nullable(),
  }),
  /** Which of the project's own facts a person changed. */
  entryOf('project_changed', {
    projectId: uuidSchema,
    field: z.enum(['manager', 'install_date', 'crew', 'access_note', 'file_shown']),
    /** The installation day's fact the field is told as, finer; absent where the field says it all. */
    fact: extensibleEnum(PROJECT_CHANGED_FACTS).optional(),
  }),
  ...proposalActivityEntries,
]);
export type KnownActivity = z.infer<typeof knownActivitySchema>;

/**
 * An entry of a kind a newer server has learned: every module writes into the one stream, so a
 * reader shows it as a plain system entry rather than refusing the page.
 */
const laterActivitySchema = z.object({
  ...entryShape,
  kind: extensibleEnum(ACTIVITY_KINDS),
  body: z.record(z.string(), z.unknown()),
});

export const activitySchema = z.union([knownActivitySchema, laterActivitySchema]);
export type Activity = z.infer<typeof activitySchema>;

/** Named, so each timeline route references the page rather than spelling its whole type. */
export interface ActivityPageSchema extends ReturnType<typeof paginated<typeof activitySchema>> {}
export const activityPageSchema: ActivityPageSchema = paginated(activitySchema);
export type ActivityPage = z.infer<typeof activityPageSchema>;

const notFound = errorEnvelope(baseError('NOT_FOUND'));

export const activitiesContract = c.router({
  leadTimeline: {
    method: 'GET',
    path: '/leads/:id/activities',
    pathParams: leadParamsSchema,
    query: paginationQuerySchema,
    summary: 'The lead’s timeline, newest first by the server’s apply order',
    responses: { 200: activityPageSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  customerTimeline: {
    method: 'GET',
    path: '/customers/:id/activities',
    pathParams: z.object({ id: uuidSchema }),
    query: paginationQuerySchema,
    summary:
      'The customer’s one stream — every lead’s entries and every customer merged into it — newest first',
    responses: { 200: activityPageSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
});
