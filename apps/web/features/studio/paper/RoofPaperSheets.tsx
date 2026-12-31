'use client';
import type { RoofPaper } from '@raylinea/contracts';
import { roofPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { RoofCertificate } from '@raylinea/ui/print';
import { useEffect, useMemo } from 'react';
import { PaperLanguage } from './PaperLanguage';

/** A roof certificate as it is printed, at its true size: on the screen and in the PDF the same. */
export function RoofPaperSheets(props: { paper: RoofPaper; onDrawn?: () => void }) {
  return (
    <PaperLanguage>
      <Sheets {...props} />
    </PaperLanguage>
  );
}

function Sheets({ paper, onDrawn }: { paper: RoofPaper; onDrawn?: () => void }) {
  const { t } = useI18n();
  const words = useMemo(() => roofPaperWords(t), [t]);
  useEffect(() => onDrawn?.(), [onDrawn]);
  return <RoofCertificate paper={paper} words={words} />;
}
