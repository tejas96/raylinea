import type { TranslatedText } from '@raylinea/contracts';
import { Press } from '../../shadcn/press';
import { ShellGlyph } from '../AppShell/ShellGlyph';

/** The cross in an answered question of a bar: it takes this one answer off, and no other. */
export function TakeOff({
  label,
  onPress,
}: {
  readonly label: TranslatedText;
  readonly onPress: () => void;
}) {
  return (
    <span className="absolute inset-y-0 end-0 grid">
      <Press
        aria-label={label}
        className="group grid w-9 cursor-pointer place-items-center rounded-md text-muted-foreground hover:text-foreground"
        onClick={onPress}
      >
        <ShellGlyph name="close" size="dense" tone="current" />
      </Press>
    </span>
  );
}
