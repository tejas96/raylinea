import type { TranslatedText } from '@raylinea/contracts';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';

/**
 * A card with one thing to say and one act: an empty catalog, a roof where nothing
 * fits, a layout that could not be worked out.
 */
export function StudioPanelsNotice({
  title,
  lines,
  act,
  words,
  footRef,
  onClose,
  wide = false,
}: {
  title: TranslatedText;
  lines: readonly string[];
  act: ReactNode;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
  /** ×; `null` where closing is no way on (steel that stays saved, `E07`). */
  onClose: (() => void) | null;
  /** More than one act: the card has the room for them in one row. */
  wide?: boolean;
}) {
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="notice"
      data-wide={wide}
      aria-label={title}
    >
      <div className="hg-panels-head">
        <span className="hg-panels-names">
          <span className="hg-panels-title">{title}</span>
          {lines.map((line) => (
            <span key={line} className="hg-panels-line">
              {line}
            </span>
          ))}
        </span>
        {onClose === null ? null : (
          <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        )}
      </div>
      {act === null ? null : (
        <div className="hg-panels-foot">
          <span className="hg-panels-acts">{act}</span>
        </div>
      )}
    </section>
  );
}
