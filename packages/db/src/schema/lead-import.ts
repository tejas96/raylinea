import type { Cell, ImportChoice } from '@raylinea/domain';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { companyRowColumns } from './company-row';

const at = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

export type LeadImportState =
  | 'reading'
  | 'matching'
  | 'checking'
  | 'checked'
  | 'saving'
  | 'saved'
  | 'failed'
  | 'undoing'
  | 'undone';

/** An old list on its way into the leads: file, columns, check, save. */
export const leadImport = pgTable(
  'lead_import',
  {
    ...companyRowColumns(),
    fileId: uuid('file_id'),
    fileName: text('file_name').notNull(),
    state: text('state').$type<LeadImportState>().notNull(),
    problem: text('problem'),
    /** The heads of the columns, with some values of each. */
    headings: jsonb('headings')
      .$type<readonly { readonly name: string; readonly samples: readonly string[] }[]>()
      .notNull(),
    targets: jsonb('targets').$type<readonly string[]>().notNull(),
    /** What the words of a list column mean: field to word to what it stands for. */
    meanings: jsonb('meanings')
      .$type<Readonly<Record<string, Readonly<Record<string, string | null>>>>>()
      .notNull(),
    dialCode: text('dial_code').notNull(),
    choice: text('choice').$type<ImportChoice>().notNull(),
    counts: jsonb('counts').$type<Readonly<Record<string, number>>>().notNull(),
    madeBy: uuid('made_by').notNull(),
    madeAt: at('made_at').notNull(),
    savedAt: at('saved_at'),
    undoneAt: at('undone_at'),
    version: integer('version').notNull(),
    updatedAt: at('updated_at').notNull(),
  },
  (table) => [index('lead_import_tenant_idx').on(table.tenantId, table.madeAt.desc().nullsLast())],
);

/** The rows of a sheet while somebody looks at them, and for a day after. */
export const leadImportRow = pgTable(
  'lead_import_row',
  {
    ...companyRowColumns(),
    importId: uuid('import_id').notNull(),
    rowNumber: integer('row_number').notNull(),
    cells: jsonb('cells').$type<readonly Cell[]>().notNull(),
    result: text('result').$type<'new' | 'update' | 'skip' | 'fail'>(),
    reasons: jsonb('reasons')
      .$type<
        readonly { readonly reason: string; readonly column?: string; readonly value?: string }[]
      >()
      .notNull(),
    leadId: uuid('lead_id'),
    /** It made the lead, and did not find it. */
    isNew: boolean('is_new').notNull(),
  },
  (table) => [
    uniqueIndex('lead_import_row_tenant_key').on(table.tenantId, table.importId, table.rowNumber),
  ],
);
