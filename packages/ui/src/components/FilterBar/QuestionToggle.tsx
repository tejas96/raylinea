import { cn } from '../../shadcn/cn';
import type { OpenerProps } from '../../shadcn/opener';
import { Toggle } from '../../shadcn/toggle';
import { ShellGlyph } from '../AppShell/ShellGlyph';

interface QuestionToggleProps extends OpenerProps {
  readonly question: string;
  /** What is asked for, or `null` while the question is open. A cross stands over the end beside it. */
  readonly answer: string | null;
}

/** The button of one question in the bar, whatever it opens: a menu or a calendar. */
export function QuestionToggle({ question, answer, ...opener }: QuestionToggleProps) {
  const on = answer !== null;
  return (
    <Toggle
      {...opener}
      shape="control"
      data-on={on}
      className={cn(
        'max-w-64 font-normal',
        on && 'bg-chosen-soft pe-9 inset-ring-chosen hover:not-aria-pressed:bg-chosen-soft',
      )}
    >
      <span className={cn('shrink-0', on && 'text-muted-foreground')}>{question}</span>
      {on ? (
        <span className="min-w-0 truncate font-medium">{answer}</span>
      ) : (
        <ShellGlyph name="chevron" size="dense" tone="current" still />
      )}
    </Toggle>
  );
}
