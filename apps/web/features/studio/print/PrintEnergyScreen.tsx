'use client';
import type { EnergyPaper } from '@raylinea/contracts';
import { usePrintableEnergyPaper } from '@raylinea/data/react';
import { energyPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useCallback, useState } from 'react';
import { usePrintReady, usePrintRefused, usePrintTitle } from '../../../lib/use-print-ready';
import { EnergyPaperSheets } from '../paper/EnergyPaperSheets';
import { PaperLanguage } from '../paper/PaperLanguage';

/** The printer's page of a design's year: the same sheets as the screen's. It opens as `PrintPaperScreen` does. */
export function PrintEnergyScreen({ paperId, grant }: { paperId: string; grant: string }) {
  const read = usePrintableEnergyPaper(paperId, grant);
  usePrintRefused(read.kind === 'failed');
  if (read.kind !== 'ready') return null;
  return (
    <PaperLanguage>
      <PrintedReport paper={read.value} />
    </PaperLanguage>
  );
}

function PrintedReport({ paper }: { paper: EnergyPaper }) {
  const { t } = useI18n();
  const [drawn, setDrawn] = useState(false);
  usePrintReady(drawn);
  usePrintTitle(energyPaperWords(t).title);
  const onDrawn = useCallback(() => setDrawn(true), []);
  return <EnergyPaperSheets paper={paper} onDrawn={onDrawn} />;
}
