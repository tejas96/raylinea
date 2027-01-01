import { NOTIFICATION_READ_FILTERS, NOTIFICATION_TYPES } from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  extensibleEnum,
  paginated,
  paginationQuerySchema,
  subjectKindSchema,
  uuidSchema,
} from './common';
import { baseError, errorEnvelope, unauthenticatedEnvelope } from './error';
import { uiLanguageResponseSchema } from './locale';

const c = initContract();

/**
 * What the product is telling someone. Built from `NOTIFICATION_TYPES` in
 * `@raylinea/domain`, never restated: the migration mirrors the same tuple as a pgEnum (invariant
 * `enum-parity`), so a value on one side alone is a row the API can never return or a value the
 * database rejects. This closed form is the WRITE side and the mirror; the read below carries the
 * growing form.
 */
export const notificationTypeSchema = z.enum(NOTIFICATION_TYPES);
export type NotificationType = z.infer<typeof notificationTypeSchema>;

/**
 * One notification, as its recipient reads it — the record IS the truth, and this shape is what
 * the inbox and the badge are both derived from.
 *
 * `title` and `body` are the words as they were RENDERED at emit, and `language` is the language
 * they were rendered in: a reader who later switches language keeps the words their old
 * items were written in, because nothing re-renders them.
 */
export const notificationSchema = z.object({
  id: uuidSchema,
  /** Grows with every module's slice; a reader keeps a fallback for a value it does not know. */
  type: extensibleEnum(NOTIFICATION_TYPES),
  /** Where it points — the suite's one polymorphic pointer, never absent. */
  subjectKind: extensibleEnum(subjectKindSchema.options),
  subjectRef: uuidSchema,
  title: z.string(),
  body: z.string(),
  language: uiLanguageResponseSchema,
  emittedAt: z.string().datetime(),
  /** Null until it is read. It only ever moves from null, and only once. */
  readAt: z.string().datetime().nullable(),
});
export type Notification = z.infer<typeof notificationSchema>;

/** What the bell shows: the reader's own unread count, derived from the records. */
export const unreadCountSchema = z.object({
  unreadCount: z.number().int().nonnegative(),
});
export type UnreadCount = z.infer<typeof unreadCountSchema>;

/** Everything, or only the unread. Derived from the domain tuple, never restated. */
export const notificationReadFilterSchema = z.enum(NOTIFICATION_READ_FILTERS);
export type NotificationReadFilter = z.infer<typeof notificationReadFilterSchema>;

/**
 * The centre's list: newest first, inside the horizon, and filtered.
 * `totalCount` counts the SAME filters, so "3 of 46 match" is one query's answer.
 */
export const notificationInboxQuerySchema = paginationQuerySchema.extend({
  readState: notificationReadFilterSchema.default('all'),
});
export type NotificationInboxQuery = z.infer<typeof notificationInboxQuerySchema>;

/**
 * Mark all read. `seenThrough` is the newest `emittedAt` the reader's list showed, so a
 * notification that lands between the render and the tap stays unread.
 */
export const markAllReadSchema = z.object({ seenThrough: z.string().datetime() }).strict();
export type MarkAllRead = z.infer<typeof markAllReadSchema>;

/**
 * The reader's own notifications. Every route is `member` access.
 */
export const notificationContract = c.router({
  inbox: {
    method: 'GET',
    path: '/notifications',
    query: notificationInboxQuerySchema,
    summary: "The reader's own notifications inside the centre's horizon, newest first, filtered",
    responses: {
      200: paginated(notificationSchema),
      401: unauthenticatedEnvelope,
    },
  },
  unreadCount: {
    method: 'GET',
    path: '/notifications/unread-count',
    summary: "The bell's count — the reader's own unread records inside the centre's horizon",
    responses: {
      200: unreadCountSchema,
      401: unauthenticatedEnvelope,
    },
  },
  markAllRead: {
    method: 'POST',
    path: '/notifications/read-all',
    body: markAllReadSchema,
    summary:
      'Mark every unread item the reader saw as read — up only, inside the horizon, deleting nothing',
    responses: {
      200: z.object({ marked: z.number().int().nonnegative() }),
      401: unauthenticatedEnvelope,
    },
  },
  markRead: {
    method: 'POST',
    path: '/notifications/:id/read',
    /**
     * Declared, so a malformed id is refused as bad input BEFORE any query runs. Without this the
     * param reaches the database as text, which rejects it — a 500 for what is plainly a bad
     * request. It leaks nothing either way: a string that is not a uuid can never be a real id.
     */
    pathParams: z.object({ id: uuidSchema }),
    /** Read state is set, never toggled, so the request carries nothing to set it TO. */
    body: z.object({}).strict(),
    summary: 'Mark one as read — up only, and only once; reading again changes nothing',
    responses: {
      200: notificationSchema,
      401: unauthenticatedEnvelope,
      404: errorEnvelope(baseError('NOT_FOUND')),
    },
  },
});
