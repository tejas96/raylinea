'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type StudioEditing, type StudioSaveState, useSavedFlash } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, Menu, type MenuItem, ShellGlyph } from '@raylinea/ui';
import { useRef } from 'react';

type Glyph = 'check' | 'cloud-off' | 'alert-circle' | 'eye' | 'clock';

interface Mark {
  readonly glyph: Glyph;
  readonly text: TranslatedText;
  readonly tone: 'success' | 'secondary' | 'warning';
  /** A state a person must hear about: a tap opens its words. */
  readonly loud: boolean;
  /** The mark shows; a quiet Saved steps away once its moment is over, its words still spoken. */
  readonly shown: boolean;
  /** Words said at once under the head, never behind a tap: the person can go on; `null`: none. */
  readonly line: TranslatedText | null;
}

/**
 * Where saving stands, as a mark: Saved and Saving are quiet, Saved only for a moment after a save
 * lands; every other state opens its words and shows until it is put right.
 */
function markOf(
  editing: StudioEditing,
  saving: StudioSaveState,
  flash: boolean,
  words: StudioCanvasWords,
): Mark | null {
  if (editing.kind === 'opening') return null;
  if (editing.kind === 'view-only') {
    const text = editing.editor === null ? words.viewOnly : words.editingNow(editing.editor.name);
    return { glyph: 'eye', text, tone: 'secondary', loud: true, shown: true, line: null };
  }
  switch (saving.kind) {
    case 'saving':
      return {
        glyph: 'clock',
        text: words.saving,
        tone: 'secondary',
        loud: false,
        shown: true,
        line: null,
      };
    case 'offline':
      return {
        glyph: 'cloud-off',
        text: words.offline,
        tone: 'warning',
        loud: true,
        shown: true,
        line: editing.kind === 'editor' ? words.offlineGoOn : null,
      };
    case 'failed':
    case 'saved-first':
      return {
        glyph: 'alert-circle',
        text: words.failed,
        tone: 'warning',
        loud: true,
        shown: true,
        line: null,
      };
    default:
      return {
        glyph: 'check',
        text: words.saved,
        tone: 'success',
        loud: false,
        shown: flash,
        line: null,
      };
  }
}

/**
 * The save mark at the head's end, before the compass: whether each change is saved, waits for the
 * connection, or is view-only and whose turn it is. Its place stays while a quiet Saved is away, so
 * the compass never moves. A mark names itself, so its words are spoken, never shown, and the
 * box is a live region that tells a screen reader each change. A state that needs the person opens
 * its words on a tap, with Try again for a save that failed, and the way out of the studio for a
 * save that cannot go now — the steps' way back waits for the save.
 */
export function StudioSaveMark({
  editing,
  saving,
  words,
  onRetry,
  onLeave,
}: {
  editing: StudioEditing;
  saving: StudioSaveState;
  words: StudioCanvasWords;
  onRetry: () => void;
  /** Out of the studio. */
  onLeave: () => void;
}) {
  const box = useRef<HTMLOutputElement>(null);
  const flash = useSavedFlash(saving.kind);
  const mark = markOf(editing, saving, flash, words);
  if (mark === null) return null;
  const glyph = <ShellGlyph name={mark.glyph} size="md" tone={mark.tone} />;
  const items: MenuItem[] = [{ key: 'state', label: mark.text, icon: glyph, disabled: true }];
  if (saving.kind === 'failed' && editing.kind === 'editor') {
    items.push({
      key: 'retry',
      label: words.tryAgain,
      icon: <ShellGlyph name="retry" size="sm" tone="current" />,
      // Try again takes its own trigger away: the mark's box keeps the focus.
      onSelect: () => {
        onRetry();
        requestAnimationFrame(() => box.current?.focus());
      },
    });
  }
  if (editing.kind === 'editor' && mark.tone === 'warning') {
    items.push({
      key: 'leave',
      label: words.leave,
      icon: <ShellGlyph name="chevron-left" size="sm" tone="current" />,
      onSelect: onLeave,
    });
  }
  return (
    <output ref={box} tabIndex={-1} className="hg-studio-save">
      <span className="hg-spoken-only">{mark.text}</span>
      {mark.loud ? (
        <Menu
          label={mark.text}
          align="end"
          items={items}
          trigger={(opener) => (
            <IconButton label={mark.text} variant="ghost" opener={opener}>
              {glyph}
            </IconButton>
          )}
        />
      ) : (
        <span className="hg-studio-save-quiet" data-shown={mark.shown}>
          {glyph}
        </span>
      )}
    </output>
  );
}

/**
 * The save mark's words, said at once in a line under the head where the person must know them to go
 * on: with no connection every change stays here and the work goes on, and the
 * words say so instead of waiting behind a tap on the head's cloud. The mark's box already announces the
 * offline state, so this line is not a second live region. `null` with nothing to say.
 */
export function StudioSaveLine({
  editing,
  saving,
  words,
}: {
  editing: StudioEditing;
  saving: StudioSaveState;
  words: StudioCanvasWords;
}) {
  const mark = markOf(editing, saving, false, words);
  if (mark?.line == null) return null;
  return (
    <p className="hg-studio-glass hg-walks-top">
      <ShellGlyph name={mark.glyph} size="md" tone={mark.tone} />
      <span>{mark.line}</span>
    </p>
  );
}
