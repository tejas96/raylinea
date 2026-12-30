'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  awaitedOf,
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
import { drawnWaitOf, useDrawnSheets } from '../hooks/use-drawn-sheets';
import { usePageFocus } from '../hooks/use-page-focus';
import { useShotAddresses } from '../hooks/use-shot-addresses';
import { DrawingsActs, DrawingsSaid } from './StudioDrawingsPaper';
import { StudioDrawingView } from './StudioDrawingView';
import { StudioPaperSet } from './StudioPaperSet';
import { ResultFirstNote, ResultUnreadNote } from './StudioResultNote';
import { ResultTabsHead } from './StudioResultTabs';
import { Working } from './StudioSteelTile';

/** The sheets of one kind, each as it is, small, over its number and its name; a press opens it. */
function Group({
  group: { group, sheets, missing },
  words: { group: names, missing: why },
  logoUrl,
  pictures,
  toSheet,
}: {
  group: SheetGroup;
  words: Pick<StudioCanvasWords['drawings'], 'group' | 'missing'>;
  logoUrl: string | null;
  pictures: Readonly<Record<string, string>>;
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
                  <DesignDrawing {...{ sheet, logoUrl, pictures }} label={null} />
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
  shown: { notes, unread, canRetry, views },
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
      {views.again === null ? null : (
        <ResultUnreadNote said={drawings.noViews} again={words.tryAgain} onAgain={views.again} />
      )}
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
  readonly result: Pick<
    ResultScreen,
    'moves' | 'drawings' | 'drawingsPaper' | 'paperSet' | 'roofPapers' | 'approval' | 'yearOpens'
  >;
  readonly shown: DrawingsShown;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
  readonly footRef: Ref<HTMLElement> | null;
}

/**
 * Which page stands in the window, for the keyboard: where a set comes to wait for a sign, its drawings can be ticked no
 * more.
 */
function pageOf({ print }: DrawingsShown, set: ResultScreen['paperSet']): string {
  if (print === null) return 'sheets';
  return awaitedOf(print, set) === null ? 'print' : 'waits';
}

/** The drawings of the design as it stands now: beside the house on a laptop, a sheet on a phone. */
export function StudioDrawings({ result, shown, words, units, footRef }: Facts) {
  const { drawings } = words;
  const { moves } = result.drawings;
  const { logoUrl } = shown;
  const drawn = useDrawnSheets(shown);
  const { sheets, failed } = drawn;
  const pictures = useShotAddresses(shown.views.shots);
  const nth = Math.min(shown.sheet ?? 0, (sheets?.length ?? 0) - 1);
  const open = shown.sheet === null ? undefined : sheets?.[nth];
  const groups = sheets === null ? [] : sheetGroupsOf(sheets, shown);
  const wait = drawnWaitOf(shown.coming, drawn, drawings);
  // A paper is of what stands here: none is asked for while that may still change.
  const off = failed ? drawings.failed : wait;
  // It waits for its pictures by itself, so their making stops no press.
  const said = wait ?? (shown.views.coming && !failed ? drawings.viewsComing : null);
  const facts = { paper: result.drawingsPaper, words, onPrint: () => moves.print('all') };
  const { print, unread } = shown;
  const signsAgain = unread.includes('signs') ? moves.readAgain : null;
  const holder = usePageFocus(pageOf(shown, result.paperSet));
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-side"
      data-part="drawings"
      aria-label={drawings.tab}
    >
      <div ref={holder} className="hg-side-page">
        {print === null ? (
          <>
            <ResultTabsHead at="drawings" title={drawings.tab} {...{ words, result }} />
            <div className="hg-side-body">
              <Notes {...{ result, shown, words, units, failed, wait: said }} />
              {groups.map((group) => (
                <Group
                  key={group.group}
                  {...{ group, logoUrl, pictures, toSheet: moves.toSheet, words: drawings }}
                />
              ))}
            </div>
            <div className="hg-side-foot">
              {/* Under an open sheet nothing is said: a sheet tells of its own file alone. */}
              <DrawingsSaid {...facts} place={open === undefined ? { at: 'all' } : null} />
              <div className="hg-side-acts">
                <DrawingsActs {...{ ...facts, off }} file={{ use: 'dxf' }} />
              </div>
            </div>
          </>
        ) : (
          <StudioPaperSet {...{ result, print, shown, sheets, signsAgain, words, units, off }} />
        )}
      </div>
      {open === undefined || sheets === null ? null : (
        <StudioDrawingView
          {...{ sheet: open, nth, count: sheets.length, logoUrl, pictures, words }}
          toSheet={moves.toSheet}
          onClose={moves.closeSheet}
        >
          {{
            said: <DrawingsSaid {...facts} place={{ at: 'sheet', sheet: open }} />,
            acts: <DrawingsActs {...{ ...facts, off }} file={{ use: 'png', sheet: open }} />,
          }}
        </StudioDrawingView>
      )}
    </section>
  );
}
