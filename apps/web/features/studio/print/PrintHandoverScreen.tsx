'use client';
import type { HandoverPaper } from '@raylinea/contracts';
import { usePrintableHandoverPaper } from '@raylinea/data/react';
import { handoverPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useCallback, useState } from 'react';
import { usePrintReady, usePrintRefused, usePrintTitle } from '../../../lib/use-print-ready';
import { HandoverPaperSheets } from '../paper/HandoverPaperSheets';
import { PaperLanguage } from '../paper/PaperLanguage';

/** The printer's page of a paper that goes with a plant once it is built: the same pages as the screen's. It opens as `PrintPaperScreen` does. */
export function PrintHandoverScreen({ paperId, grant }: { paperId: string; grant: string }) {
  const read = usePrintableHandoverPaper(paperId, grant);
  usePrintRefused(read.kind === 'failed');
  if (read.kind !== 'ready') return null;
  return (
    <PaperLanguage>
      <PrintedReport paper={read.value} />
    </PaperLanguage>
  );
}

function PrintedReport({ paper }: { paper: HandoverPaper }) {
  const { t } = useI18n();
  const [drawn, setDrawn] = useState(false);
  usePrintReady(drawn);
  usePrintTitle(handoverPaperWords(t).titleOf(paper.what));
  const onDrawn = useCallback(() => setDrawn(true), []);
  return <HandoverPaperSheets paper={paper} onDrawn={onDrawn} />;
}
