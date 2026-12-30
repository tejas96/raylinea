'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  type DrawingsFile,
  type DrawingsFilesScreen,
  type DrawingsPlace,
  isUnpicturedAt,
  pressSeenAt,
} from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import { drawingsTakeOf } from '../hooks/paper-taker';
import { useFilesLeave } from '../hooks/use-phone-files';
import { PaperSaid, paperActOf } from './StudioPaperFile';

interface Facts {
  readonly paper: DrawingsFilesScreen;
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
