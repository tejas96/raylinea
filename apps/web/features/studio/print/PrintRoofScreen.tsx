'use client';
import type { RoofPaper } from '@raylinea/contracts';
import { usePrintableRoofPaper } from '@raylinea/data/react';
import { roofPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useCallback, useState } from 'react';
import { usePrintReady, usePrintRefused, usePrintTitle } from '../../../lib/use-print-ready';
import { PaperLanguage } from '../paper/PaperLanguage';
import { RoofPaperSheets } from '../paper/RoofPaperSheets';

/** The printer's page of a roof certificate: the same sheet as the screen's. It opens as `PrintPaperScreen` does. */
export function PrintRoofScreen({ paperId, grant }: { paperId: string; grant: string }) {
  const read = usePrintableRoofPaper(paperId, grant);
  usePrintRefused(read.kind === 'failed');
  if (read.kind !== 'ready') return null;
  return (
    <PaperLanguage>
      <PrintedCertificate paper={read.value} />
    </PaperLanguage>
  );
}

function PrintedCertificate({ paper }: { paper: RoofPaper }) {
  const { t } = useI18n();
  const [drawn, setDrawn] = useState(false);
  usePrintReady(drawn);
  usePrintTitle(roofPaperWords(t).titleOf(paper.house));
  const onDrawn = useCallback(() => setDrawn(true), []);
  return <RoofPaperSheets paper={paper} onDrawn={onDrawn} />;
}
