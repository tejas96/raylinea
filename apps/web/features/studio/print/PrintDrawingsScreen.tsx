'use client';
import type { DrawingsPaper } from '@raylinea/contracts';
import { PRINT_PICTURE_ATTRIBUTE } from '@raylinea/contracts/workflows';
import { usePrintableDrawingsPaper } from '@raylinea/data/react';
import { drawingsPaperWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { useCallback, useEffect, useState } from 'react';
import { usePrintReady, usePrintRefused, usePrintTitle } from '../../../lib/use-print-ready';
import { DrawingsPaperSheets } from '../paper/DrawingsPaperSheets';
import { PaperLanguage } from '../paper/PaperLanguage';

/**
 * The printer's page of a design's drawings: every sheet, or the one that the grant is for. It opens as
 * `PrintPaperScreen` does.
 */
export function PrintDrawingsScreen({ paperId, grant }: { paperId: string; grant: string }) {
  const read = usePrintableDrawingsPaper(paperId, grant);
  usePrintRefused(read.kind === 'failed');
  if (read.kind !== 'ready') return null;
  return (
    <PaperLanguage>
      <PrintedDrawings paper={read.value} />
    </PaperLanguage>
  );
}

/**
 * The logo once it is there, and `null` for a company without one or where it does not come: the sheets draw it
 * among their lines, where the page does not wait for a picture. `undefined`: it is still read.
 */
function useLogoRead(url: string | null): string | null | undefined {
  const [read, setRead] = useState<string | null | undefined>(url === null ? null : undefined);
  useEffect(() => {
    if (url === null) return;
    let left = false;
    const say = (to: string | null) => {
      if (!left) setRead(to);
    };
    const picture = new Image();
    picture.src = url;
    picture.decode().then(
      () => say(url),
      () => say(null),
    );
    return () => {
      left = true;
    };
  }, [url]);
  return read;
}

function PrintedDrawings({ paper }: { paper: DrawingsPaper }) {
  const { t } = useI18n();
  const [drawn, setDrawn] = useState(false);
  const logoUrl = useLogoRead(paper.logoUrl);
  usePrintReady(drawn);
  usePrintTitle(drawingsPaperWords(t).title);
  const onDrawn = useCallback(() => setDrawn(true), []);
  if (logoUrl === undefined) return null;
  return (
    // As wide as a sheet, and not as the window: a picture is taken of it.
    <div {...{ [PRINT_PICTURE_ATTRIBUTE]: '' }} style={{ inlineSize: 'max-content' }}>
      <DrawingsPaperSheets paper={{ sheets: paper.sheets, logoUrl }} onDrawn={onDrawn} />
    </div>
  );
}
