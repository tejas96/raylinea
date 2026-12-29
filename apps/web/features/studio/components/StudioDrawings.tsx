'use client';
import type { DrawingsShown, ResultScreen } from '@raylinea/data/react';
import { type DrawnSheet, type MeasurementSystem, PAPER_LANGUAGE } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable } from '@raylinea/ui';
import { DesignDrawing } from '@raylinea/ui/print';
import type { Ref } from 'react';
import { useDrawnSheets } from '../hooks/use-drawn-sheets';
import { StudioDrawingView } from './StudioDrawingView';
import { ResultFirstNote, ResultUnreadNote } from './StudioResultNote';
import { ResultTabsHead } from './StudioResultTabs';
import { Working } from './StudioSteelTile';

/** Each sheet as it is, small, over its number and its name; a press opens it. */
function Tiles({
  sheets,
  logoUrl,
  toSheet,
}: {
  sheets: readonly DrawnSheet[];
  logoUrl: string | null;
  toSheet: (nth: number) => void;
}) {
  return (
    <ul className="hg-drawing-tiles">
      {sheets.map((sheet, nth) => (
        <li key={`${sheet.code} ${sheet.part}`}>
          <Pressable className="hg-drawing-tile" onPress={() => toSheet(nth)}>
            <span className="hg-drawing-small">
              <DesignDrawing {...{ sheet, logoUrl }} label={null} />
            </span>
            <span lang={PAPER_LANGUAGE}>
              <b>{sheet.code}</b> {sheet.title}
              {sheet.part === null ? null : `, ${sheet.part}`}
            </span>
          </Pressable>
        </li>
      ))}
    </ul>
  );
}

/** The drawings of the design as it stands now: beside the house on a laptop, a sheet on a phone. */
export function StudioDrawings({
  result,
  shown,
  words,
  units,
  footRef,
}: {
  result: Pick<ResultScreen, 'moves' | 'drawings' | 'approval'>;
  shown: DrawingsShown;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  footRef: Ref<HTMLElement> | null;
}) {
  const { drawings } = words;
  const { moves } = result.drawings;
  const { logoUrl, notes, coming, unread } = shown;
  const { sheets, failed, old } = useDrawnSheets(shown);
  const nth = Math.min(shown.sheet ?? 0, (sheets?.length ?? 0) - 1);
  const open = shown.sheet === null ? undefined : sheets?.[nth];
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-side"
      data-part="drawings"
      aria-label={drawings.tab}
    >
      <div className="hg-side-page">
        <ResultTabsHead at="drawings" title={drawings.tab} {...{ words, result }} />
        <div className="hg-side-body">
          {notes.map((note) => (
            <ResultFirstNote
              key={`${note.kind} ${note.step}`}
              {...{ note, words, units, moves: result.moves }}
            />
          ))}
          {unread.length === 0 ? null : (
            <ResultUnreadNote
              said={drawings.unread(unread)}
              again={shown.canRetry ? words.tryAgain : null}
              onAgain={moves.readAgain}
            />
          )}
          {failed ? (
            <ResultUnreadNote said={drawings.failed} again={null} onAgain={moves.readAgain} />
          ) : null}
          <p className="hg-drawing-wait" role="status">
            {(coming || old) && !failed ? (
              <>
                <Working now />
                {sheets === null ? drawings.making : drawings.coming}
              </>
            ) : null}
          </p>
          {sheets === null ? null : <Tiles {...{ sheets, logoUrl, toSheet: moves.toSheet }} />}
        </div>
      </div>
      {open === undefined || sheets === null ? null : (
        <StudioDrawingView
          {...{ sheet: open, nth, count: sheets.length, logoUrl, words }}
          toSheet={moves.toSheet}
          onClose={moves.closeSheet}
        />
      )}
    </section>
  );
}
