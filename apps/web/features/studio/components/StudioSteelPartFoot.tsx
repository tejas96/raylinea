'use client';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import type { ReactNode } from 'react';

/**
 * The foot of a sheet of the steel: *Undo* first, what the change did beside it, and
 * a blue *Done* under the thumb. No ×: each change stands at once, Undo takes it back. A question's foot
 * is the same, with its own acts in Done's place.
 */
export function StudioSteelPartFoot({
  canUndo,
  words,
  said = null,
  extra = null,
  kind,
  undo = true,
  onUndo,
  onDone,
}: {
  canUndo: boolean;
  words: Pick<StudioCanvasWords, 'undo'> & {
    readonly steel: Pick<StudioCanvasWords['steel'], 'done'>;
  };
  /** What the change did, beside Undo: "+49 kg of steel"; `null` with nothing to say. */
  said?: ReactNode;
  /** A quiet act before Done (*Level*), or a question's own acts where it has no Done. */
  extra?: ReactNode;
  /** The foot of a question or a walkway, laid out as theirs. */
  kind?: 'ask' | 'walks';
  /** Undo stands; `false` for a question its own button answers. */
  undo?: boolean;
  onUndo: () => void;
  /** *Done*; `null` for a question, whose acts are its own. */
  onDone: (() => void) | null;
}) {
  const own = kind === 'ask' ? ' hg-steel-ask-foot' : kind === 'walks' ? ' hg-walks-foot' : '';
  return (
    <div className={`hg-panels-foot${own}`}>
      {undo ? (
        <Button
          variant="ghost"
          size="md"
          disabled={!canUndo}
          onClick={onUndo}
          icon={<ShellGlyph name="undo" size="md" tone="current" />}
        >
          {words.undo}
        </Button>
      ) : null}
      {said}
      <span className="hg-panels-acts">
        {extra}
        {onDone === null ? null : (
          <Button variant="primary" size="md" onClick={onDone}>
            {words.steel.done}
          </Button>
        )}
      </span>
    </div>
  );
}
