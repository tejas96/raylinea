'use client';
import type { HandoverPaper } from '@raylinea/contracts';
import { handoverPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { HandoverReport } from '@raylinea/ui/print';
import { useEffect, useMemo } from 'react';
import { PaperLanguage } from './PaperLanguage';

/** The O&M manual, the test report or the work completion report as it is printed, at its true size: on the screen and in the PDF the same. */
export function HandoverPaperSheets(props: { paper: HandoverPaper; onDrawn?: () => void }) {
  return (
    <PaperLanguage>
      <Sheets {...props} />
    </PaperLanguage>
  );
}

function Sheets({ paper, onDrawn }: { paper: HandoverPaper; onDrawn?: () => void }) {
  const { t } = useI18n();
  const words = useMemo(() => handoverPaperWords(t), [t]);
  useEffect(() => onDrawn?.(), [onDrawn]);
  return <HandoverReport paper={paper} words={words} />;
}
