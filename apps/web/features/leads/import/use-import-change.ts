'use client';
import type { LeadImport } from '@raylinea/contracts';
import { type ImportChange, useLeadImportActs } from '@raylinea/data/react';
import { useSayFailure } from '../../shared';

/** One change of what the list means. The rows are checked again at once, and the numbers follow. */
export function useImportChange({ id, version, state }: LeadImport) {
  const sayFailure = useSayFailure();
  const { change } = useLeadImportActs();
  return {
    isOut: change.pending || state === 'checking',
    change: (part: Omit<ImportChange, 'id' | 'version'>) =>
      void change.run({ id, version, ...part }).then(sayFailure),
  };
}
