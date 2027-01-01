import type { TranslatedText } from '@raylinea/contracts';
import { IconButton, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';

/**
 * One line about the roof at the foot of the Panels step: a sign, what it
 * says, one act and ×. Slim, so the whole roof is there to look at and to tap.
 */
export function StudioPanelsNote({
  title,
  glyph,
  look = 'asks',
  line,
  under = null,
  act = null,
  close,
  onClose,
  footRef,
}: {
  title: TranslatedText;
  glyph: ShellGlyphName;
  look?: 'asks' | 'good' | 'warns';
  line: string;
  /** A second line, quieter. */
  under?: string | null;
  act?: ReactNode;
  close: TranslatedText;
  onClose: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="note"
      aria-label={title}
    >
      <span className="hg-panels-note-mark" data-look={look}>
        <ShellGlyph name={glyph} size="md" tone="current" />
      </span>
      <span className="hg-panels-names" role="status">
        <span>{line}</span>
        {under === null ? null : <span className="hg-panels-line">{under}</span>}
      </span>
      {act === null ? null : <span className="hg-panels-note-act">{act}</span>}
      <IconButton label={close} variant="ghost" onClick={onClose}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </section>
  );
}
