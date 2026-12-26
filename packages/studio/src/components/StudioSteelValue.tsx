'use client';
import type { TranslatedText } from '@raylinea/contracts';

/**
 * A number or a choice of the steel said as it stands, for a reader who may only look:
 * its name and its value on one line, as a number's head reads, with no slider, no − and +
 * and no keyboard, so nothing looks as if it could change.
 */
export function StudioSteelValue({ name, value }: { name: TranslatedText; value: string }) {
  return (
    <div className="hg-sheet-row hg-steel-number">
      <div className="hg-sheet-row-head">
        <span className="hg-sheet-row-label">{name}</span>
        <span className="hg-sheet-row-value">
          <span className="hg-sheet-number-value">{value}</span>
        </span>
      </div>
    </div>
  );
}
