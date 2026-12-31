'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type DrawingsShown,
  type ResultScreen,
  type SheetGroup,
  sheetGroupsOf,
} from '@raylinea/data/react';
import { type MeasurementSystem, PAPER_LANGUAGE } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable } from '@raylinea/ui';
import { DesignDrawing } from '@raylinea/ui/print';
import type { Ref } from 'react';
import { useDrawnSheets } from '../hooks/use-drawn-sheets';
import { DrawingsActs, DrawingsSaid, StudioDrawingsPaper } from './StudioDrawingsPaper';
import { StudioDrawingView } from './StudioDrawingView';
import { ResultFirstNote, ResultUnreadNote } from './StudioResultNote';
import { ResultTabsHead } from './StudioResultTabs';
import { Working } from './StudioSteelTile';

/** The sheets of one kind, each as it is, small, over its number and its name; a press opens it. */
function Group({
  group: { group, sheets, missing },
  words: { group: names, missing: why },
  logoUrl,
  toSheet,
}: {
  group: SheetGroup;
  words: Pick<StudioCanvasWords['drawings'], 'group' | 'missing'>;
  logoUrl: string | null;
  toSheet: (nth: number) => void;
}) {
  return (
    <section className="hg-drawing-group" aria-label={names[group]}>
      <h3>{names[group]}</h3>
      {sheets.length === 0 ? null : (
        <ul className="hg-drawing-tiles">
          {sheets.map(({ sheet, nth }) => (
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
      )}
      {missing === null ? null : <p>{why[missing]}</p>}
    </section>
  );
}

/** What there is to say over the sheets: what the steps have still to do, what could not be read, and the wait. */
function Notes({
  result,
  shown: { notes, unread, canRetry },
  words,
  units,
  failed,
  wait,
}: Pick<Facts, 'result' | 'shown' | 'words' | 'units'> & {
  failed: boolean;
  wait: TranslatedText | null;
}) {
  const { drawings } = words;
  const { readAgain } = result.drawings.moves;
  return (
    <>
      {notes.map((note) => (
        <ResultFirstNote
          key={`${note.kind} ${note.step}`}
          {...{ note, words, units, moves: result.moves }}
        />
      ))}
      {unread.length === 0 ? null : (
        <ResultUnreadNote
          said={drawings.unread(unread)}
          again={canRetry ? words.tryAgain : null}
          onAgain={readAgain}
        />
      )}
      {failed ? <ResultUnreadNote said={drawings.failed} again={null} onAgain={readAgain} /> : null}
      <p className="hg-drawing-wait" role="status">
        {wait === null ? null : (
          <>
            <Working now />
            {wait}
          </>
        )}
      </p>
    </>
  );
}

interface Facts {
  readonly result: Pick<ResultScreen, 'moves' | 'drawings' | 'drawingsPaper' | 'approval'>;
  readonly shown: DrawingsShown;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
  readonly footRef: Ref<HTMLElement> | null;
}

/** The drawings of the design as it stands now: beside the house on a laptop, a sheet on a phone. */
export function StudioDrawings({ result, shown, words, units, footRef }: Facts) {
  const { drawings } = words;
  const { moves } = result.drawings;
  const { logoUrl } = shown;
  const { sheets, failed, old } = useDrawnSheets(shown);
  const nth = Math.min(shown.sheet ?? 0, (sheets?.length ?? 0) - 1);
  const open = shown.sheet === null ? undefined : sheets?.[nth];
  const groups = sheets === null ? [] : sheetGroupsOf(sheets, shown.noWiring);
  const waits = !failed && (shown.coming || old || sheets === null);
  const wait = waits ? drawings[sheets === null ? 'making' : 'coming'] : null;
  const facts = {
    ...{ paper: result.drawingsPaper, words },
    // A paper is of what stands here: none is asked for while that may still change.
    off: failed ? drawings.failed : wait,
  };
  const paperOpen = result.drawingsPaper.shown !== null;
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
          <Notes {...{ result, shown, words, units, failed, wait }} />
          {groups.map((group) => (
            <Group
              key={group.group}
              {...{ group, logoUrl, toSheet: moves.toSheet, words: drawings }}
            />
          ))}
        </div>
        <div className="hg-side-foot">
          <DrawingsSaid {...facts} over={paperOpen || open !== undefined} />
          <div className="hg-side-acts">
            <DrawingsActs {...facts} file={{ use: 'dxf' }} />
          </div>
        </div>
      </div>
      {open === undefined || sheets === null ? null : (
        <StudioDrawingView
          {...{ sheet: open, nth, count: sheets.length, logoUrl, words }}
          toSheet={moves.toSheet}
          onClose={moves.closeSheet}
        >
          {{
            said: <DrawingsSaid {...facts} over={paperOpen} sheet={open} />,
            acts: <DrawingsActs {...facts} file={{ use: 'png', sheet: open }} />,
          }}
        </StudioDrawingView>
      )}
      <StudioDrawingsPaper {...facts} />
    </section>
  );
}
