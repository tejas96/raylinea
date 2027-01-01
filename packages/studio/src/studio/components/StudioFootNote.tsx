'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { MessageTone } from '@raylinea/domain';
import { Button, IconButton, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';

const TONE_GLYPH: Readonly<Record<MessageTone, ShellGlyphName>> = {
  info: 'info',
  warning: 'alert-triangle',
  error: 'alert-circle',
};

/** A note's one act, or its ×: words, and what a press does. */
export interface FootNoteAct {
  readonly label: TranslatedText;
  readonly onPress: () => void;
}

/**
 * The one note the studio's foot says: a round tone mark, one short line — what
 * happened, then what to do — its one act right after the words, and ×. A choice puts its chips
 * under the words. The bar's message, LiDAR's foot and why LiDAR is off are all this part.
 */
export function StudioFootNote({
  tone,
  line,
  act,
  chips = null,
  close,
  aboveJob = false,
  actsRef,
  className,
  sign = null,
}: {
  /** The mark in place of the tone's glyph: a check, or a step's number. */
  sign?: ShellGlyphName | number | null;
  tone: MessageTone;
  line: TranslatedText;
  act: FootNoteAct | null;
  /** A choice's chips, in one row under the words. */
  chips?: ReactNode;
  /** ×, and what closing means for this note; `null`: a note with nothing to press. */
  close: FootNoteAct | null;
  /** A job holds the foot: on a wide screen the note stands just above it. */
  aboveJob?: boolean;
  /** Where focus goes once a press swaps the note: its act, else its first control. */
  actsRef?: Ref<HTMLDivElement>;
  /** The holder's own place (LiDAR's foot). */
  className?: string;
}) {
  return (
    <div
      ref={actsRef}
      className={`hg-studio-glass hg-studio-bar${className === undefined ? '' : ` ${className}`}`}
      data-kind="note"
      data-tone={tone}
      data-chips={chips !== null}
      data-above-job={aboveJob}
    >
      <span className="hg-studio-bar-sign" aria-hidden>
        {typeof sign === 'number' ? (
          <span className="hg-studio-bar-step">{sign}</span>
        ) : (
          <ShellGlyph name={sign ?? TONE_GLYPH[tone]} size="sm" tone="current" />
        )}
      </span>
      {/* The act follows the words, and wraps under them where the row has no room; a choice's
          chips take the next row. Only this box wraps: the mark and × keep the bar's one row. */}
      <span className="hg-studio-bar-body">
        <span className="hg-studio-bar-line" role={tone === 'info' ? 'status' : 'alert'}>
          {line}
        </span>
        {act === null ? null : (
          <Button variant="primary" size="sm" onClick={act.onPress}>
            {act.label}
          </Button>
        )}
        {chips}
      </span>
      {close === null ? null : (
        <IconButton label={close.label} variant="ghost" onClick={close.onPress}>
          <ShellGlyph name="close" size="sm" />
        </IconButton>
      )}
    </div>
  );
}
