'use client';
import type { BomShown } from '@raylinea/data/react';
import type { BomFigures, StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import { type FootUndo, StudioFootUndo } from './StudioFootUndo';

/** Undo and Redo of the BOM's window; `null` for a person who may only look. */
export interface BomTools {
  readonly undo: FootUndo;
  readonly onRedo: () => void;
}

/** What the window says once of the last act: an Undo, the drawings changed, or no room for one more change. */
function saidOf({ undone, redrawn, full }: BomShown, words: StudioCanvasWords, say: BomFigures) {
  const { bom } = words;
  if (full) return bom.change.full;
  if (redrawn !== null) return bom.change.redrawn(redrawn);
  if (undone === null || undone.heard) return null;
  // An item kept by hand that is a line of the design again is one item, said once.
  const names = new Set(undone.lines.map((line) => bom.name(line, say)));
  return bom.change.undone([...names], undone.step);
}

/**
 * The end of a head in the BOM's window: Undo, Redo once something was taken back here, and ×; with the one
 * line under it that says what the last act did. Undo changes the design: nothing it takes back goes unsaid.
 */
export function BomToolsAt({
  list,
  words,
  say,
  tools,
  said,
  onClose,
}: {
  list: BomShown;
  words: StudioCanvasWords;
  say: BomFigures;
  tools: BomTools | null;
  /** The line is said here: the card, while one is open, says it in the list's place. */
  said: boolean;
  onClose: () => void;
}) {
  const line = said ? saidOf(list, words, say) : null;
  return (
    <>
      <span className="hg-bom-tools">
        {tools === null ? null : <StudioFootUndo undo={tools.undo} />}
        {tools === null || list.undone === null ? null : (
          <IconButton label={words.redo} variant="ghost" onClick={tools.onRedo}>
            <ShellGlyph name="redo" size="md" />
          </IconButton>
        )}
        <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </span>
      <span className="hg-bom-said" role="status">
        {line}
      </span>
    </>
  );
}
