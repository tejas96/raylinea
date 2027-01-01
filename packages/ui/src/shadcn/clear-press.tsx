import type { TranslatedText } from '@raylinea/contracts';
import { ShellGlyph } from '../components/AppShell/ShellGlyph';
import { cn } from './cn';
import { Pop } from './pop';
import { Press } from './press';

/** The press that empties a field. It pops in with the first value; with no `label` it is not there. */
export function ClearPress({
  label,
  onPress,
  className,
}: {
  label: TranslatedText | undefined;
  onPress: () => void;
  className?: string;
}) {
  return (
    <Pop show={label !== undefined} className={cn('inline-flex self-stretch', className)}>
      <Press
        className="group grid min-w-touch cursor-pointer place-items-center rounded-md px-2 text-muted-foreground hover:text-foreground"
        aria-label={label}
        onClick={onPress}
      >
        <span className="grid size-5 place-items-center rounded-sm bg-muted transition-colors group-hover:bg-accent">
          <ShellGlyph name="close" size="dense" tone="current" />
        </span>
      </Press>
    </Pop>
  );
}
