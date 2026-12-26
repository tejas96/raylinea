'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Checkbox, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { useId } from 'react';

/**
 * One line of the walkways' list with its tick at the end. The words are the tick's own label, so a press
 * anywhere on the row ticks it; a line with nothing to tick (`onTick` is `null`) only says what it is.
 */
export function WalkTickRow({
  glyph,
  title,
  spoken = title,
  lines,
  ticked,
  onTick,
}: {
  glyph: ShellGlyphName;
  title: TranslatedText;
  /** What the tick says of itself, where the title changes with it. */
  spoken?: TranslatedText;
  lines: readonly (TranslatedText | null)[];
  ticked: boolean;
  onTick: ((ticked: boolean) => void) | null;
}) {
  const tick = useId();
  const said = (
    <>
      <ShellGlyph name={glyph} size="md" tone="current" />
      <span className="hg-walks-offer-said">
        <b>{title}</b>
        {lines.map((line) =>
          line === null ? null : (
            <span key={line} className="hg-panels-line">
              {line}
            </span>
          ),
        )}
      </span>
    </>
  );
  if (onTick === null) return <li className="hg-walks-offer">{said}</li>;
  return (
    <li className="hg-walks-offer">
      <label htmlFor={tick} className="hg-walks-offer-press">
        {said}
      </label>
      <Checkbox id={tick} checked={ticked} ariaLabel={spoken} onChange={onTick} />
    </li>
  );
}
