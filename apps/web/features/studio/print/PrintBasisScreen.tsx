'use client';
import type { BasisPaper } from '@raylinea/contracts';
import { usePrintableBasisPaper } from '@raylinea/data/react';
import { basisPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useCallback, useState } from 'react';
import { usePrintReady, usePrintRefused, usePrintTitle } from '../../../lib/use-print-ready';
import { BasisPaperSheets } from '../paper/BasisPaperSheets';
import { PaperLanguage } from '../paper/PaperLanguage';

/** The printer's page of a design basis report: the same pages as the screen's. It opens as `PrintPaperScreen` does. */
export function PrintBasisScreen({ paperId, grant }: { paperId: string; grant: string }) {
  const read = usePrintableBasisPaper(paperId, grant);
  usePrintRefused(read.kind === 'failed');
  if (read.kind !== 'ready') return null;
  return (
    <PaperLanguage>
      <PrintedReport paper={read.value} />
    </PaperLanguage>
  );
}

function PrintedReport({ paper }: { paper: BasisPaper }) {
  const { t } = useI18n();
  const [drawn, setDrawn] = useState(false);
  usePrintReady(drawn);
  usePrintTitle(basisPaperWords(t).title);
  const onDrawn = useCallback(() => setDrawn(true), []);
  return <BasisPaperSheets paper={paper} onDrawn={onDrawn} />;
}
