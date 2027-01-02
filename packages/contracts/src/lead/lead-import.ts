import {
  IMPORT_CHOICES,
  IMPORT_COLUMNS_MAX,
  IMPORT_FAILURES,
  IMPORT_GROUPS,
  IMPORT_WARNINGS,
} from '@raylinea/domain';
import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { extensibleEnum, paginated, paginationQuerySchema, uuidSchema } from '../common';
import { changeRefusals, recordRefusals, refusal, signedInRefusals } from '../error';
import { storeAway } from '../file';

const c = initContract();
const byId = z.object({ id: uuidSchema });
const TARGET_MAX = 80;
const MEANINGS_MAX = 500;

export const IMPORT_STATES = [
  'reading',
  'matching',
  'checking',
  'checked',
  'saving',
  'saved',
  'failed',
  'undoing',
  'undone',
] as const;

/** Why a file is no list, or `stopped`: a step that did not get through. */
export const IMPORT_PROBLEMS = ['unreadable', 'empty', 'tooLong', 'stopped'] as const;
export type ImportProblem = (typeof IMPORT_PROBLEMS)[number];

const importSchema = z.object({
  id: uuidSchema,
  fileName: z.string(),
  state: extensibleEnum(IMPORT_STATES),
  /** Why it failed: a code whose words the app has. */
  problem: extensibleEnum(IMPORT_PROBLEMS).nullable(),
  headings: z.array(z.object({ name: z.string(), samples: z.array(z.string()) })),
  /** One for each heading: a field, `toNotes` or `nowhere`. */
  targets: z.array(z.string()),
  /** Words of the sheet that nobody knows, by the field they stand in, with what each was said to mean. */
  meanings: z.record(z.record(z.string().nullable())),
  dialCode: z.string(),
  choice: extensibleEnum(IMPORT_CHOICES),
  counts: z.object({
    rows: z.number().int(),
    created: z.number().int(),
    updated: z.number().int(),
    skipped: z.number().int(),
    failed: z.number().int(),
    done: z.number().int(),
  }),
  /** Where the new ones will stand, in the order of the boards. */
  stages: z.array(z.object({ stageId: uuidSchema, count: z.number().int() })),
  madeByName: z.string().nullable(),
  madeAt: z.string().datetime(),
  savedAt: z.string().datetime().nullable(),
  undoneAt: z.string().datetime().nullable(),
  /** It was saved less than a day ago. */
  mayUndo: z.boolean(),
  version: z.number().int(),
});
export type LeadImport = z.infer<typeof importSchema>;

const rowSchema = z.object({
  id: uuidSchema,
  rowNumber: z.number().int(),
  cells: z.array(z.union([z.string(), z.number(), z.null()])),
  result: extensibleEnum(['new', 'update', 'skip', 'fail']).nullable(),
  reasons: z.array(
    z.object({
      reason: extensibleEnum([
        ...IMPORT_FAILURES,
        ...IMPORT_WARNINGS,
        'isDouble',
        'hasOwner',
        'wasTouched',
        /** What an empty field got, by its name in `value`. */
        'filled',
      ]),
      column: z.string().optional(),
      value: z.string().optional(),
    }),
  ),
  leadId: uuidSchema.nullable(),
});
export type LeadImportRow = z.infer<typeof rowSchema>;

const columnSchema = z.object({
  key: z.string(),
  group: extensibleEnum(IMPORT_GROUPS),
  kind: z.string(),
  /** The company's own word for an own field. */
  name: z.string().nullable(),
});
export type ImportField = z.infer<typeof columnSchema>;

const csv = c.otherResponse({ contentType: 'text/csv; charset=utf-8', body: z.string() });

/** An old list becomes leads: file, columns, check, save, and a day to take it back. */
export const leadImportRoutes = c.router(
  {
    list: {
      method: 'GET',
      path: '',
      query: paginationQuerySchema,
      summary: 'Imports that were made, the newest first',
      responses: { 200: paginated(importSchema), ...signedInRefusals },
    },
    columns: {
      method: 'GET',
      path: '/columns',
      summary: 'The fields that a column can go to',
      responses: { 200: z.object({ items: z.array(columnSchema) }), ...signedInRefusals },
    },
    template: {
      method: 'GET',
      path: '/template',
      summary: 'An empty sheet with the right headings and two sample rows',
      responses: { 200: csv, ...signedInRefusals },
    },
    create: {
      method: 'POST',
      path: '',
      body: z.object({ fileId: uuidSchema }),
      summary: 'Start with an uploaded sheet',
      responses: {
        201: importSchema,
        ...signedInRefusals,
        422: refusal('FILE_UNUSABLE'),
        503: storeAway,
      },
    },
    read: {
      method: 'GET',
      path: '/:id',
      pathParams: byId,
      summary: 'Where an import stands',
      responses: { 200: importSchema, ...recordRefusals },
    },
    rows: {
      method: 'GET',
      path: '/:id/rows',
      pathParams: byId,
      query: paginationQuerySchema.extend({
        result: z.enum(['new', 'update', 'skip', 'fail', 'asks']).optional(),
      }),
      summary: 'The rows with what will happen to each',
      responses: { 200: paginated(rowSchema), ...recordRefusals },
    },
    change: {
      method: 'PATCH',
      path: '/:id',
      pathParams: byId,
      body: z.object({
        targets: z.array(z.string().max(TARGET_MAX)).max(IMPORT_COLUMNS_MAX).optional(),
        meanings: z
          .record(z.record(z.string().max(TARGET_MAX).nullable()))
          .refine((each) => Object.keys(each).length <= MEANINGS_MAX)
          .optional(),
        dialCode: z
          .string()
          .regex(/^\+\d{1,4}$/)
          .optional(),
        choice: z.enum(IMPORT_CHOICES).optional(),
        version: z.number().int(),
      }),
      summary: 'Say what the columns and the words mean; the rows are checked again',
      responses: {
        200: importSchema,
        ...changeRefusals,
        422: refusal('NEEDS_NAME', 'IMPORT_BUSY', 'IMPORT_OVER'),
      },
    },
    save: {
      method: 'POST',
      path: '/:id/saved',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Take the checked rows over',
      responses: {
        200: importSchema,
        ...recordRefusals,
        422: refusal('IMPORT_BUSY', 'IMPORT_OVER'),
      },
    },
    undo: {
      method: 'POST',
      path: '/:id/undone',
      pathParams: byId,
      body: c.noBody(),
      summary: 'Take the whole import back; what somebody worked on since stays',
      responses: {
        200: importSchema,
        ...recordRefusals,
        422: refusal('IMPORT_BUSY', 'IMPORT_OVER'),
      },
    },
    report: {
      method: 'GET',
      path: '/:id/file',
      pathParams: byId,
      summary: 'Every row with what became of it, as a CSV file',
      responses: { 200: csv, ...recordRefusals },
    },
  },
  { pathPrefix: '/lead-imports' },
);
