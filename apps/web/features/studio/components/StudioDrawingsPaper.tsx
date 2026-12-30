'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type DrawingsFile,
  type DrawingsPaperScreen,
  type DrawingsPlace,
  isUnpicturedAt,
  pressSeenAt,
} from '@raylinea/data/react';
import type { DrawingReader } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import { drawingsTakeOf } from '../hooks/paper-taker';
import { useFilesLeave } from '../hooks/use-phone-files';
import { DrawingsPaperSheets } from '../paper/DrawingsPaperSheets';
import { PaperFileActs, PaperSaid, paperActOf } from './StudioPaperFile';
import { StudioPaperView } from './StudioPaperView';

interface Facts {
  readonly paper: DrawingsPaperScreen;
  readonly words: StudioCanvasWords;
}

const IDLE = { kind: 'idle' } as const;

/** Where a press for a file of the drawings stands; `place`: where a person looks, `null` with another one over it. */
export function DrawingsSaid({ paper, words, place }: Facts & { place: DrawingsPlace | null }) {
  const out = place === null ? IDLE : pressSeenAt(paper.file, place);
  const lacks = place !== null && isUnpicturedAt(paper, place);
  const rest = lacks ? { words: words.drawings.print.unpictured, onAgain: null } : null;
  return <PaperSaid {...{ out, rest, words }} onAgain={drawingsTakeOf(paper)} />;
}

/** The file of this place, and the way to *Print or send*. */
export function DrawingsActs({
  paper,
  words,
  file,
  off,
  onPrint,
}: Facts & {
  file: DrawingsFile;
  /** Why no file can be asked for now; `null`: it can. */
  off: TranslatedText | null;
  onPrint: () => void;
}) {
  const leaves = useFilesLeave();
  const stands = paperActOf(paper.file, off);
  return (
    <>
      {leaves ? (
        <Button
          variant="secondary"
          icon={<ShellGlyph name="download" size="md" />}
          {...stands(file.use)}
          onClick={() => drawingsTakeOf(paper)(file)}
        >
          {words.drawings[file.use]}
        </Button>
      ) : null}
      <Button
        variant="primary"
        size="md"
        icon={<ShellGlyph name="printer" size="md" />}
        onClick={onPrint}
      >
        {words.bom.papers.title}
      </Button>
    </>
  );
}

/** What the paper has not: its 3D views. Where they only failed, a press tries once more. */
export function viewsLeftOut(
  { viewsLeftOut: why, moves }: DrawingsPaperScreen,
  reader: DrawingReader,
  { drawings }: StudioCanvasWords,
) {
  if (why === null) return null;
  const onAgain = why === 'failed' ? () => moves.again(reader) : null;
  return { words: drawings.print.viewsLeftOut[why], onAgain };
}

/** The drawings on paper, over everything: as they are printed, with *Save PDF* and *Send* under them. */
export function StudioDrawingsPaper({ paper, reader, words }: Facts & { reader: DrawingReader }) {
  const { shown, out, moves } = paper;
  const take = drawingsTakeOf(paper);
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
        said: (
          <PaperSaid {...{ out, words }} rest={viewsLeftOut(paper, reader, words)} onAgain={take} />
        ),
        acts: <PaperFileActs {...{ out, words }} onTake={(use) => take({ use, reader })} />,
      }}
    </StudioPaperView>
  );
}
