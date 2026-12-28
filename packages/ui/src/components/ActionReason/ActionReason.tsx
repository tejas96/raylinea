import type { TranslatedText } from '@raylinea/contracts';
import { ShellGlyph } from '../AppShell/ShellGlyph';

/**
 * Why something is off, as a line on the page: "Draw a roof first", never "Invalid state". The words
 * are never the colour of the control they explain, which may be grey, and never a warning's: what is
 * missing is no fault. The barred circle says "not yet" beside them.
 */
export function ActionReason({
  reason,
  id,
}: {
  reason: TranslatedText;
  /** What the control's `aria-describedby` names. */
  id?: string;
}) {
  return (
    <span
      id={id}
      className="flex items-start gap-1.5 text-xs font-normal text-pretty whitespace-normal text-muted-foreground"
    >
      <span className="mt-0.5 inline-flex shrink-0 text-placeholder">
        <ShellGlyph name="minus-circle" size="dense" tone="current" />
      </span>
      <span className="min-w-0">{reason}</span>
    </span>
  );
}
