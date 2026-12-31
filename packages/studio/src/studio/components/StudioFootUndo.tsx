'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { IconButton, ShellGlyph } from '@raylinea/ui';

interface FootWalk {
  readonly label: TranslatedText;
  /** Off, it stays in its place, dim. */
  readonly can: boolean;
  readonly onPress: () => void;
}

/**
 * The step's Undo and Redo where its tools do not stand: at a phone's foot, and in the head of the BOM's
 * window, on a laptop too. `null` elsewhere, and for a reader who may not change the design.
 */
export interface FootUndo extends FootWalk {
  readonly redo: FootWalk;
}

/** Undo and Redo where they stand (`stands`: there is a place for them, and the reader may change the design). */
export function footUndoOf(
  studio: {
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    readonly moves: { readonly undo: () => void; readonly redo: () => void };
  },
  words: { readonly undo: TranslatedText; readonly redo: TranslatedText },
  stands: boolean,
): FootUndo | null {
  if (!stands) return null;
  const { moves, canUndo, canRedo } = studio;
  return {
    ...{ label: words.undo, can: canUndo, onPress: moves.undo },
    redo: { label: words.redo, can: canRedo, onPress: moves.redo },
  };
}

function WalkButton({ walk, glyph }: { walk: FootWalk; glyph: 'undo' | 'redo' }) {
  return (
    <IconButton label={walk.label} variant="ghost" disabled={!walk.can} onClick={walk.onPress}>
      <ShellGlyph name={glyph} size="md" />
    </IconButton>
  );
}

/**
 * Undo with Redo after it, each as its glyph alone, which names itself. Both keep their place, dim while
 * they have nothing to do: a second tap on Undo never lands on another button. `alone`: a card, or the
 * weather's chips, with room for Undo only.
 */
export function StudioFootUndo({ undo, alone = false }: { undo: FootUndo; alone?: boolean }) {
  return (
    <span className="hg-foot-undo">
      <WalkButton walk={undo} glyph="undo" />
      {alone ? null : <WalkButton walk={undo.redo} glyph="redo" />}
    </span>
  );
}
