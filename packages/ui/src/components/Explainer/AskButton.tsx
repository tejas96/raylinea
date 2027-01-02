import { Button } from '../../shadcn/button';
import { cn } from '../../shadcn/cn';
import type { OpenerProps } from '../../shadcn/opener';
import { ShellGlyph } from '../AppShell/ShellGlyph';

export function AskButton({ opener, inset }: { opener: OpenerProps; inset: boolean }) {
  return (
    <Button
      {...opener}
      variant="ghost"
      size="icon"
      // The press keeps its size over the words beside it.
      className={cn(inset && '-m-[calc((var(--touch-min)-var(--chip-h))/2)]')}
    >
      <ShellGlyph name="info" size="md" tone="current" />
    </Button>
  );
}
