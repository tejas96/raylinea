'use client';
import { useLeadFile as useFileText } from '@raylinea/data/react';
import { useFormat } from '@raylinea/ui';
import { saveFile } from '../../../lib/save-file';
import { useSayFailure } from '../../shared';
import { useT } from '../words';
import type { LeadsList } from './state';

/** The leads as they are asked now, in a file that a spreadsheet opens. */
export function useLeadFile({ state }: LeadsList): () => Promise<void> {
  const t = useT();
  const format = useFormat();
  const sayFailure = useSayFailure();
  const file = useFileText();
  return async () => {
    const answer = await file.run(state);
    if (!sayFailure(answer) || answer.kind !== 'done') return;
    saveFile(t('leads.fileName', { day: format.dayAt(Date.now()) }), answer.output, 'text/csv');
  };
}
