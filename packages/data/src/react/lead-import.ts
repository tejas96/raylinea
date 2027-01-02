'use client';
import type { ImportField, LeadImport, LeadImportRow, Paginated } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import type { PageOf } from '../event/repository';
import type { ImportChange, ImportRows } from '../lead/import-repository';
import { useAction } from './action';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useWrite } from './write';

export type { ImportChange, ImportRows };

const BUSY: readonly string[] = ['reading', 'checking', 'saving', 'undoing'];
/** The steps are short: a list of some hundred rows is read in a second. */
const BUSY_EVERY_MS = 900;
const LATEST = { page: 1, limit: 20 };

/** The last ones, the newest first. */
export function useLeadImports(): Read<Paginated<LeadImport>> {
  const { leadImport } = useRepositories();
  return useCompanyRead(companyReads.leadImports(), (signal) => leadImport.list(LATEST, signal), {
    isEmpty: ({ totalCount }) => totalCount === 0,
  });
}

/** One import, asked again by itself while the product works on it. */
export function useLeadImport(id: string): Read<LeadImport> {
  const { leadImport } = useRepositories();
  return useCompanyRead(companyReads.leadImport(id), (signal) => leadImport.read(id, signal), {
    every: (now) => (now !== undefined && BUSY.includes(now.state) ? BUSY_EVERY_MS : false),
  });
}

/** `at`: the version of the import, as the rows change with it. */
export function useLeadImportRows(
  ask: PageOf & { readonly id: string; readonly result?: ImportRows },
  at: number,
): Read<Paginated<LeadImportRow>> {
  const { leadImport } = useRepositories();
  return useCompanyRead(
    companyReads.leadImportRows(ask, at),
    (signal) => leadImport.rows(ask, signal),
    { isEmpty: ({ totalCount }) => totalCount === 0 },
  );
}

export function useImportFields(): Read<readonly ImportField[]> {
  const { leadImport } = useRepositories();
  return useCompanyRead(companyReads.importFields(), leadImport.columns);
}

export function useLeadImportActs() {
  const { leadImport } = useRepositories();
  return {
    create: useWrite(leadImport.create),
    change: useWrite(leadImport.change),
    save: useWrite(leadImport.save),
    undo: useWrite(leadImport.undo),
    /** Both answer with the text of a CSV file. */
    template: useAction((_: undefined) => leadImport.template()),
    report: useAction(leadImport.report),
  };
}
