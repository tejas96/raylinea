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

/** `null`: it did not come. */
function readOf(url: string): Promise<HTMLImageElement | null> {
  const picture = new Image();
  picture.src = url;
  return picture.decode().then(
    () => picture,
    () => null,
  );
}

/** What the sheets draw among their lines, where the page does not wait for a picture. */
interface PicturesRead {
  /** `null`: the company has none, or it did not come, and its first letters stand there. */
  readonly logoUrl: string | null;
  /** The views of the 3D that the sheets have a room for: held, so the sheets draw them at once. `null`: one is missing. */
  readonly views: readonly HTMLImageElement[] | null;
}

/** `null`: they are still read. */
function usePicturesRead({ sheets, logoUrl, pictures }: DrawingsPaper): PicturesRead | null {
  const [read, setRead] = useState<PicturesRead | null>(null);
  useEffect(() => {
    let left = false;
    const views = sheets.flatMap((sheet) =>
      (sheet.pictures ?? []).map(({ key }) => pictures?.[key]),
    );
    const viewsRead = Promise.all(views.map((url) => (url === undefined ? null : readOf(url))));
    void Promise.all([logoUrl === null ? null : readOf(logoUrl), viewsRead]).then(
      ([logo, each]) => {
        if (left) return;
        const held = each.filter((view) => view !== null);
        setRead({
          logoUrl: logo === null ? null : logoUrl,
          views: held.length === each.length ? held : null,
        });
      },
    );
    return () => {
      left = true;
    };
  }, [sheets, logoUrl, pictures]);
  return read;
}

function PrintedDrawings({ paper }: { paper: DrawingsPaper }) {
  const { t } = useI18n();
  const [drawn, setDrawn] = useState(false);
  const [lost, setLost] = useState(false);
  const read = usePicturesRead(paper);
  usePrintReady(drawn);
  usePrintRefused(lost || read?.views === null, 'picture');
  usePrintTitle(drawingsPaperWords(t).titleFor(paper.reader));
  const onDrawn = useCallback(() => setDrawn(true), []);
  if (read === null || read.views === null) return null;
  return (
    // As wide as a sheet, and not as the window: a picture is taken of it.
    <div
      {...{ [PRINT_PICTURE_ATTRIBUTE]: '' }}
      style={{ inlineSize: 'max-content' }}
      onErrorCapture={({ target }) => {
        // The first letters stand in for a logo, and nothing for a view.
        if (target instanceof SVGImageElement && target.href.baseVal !== read.logoUrl)
          setLost(true);
      }}
    >
      <DrawingsPaperSheets paper={{ ...paper, logoUrl: read.logoUrl }} onDrawn={onDrawn} />
    </div>
  );
}
