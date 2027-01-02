import {
  FILES_AT_ONCE_MAX,
  SUBJECT_KINDS,
  TASK_COMMENT_MAX,
  TASK_KINDS,
  TASK_NOTE_MAX,
  TASK_SECTIONS,
  TASK_TITLE_MAX,
  TASK_VIEWS,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import {
  clockTimeSchema,
  createHeadersSchema,
  daySchema,
  extensibleEnum,
  paginated,
  uuidSchema,
} from './common';
import {
  changeRefusals,
  IDEMPOTENCY_KEY_REUSED,
  recordRefusals,
  refusal,
  signedInRefusals,
} from './error';
import { storeAway, storedFileSchema } from './file';
import { listQuerySchema } from './list';
import { memberFaceSchema } from './person';

const c = initContract();
const byId = z.object({ id: uuidSchema });

const titleSchema = z.string().trim().min(1).max(TASK_TITLE_MAX);
const noteSchema = z.string().trim().max(TASK_NOTE_MAX);

/** What a to-do is about. */
const subjectSchema = z.object({ kind: z.enum(SUBJECT_KINDS), id: uuidSchema });

export const taskSchema = z.object({
  id: uuidSchema,
  /** The next word with a customer and a visit are named by what they are for; their title can be empty. */
  kind: extensibleEnum(TASK_KINDS).optional(),
  title: z.string(),
  note: z.string().nullable(),
  assignee: memberFaceSchema,
  /** `null` for one that the product made. */
  giver: memberFaceSchema.nullable(),
  dueOn: z.string().nullable(),
  dueTime: z.string().nullable(),
  section: extensibleEnum(TASK_SECTIONS),
  /** `label` is `null` when the reader may not see the record. */
  subject: z
    .object({ kind: extensibleEnum(SUBJECT_KINDS), id: uuidSchema, label: z.string().nullable() })
    .nullable(),
  doneAt: z.string().datetime().nullable(),
  doneByName: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  updatedByName: z.string().nullable(),
  version: z.number().int(),
  commentCount: z.number().int(),
  mayChange: z.boolean(),
  mayDelete: z.boolean(),
  /** Somebody else gave it to the reader, who can say that they cannot do it. */
  mayReturn: z.boolean(),
});
export type Task = z.infer<typeof taskSchema>;

const taskFileSchema = storedFileSchema.extend({
  addedByName: z.string().nullable(),
  mayRemove: z.boolean(),
});
export type TaskFile = z.infer<typeof taskFileSchema>;
const taskFilesSchema = z.object({ items: z.array(taskFileSchema) });

const newTaskSchema = z.object({
  title: titleSchema,
  note: noteSchema.nullable().optional(),
  /** Without one, the person who writes it. */
  assigneeId: uuidSchema.optional(),
  dueOn: daySchema.nullable().optional(),
  dueTime: clockTimeSchema.nullable().optional(),
  subject: subjectSchema.nullable().optional(),
});
export type NewTask = z.infer<typeof newTaskSchema>;

const taskChangeSchema = newTaskSchema.partial().extend({ version: z.number().int() });
export type TaskChange = z.infer<typeof taskChangeSchema>;

const scopeSchema = z.object({
  view: z.enum(TASK_VIEWS).default('mine'),
  subjectKind: z.enum(SUBJECT_KINDS).optional(),
  subjectId: uuidSchema.optional(),
  /** All that belong to a customer, whichever of their records they are about. */
  customerId: uuidSchema.optional(),
  assigneeId: uuidSchema.optional(),
});

const refusedTask = refusal(
  'MAY_NOT_GIVE',
  'NOT_ACTIVE',
  'CANNOT_TAKE',
  'SUBJECT_UNKNOWN',
  'TIME_WITHOUT_DAY',
  IDEMPOTENCY_KEY_REUSED,
);

const taskPersonSchema = z.object({
  member: memberFaceSchema,
  late: z.number().int(),
  today: z.number().int(),
});
export type TaskPerson = z.infer<typeof taskPersonSchema>;

const countsSchema = z.object({
  late: z.number().int(),
  today: z.number().int(),
  tomorrow: z.number().int(),
  soon: z.number().int(),
  later: z.number().int(),
  noDate: z.number().int(),
  done: z.number().int(),
});
export type TaskCounts = z.infer<typeof countsSchema>;

export const taskRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      query: listQuerySchema(['dueOn', 'createdAt', 'title'])
        .merge(scopeSchema)
        .extend({
          section: z.enum(TASK_SECTIONS).optional(),
        }),
      summary: 'To-dos of one view: mine, given by me, or the team’s',
      responses: { 200: paginated(taskSchema), ...signedInRefusals },
    },
    counts: {
      method: 'GET',
      path: '/counts',
      query: scopeSchema,
      summary: 'How many stand in each section of a view',
      responses: { 200: countsSchema, ...signedInRefusals },
    },
    people: {
      method: 'GET',
      path: '/people',
      summary: 'Who of the team has something late or due today, the most first',
      responses: {
        200: z.object({ items: z.array(taskPersonSchema) }),
        ...signedInRefusals,
      },
    },
    sees: {
      method: 'GET',
      path: '/sees',
      query: z.object({
        subjectKind: z.enum(SUBJECT_KINDS),
        subjectId: uuidSchema,
        memberId: uuidSchema,
      }),
      summary: 'Whether a person can open the record that a to-do for them is about',
      responses: { 200: z.object({ sees: z.boolean() }), ...recordRefusals },
    },
    read: {
      method: 'GET',
      path: '/:id',
      pathParams: byId,
      summary: 'One to-do',
      responses: { 200: taskSchema, ...recordRefusals },
    },
    create: {
      method: 'POST',
      path: '',
      headers: createHeadersSchema,
      body: newTaskSchema,
      summary: 'Write a to-do',
      responses: { 201: taskSchema, ...signedInRefusals, 422: refusedTask },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: byId,
      body: taskChangeSchema,
      summary: 'Change a to-do',
      responses: { 200: taskSchema, ...changeRefusals, 422: refusedTask },
    },
    move: {
      method: 'PUT',
      path: '/:id/day',
      pathParams: byId,
      body: z.object({ dueOn: daySchema.nullable() }),
      summary: 'Move a to-do to another day; its time of day stays',
      responses: { 200: taskSchema, ...recordRefusals },
    },
    finish: {
      method: 'POST',
      path: '/:id/done',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Tick a to-do off',
      responses: { 200: taskSchema, ...recordRefusals },
    },
    reopen: {
      method: 'DELETE',
      path: '/:id/done',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Open a finished to-do again',
      responses: { 200: taskSchema, ...recordRefusals },
    },
    remove: {
      method: 'DELETE',
      path: '/:id',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Delete a to-do',
      responses: { 204: c.noBody(), ...recordRefusals },
    },
    giveBack: {
      method: 'POST',
      path: '/:id/return',
      pathParams: byId,
      body: z.object({ reason: z.string().trim().min(1).max(TASK_COMMENT_MAX) }),
      summary: 'Give a to-do back to who gave it, with the reason',
      responses: {
        204: c.noBody(),
        ...recordRefusals,
        422: refusal('NOT_ACTIVE', 'CANNOT_TAKE'),
      },
    },
    comment: {
      method: 'POST',
      path: '/:id/comments',
      pathParams: byId,
      body: z.object({ text: z.string().trim().min(1).max(TASK_COMMENT_MAX) }),
      summary: 'Write a comment; it stands in the history of the to-do',
      responses: { 204: c.noBody(), ...recordRefusals },
    },
    files: {
      method: 'GET',
      path: '/:id/files',
      pathParams: byId,
      summary: 'The photos and papers on a to-do, the newest first',
      responses: { 200: taskFilesSchema, ...recordRefusals },
    },
    addFiles: {
      method: 'POST',
      path: '/:id/files',
      pathParams: byId,
      body: z.object({ fileIds: z.array(uuidSchema).min(1).max(FILES_AT_ONCE_MAX) }),
      summary: 'Hang uploaded files on a to-do; whoever sees it can open them',
      responses: {
        200: taskFilesSchema,
        ...recordRefusals,
        422: refusal('FILE_UNUSABLE', 'TOO_MANY'),
      },
    },
    removeFile: {
      method: 'DELETE',
      path: '/:id/files/:fileId',
      pathParams: byId.extend({ fileId: uuidSchema }),
      body: c.noBody(),
      summary: 'Delete one file of a to-do',
      responses: { 204: c.noBody(), ...recordRefusals, 503: storeAway },
    },
  },
  { pathPrefix: '/tasks' },
);
