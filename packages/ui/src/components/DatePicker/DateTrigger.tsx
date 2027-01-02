import type { TranslatedText } from '@raylinea/contracts';
import { fieldBox } from '../../primitives/FieldBox';
import { cn } from '../../shadcn/cn';
import { PopoverTrigger } from '../../shadcn/popover';
import { ShellGlyph } from '../AppShell/ShellGlyph';

interface DateTriggerProps {
  /** The field's; its parts are `id-label`, `id-value` and `id-note`. */
  id: string;
  /** The dates as the market writes them, or `null` with `placeholder` in their place. */
  shown: string | null;
  placeholder: TranslatedText;
  labelled: boolean;
  noted: boolean;
  open: boolean;
  wrong: boolean;
  disabled: boolean;
}

/** The field that opens a calendar. */
export function DateTrigger(props: DateTriggerProps) {
  const { id, shown, placeholder, labelled, noted, open, wrong, disabled } = props;
  return (
    <PopoverTrigger
      id={id}
      className={cn(
        'flex min-h-control w-full cursor-pointer items-center justify-between gap-3 px-3 text-start text-field text-foreground tabular-nums off:cursor-not-allowed',
        shown === null && 'not-off:text-placeholder',
      )}
      disabled={disabled}
      aria-labelledby={labelled ? `${id}-label ${id}-value` : undefined}
      aria-describedby={noted ? `${id}-note` : undefined}
      {...fieldBox({
        focused: open,
        tone: wrong ? 'error' : 'none',
        disabled,
        density: 'expressive',
      })}
    >
      <span id={`${id}-value`}>{shown ?? placeholder}</span>
      <span className="inline-flex shrink-0 text-placeholder">
        <ShellGlyph name="calendar" size="sm" tone="current" />
      </span>
    </PopoverTrigger>
  );
}

/** Where the keyboard lands: the calendar's one tab stop among its days (the one chosen, else today). */
export function dayInHand(calendar: HTMLElement | null): HTMLElement | true {
  return calendar?.querySelector<HTMLElement>('[role="grid"] button[tabindex="0"]') ?? true;
}
