'use client';
import type { DrawingsPaper } from '@raylinea/contracts';
import { drawingSheetName } from '@raylinea/i18n';
import { DrawingsPrint } from '@raylinea/ui/print';
import { useEffect } from 'react';

/** The drawings as they are printed, at their true size: on the screen and in the PDF the same. */
export function DrawingsPaperSheets({
  paper: { sheets, logoUrl },
  onDrawn,
}: {
  paper: Pick<DrawingsPaper, 'sheets' | 'logoUrl'>;
  onDrawn?: () => void;
}) {
  useEffect(() => onDrawn?.(), [onDrawn]);
  return <DrawingsPrint {...{ sheets, logoUrl }} nameOf={drawingSheetName} />;
}
