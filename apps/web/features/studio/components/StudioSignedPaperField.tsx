'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SignedPaper } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, Pressable, ShellGlyph } from '@raylinea/ui';
import { pickSignedPaper } from '../../../lib/pick-file';
import { Working } from './StudioSteelTile';

type FormWords = StudioCanvasWords['approval']['form'];

function paperLine(paper: SignedPaper, words: FormWords): string {
  if (paper.refused !== null) {
    return paper.refused === 'too-large' ? words.paperTooLarge : words.paperNotTaken;
  }
  if (paper.uploading) return words.addingPaper;
  if (paper.uploadFailed) return words.paperNotAdded;
  return paper.fileId === null ? words.paperKinds : words.paperAdded;
}

/** A paper that was signed by hand: a PDF, or a photo of it. */
export function SignedPaperField({
  paper,
  label,
  words,
  off = false,
}: {
  paper: SignedPaper;
  /** What it is, while no file with a name of its own is picked. */
  label: TranslatedText;
  words: FormWords;
  /** Another press is out: no file is taken, and none taken out. */
  off?: boolean;
}) {
  const wrong = paper.refused !== null || paper.uploadFailed;
  return (
    <div className="hg-approval-file">
      <Pressable
        className="hg-approval-row"
        disabled={off || paper.uploading}
        onPress={() => pickSignedPaper(paper)}
      >
        <ShellGlyph
          name={paper.fileId === null ? 'document' : 'circle-check'}
          size="md"
          tone="secondary"
        />
        <span className="hg-approval-said">
          <b>{paper.picked ?? label}</b>
          <small role="status" data-tone={wrong ? 'danger' : undefined}>
            {paperLine(paper, words)}
          </small>
        </span>
        {paper.uploading ? <Working now /> : null}
      </Pressable>
      {paper.picked === null && paper.fileId === null ? null : (
        <IconButton label={words.dropPaper} variant="ghost" disabled={off} onClick={paper.drop}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      )}
    </div>
  );
}
