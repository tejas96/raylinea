import {
  ALL_EVENT_TYPES,
  ALL_NOTICE_KINDS,
  EVENT_ACTIONS,
  NOTICE_SIDES,
  type PlainValue,
  SUBJECT_KINDS,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { daySchema, extensibleEnum, paginated, paginationQuerySchema, uuidSchema } from './common';
import { recordRefusals, signedInRefusals } from './error';
import { namesOf } from './person';

const c = initContract();

/** Any plain JSON: what a field of any record can hold. */
const plainValue = z.custom<PlainValue>();

/** Who did it: a person of the company, a customer by a link, or the product itself. */
export const ACTOR_KINDS = ['person', 'customer', 'system'] as const;
export type ActorKind = (typeof ACTOR_KINDS)[number];

export const eventSchema = z.object({
  id: uuidSchema,
  at: z.string().datetime(),
  /** Its sentence is the word `event.<type>`. */
  type: extensibleEnum(namesOf(ALL_EVENT_TYPES)),
  subject: z.object({
    kind: extensibleEnum(SUBJECT_KINDS),
    id: uuidSchema,
    label: z.string().nullable(),
  }),
  actor: z.object({
    kind: extensibleEnum(ACTOR_KINDS),
    id: uuidSchema.nullable(),
    name: z.string().nullable(),
    /** A role's own name, or the preset of a ready one. */
    role: z.string().nullable(),
  }),
  /** Who really did it, when somebody acted as the actor. */
  actingName: z.string().nullable(),
  /** Old and new value by field; a field's words are `field.<name>`. */
  changes: z.array(z.object({ field: z.string(), from: plainValue, to: plainValue })),
  facts: z.record(plainValue),
});
export type TimelineEvent = z.infer<typeof eventSchema>;

export const logEntrySchema = eventSchema.extend({
  address: z.string().nullable(),
  device: z.string().nullable(),
  requestId: z.string().nullable(),
});
export type LogEntry = z.infer<typeof logEntrySchema>;

/** What the log is narrowed by; the same for the page and for the file it exports. */
const logFilterSchema = z.object({
  search: z.string().trim().max(100).optional(),
  /** Besides the search: lines that changed one of these fields, whose names only the reader's app knows. */
  fields: z
    .string()
    .regex(/^[A-Za-z0-9]+(,[A-Za-z0-9]+){0,49}$/)
    .optional(),
  memberId: uuidSchema.optional(),
  subjectKind: z.string().max(40).optional(),
  subjectId: uuidSchema.optional(),
  area: z.string().max(40).optional(),
  action: z.enum(EVENT_ACTIONS).optional(),
  /** Days of the company, both included. */
  from: daySchema.optional(),
  to: daySchema.optional(),
  /** The newest first, or the other way. Lines of one person or one record also stand together by a filter. */
  order: z.enum(['newest', 'oldest']).optional(),
});
export type LogFilter = z.infer<typeof logFilterSchema>;

export const eventRoutes = c.router({
  timeline: {
    method: 'GET',
    path: '/events',
    query: paginationQuerySchema.extend({
      subjectKind: z.string().max(40),
      subjectId: uuidSchema,
    }),
    summary: 'The history of one record, the newest first',
    responses: { 200: paginated(eventSchema), ...recordRefusals },
  },
  log: {
    method: 'GET',
    path: '/log',
    query: paginationQuerySchema.merge(logFilterSchema),
    summary: 'Everything that happened in the company, the newest first',
    responses: { 200: paginated(logEntrySchema), ...signedInRefusals },
  },
  exportLog: {
    method: 'GET',
    path: '/log/file',
    query: logFilterSchema,
    summary: 'The same as a CSV file',
    responses: {
      200: c.otherResponse({ contentType: 'text/csv; charset=utf-8', body: z.string() }),
      ...signedInRefusals,
    },
  },
});

export const noticeSchema = z.object({
  id: uuidSchema,
  /** Its sentence is the word `notice.<kind>`. */
  kind: extensibleEnum(namesOf(ALL_NOTICE_KINDS)),
  /** What a click opens. */
  subject: z.object({
    kind: extensibleEnum(SUBJECT_KINDS),
    id: uuidSchema,
    label: z.string().nullable(),
  }),
  actorName: z.string().nullable(),
  facts: z.record(plainValue),
  at: z.string().datetime(),
  isRead: z.boolean(),
});
export type Notice = z.infer<typeof noticeSchema>;

const unreadSchema = z.object({
  count: z.number().int(),
  /** Those of them that are about what the person looks after, and not about them alone. */
  general: z.number().int(),
});

/** The bell of one person in one company. */
export const noticeRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      query: paginationQuerySchema.extend({
        only: z.enum(['all', 'unread']).default('all'),
        /** To this one person, or to whoever looks after something. */
        side: z.enum(NOTICE_SIDES).optional(),
      }),
      summary: 'The own notices, the newest first',
      responses: { 200: paginated(noticeSchema), ...signedInRefusals },
    },
    unread: {
      method: 'GET',
      path: '/unread',
      summary: 'How many are not read',
      responses: { 200: unreadSchema, ...signedInRefusals },
    },
    markRead: {
      method: 'POST',
      path: '/:id/read',
      pathParams: z.object({ id: uuidSchema }),
      body: c.noBody(),
      summary: 'Mark one as read',
      responses: { 200: unreadSchema, ...recordRefusals },
    },
    markAllRead: {
      method: 'POST',
      path: '/read',
      body: c.noBody(),
      summary: 'Mark all as read',
      responses: { 200: unreadSchema, ...signedInRefusals },
    },
  },
  { pathPrefix: '/notices' },
);
