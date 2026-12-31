'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { papersOf, type ResultScreen, type SigningShown } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { drawingSheetName } from '@raylinea/i18n';
import { Pressable } from '@raylinea/ui';
import type { useDrawnSheets } from '../hooks/use-drawn-sheets';
import { StudioDrawingView } from './StudioDrawingView';
import { ResultUnreadNote } from './StudioResultNote';
import { Working } from './StudioSteelTile';

/** The papers that a sign covers, each a press away: whoever signs can see what the name stands on. */
export function SignPapers({
  signing,
  drawn: { sheets, failed },
  wait,
  moves,
  words,
}: {
  signing: SigningShown;
  drawn: ReturnType<typeof useDrawnSheets>;
  /** What is still awaited of them; `null`: nothing. */
  wait: TranslatedText | null;
  moves: ResultScreen['drawings']['moves'];
  words: StudioCanvasWords;
}) {
  const { approval, drawings } = words;
  const { logoUrl, placeAgain } = signing;
  if (sheets?.length === 0) return null;
  const nth = Math.min(signing.sheet ?? 0, (sheets?.length ?? 0) - 1);
  const open = signing.sheet === null ? undefined : sheets?.[nth];
  return (
    <section className="hg-approval-papers" aria-label={approval.covers}>
      <h3>{approval.covers}</h3>
      {sheets === null ? null : (
        <ul className="hg-approval-codes">
          {papersOf(sheets).map(({ sheet, nth: at }) => (
            <li key={sheet.code}>
              <Pressable
                accessibilityLabel={drawingSheetName({ ...sheet, part: null })}
                onPress={() => moves.toSheet(at)}
              >
                {sheet.code}
              </Pressable>
            </li>
          ))}
        </ul>
      )}
      {placeAgain === null ? null : (
        <ResultUnreadNote
          said={drawings.unread(['place'])}
          again={words.tryAgain}
          onAgain={placeAgain}
        />
      )}
      <p className="hg-drawing-wait" role="status">
        {wait === null ? null : (
          <>
            <Working now />
            {wait}
          </>
        )}
        {failed ? drawings.failed : null}
      </p>
      {open === undefined || sheets === null ? null : (
        <StudioDrawingView
          title={drawings.tabs.drawings}
          {...{ sheet: open, nth, count: sheets.length, logoUrl, words }}
          toSheet={moves.toSheet}
          onClose={moves.closeSheet}
        >
          {{ said: null, acts: null }}
        </StudioDrawingView>
      )}
    </section>
  );
}
