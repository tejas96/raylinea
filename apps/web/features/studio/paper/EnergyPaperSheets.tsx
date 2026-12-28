'use client';
import type { EnergyPaper } from '@raylinea/contracts';
import { energyPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { EnergyReport } from '@raylinea/ui/print';
import { useEffect, useMemo } from 'react';
import { PaperLanguage } from './PaperLanguage';

/** A design's year on paper as it is printed, at its true size: on the screen and in the PDF the same. */
export function EnergyPaperSheets(props: { paper: EnergyPaper; onDrawn?: () => void }) {
  return (
    <PaperLanguage>
      <Sheets {...props} />
    </PaperLanguage>
  );
}

function Sheets({ paper, onDrawn }: { paper: EnergyPaper; onDrawn?: () => void }) {
  const { t } = useI18n();
  const words = useMemo(() => energyPaperWords(t), [t]);
  useEffect(() => onDrawn?.(), [onDrawn]);
  return <EnergyReport paper={paper} words={words} />;
}
