import type { ImportChoice } from '@raylinea/domain';
import { answerOf } from '../client/answer';
import type { ApiClient } from '../client/client';
import type { PageOf } from '../event/repository';

export type ImportRows = 'new' | 'update' | 'skip' | 'fail' | 'asks';

export interface ImportChange {
  readonly id: string;
  readonly version: number;
  readonly targets?: string[];
  readonly meanings?: Record<string, Record<string, string | null>>;
  readonly dialCode?: string;
  readonly choice?: ImportChoice;
}

/** An old list on its way in. */
export function createLeadImportRepository({ leadImport }: ApiClient) {
  return {
    list: (query: PageOf, signal?: AbortSignal) =>
      answerOf(leadImport.list({ query, fetchOptions: { signal } }), 200),
    columns: async (signal?: AbortSignal) =>
      (await answerOf(leadImport.columns({ fetchOptions: { signal } }), 200)).items,
    /** The text of a CSV file, as `report` is. */
    template: () => answerOf(leadImport.template(), 200),
    create: (fileId: string) => answerOf(leadImport.create({ body: { fileId } }), 201),
    read: (id: string, signal?: AbortSignal) =>
      answerOf(leadImport.read({ params: { id }, fetchOptions: { signal } }), 200),
    rows: (
      { id, ...query }: PageOf & { readonly id: string; readonly result?: ImportRows },
      signal?: AbortSignal,
    ) => answerOf(leadImport.rows({ params: { id }, query, fetchOptions: { signal } }), 200),
    change: ({ id, ...body }: ImportChange) =>
      answerOf(leadImport.change({ params: { id }, body }), 200),
    save: (id: string) => answerOf(leadImport.save({ params: { id } }), 200),
    undo: (id: string) => answerOf(leadImport.undo({ params: { id } }), 200),
    report: (id: string) => answerOf(leadImport.report({ params: { id } }), 200),
  };
}
export type LeadImportRepository = ReturnType<typeof createLeadImportRepository>;
