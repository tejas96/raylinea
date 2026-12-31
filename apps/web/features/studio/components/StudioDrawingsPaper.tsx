'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type DrawingsFile,
  type DrawingsPaperAsk,
  type DrawingsPaperScreen,
  pressSeenOn,
} from '@raylinea/data/react';
import type { DrawnSheet } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import { paperTaker } from '../hooks/paper-taker';
import { useFilesLeave } from '../hooks/use-phone-files';
import { DrawingsPaperSheets } from '../paper/DrawingsPaperSheets';
import { PaperFileActs, PaperSaid, paperActOf } from './StudioPaperFile';
import { StudioPaperView } from './StudioPaperView';

interface Facts {
  readonly paper: DrawingsPaperScreen;
  readonly words: StudioCanvasWords;
}

const takeOf =
  ({ moves }: DrawingsPaperScreen) =>
  (ask: DrawingsPaperAsk) =>
    moves.take(ask, paperTaker(ask.use));

const IDLE = { kind: 'idle' } as const;

/** Where a press for the drawings stands, for the place on top; `sheet`: the one that it shows. */
export function DrawingsSaid({
  paper,
  words,
  over,
  sheet,
}: Facts & { over: boolean; sheet?: DrawnSheet }) {
  const out = over ? IDLE : pressSeenOn(paper.out, sheet);
  return <PaperSaid {...{ out, words }} onAgain={takeOf(paper)} />;
}

/** *Print or send* of the drawings, and the file of this place. */
export function DrawingsActs({
  paper,
  words,
  file,
  off,
}: Facts & {
  file: DrawingsFile;
  /** Why none can be asked for now; `null`: it can. */
  off: TranslatedText | null;
}) {
  const leaves = useFilesLeave();
  const seen = pressSeenOn(paper.out, file.use === 'png' ? file.sheet : undefined);
  const stands = paperActOf(seen, off);
  const take = takeOf(paper);
  return (
    <>
      {leaves ? (
        <Button
          variant="secondary"
          icon={<ShellGlyph name="download" size="md" />}
          {...stands(file.use)}
          onClick={() => take(file)}
        >
          {words.drawings[file.use]}
        </Button>
      ) : null}
      <Button
        variant="primary"
        icon={<ShellGlyph name="printer" size="md" />}
        {...stands('look')}
        onClick={() => take({ use: 'look' })}
      >
        {words.bom.papers.title}
      </Button>
    </>
  );
}

/** The drawings on paper, over everything: as they are printed, with *Save PDF* and *Send* under them. */
export function StudioDrawingsPaper({ paper, words }: Facts) {
  const { shown, out, moves } = paper;
  const take = takeOf(paper);
  if (shown === null) return null;
  return (
    <StudioPaperView
      paperId={shown.id}
      title={words.drawings.tab}
      closeWord={words.closeCard}
      onClose={moves.close}
      sheetsOf={(onDrawn) => <DrawingsPaperSheets paper={shown} onDrawn={onDrawn} />}
    >
      {{
        said: <PaperSaid {...{ out, words }} onAgain={take} />,
        acts: <PaperFileActs {...{ out, words }} onTake={(use) => take({ use })} />,
      }}
    </StudioPaperView>
  );
}
