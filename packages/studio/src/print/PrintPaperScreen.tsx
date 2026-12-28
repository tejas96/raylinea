'use client';
import type { BomPaper } from '@raylinea/contracts';
import { usePrintablePaper } from '@raylinea/data/react';
import { bomPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useCallback, useState } from 'react';
import { usePrintReady, usePrintRefused, usePrintTitle } from '../host/use-print-ready';
import { BomPaperSheets } from '../paper/BomPaperSheets';
import { PaperLanguage } from '../paper/PaperLanguage';

/**
 * The printer's page of a design's paper: the same sheets as the screen's, so its PDF cannot differ. Only
 * the document renderer opens it, with a grant of some minutes; one that does not hold draws nothing and
 * says so at once.
 */
export function PrintPaperScreen({ paperId, grant }: { paperId: string; grant: string }) {
  const read = usePrintablePaper(paperId, grant);
  usePrintRefused(grant === '' || read.kind === 'failed');
  if (read.kind !== 'ready') return null;
  return (
    <PaperLanguage>
      <PrintedPaper paper={read.value} />
    </PaperLanguage>
  );
}

function PrintedPaper({ paper }: { paper: BomPaper }) {
  const { t } = useI18n();
  const [drawn, setDrawn] = useState(false);
  usePrintReady(drawn);
  usePrintTitle(bomPaperWords(t).title(paper));
  const onDrawn = useCallback(() => setDrawn(true), []);
  return <BomPaperSheets paper={paper} onDrawn={onDrawn} />;
}
