'use client';
import type { BasisPaper } from '@raylinea/contracts';
import { basisPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { DesignBasis } from '@raylinea/ui/print';
import { useEffect, useMemo } from 'react';
import { PaperLanguage } from './PaperLanguage';

/** A design basis report as it is printed, at its true size: on the screen and in the PDF the same. */
export function BasisPaperSheets(props: { paper: BasisPaper; onDrawn?: () => void }) {
  return (
    <PaperLanguage>
      <Sheets {...props} />
    </PaperLanguage>
  );
}

function Sheets({ paper, onDrawn }: { paper: BasisPaper; onDrawn?: () => void }) {
  const { t } = useI18n();
  const words = useMemo(() => basisPaperWords(t), [t]);
  useEffect(() => onDrawn?.(), [onDrawn]);
  return <DesignBasis paper={paper} words={words} />;
}
