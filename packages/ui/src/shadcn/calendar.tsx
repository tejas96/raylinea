import {
  ReducedMotionConfig,
  spring,
  useShouldReduceMotion,
  useTempoTransition,
} from '@animate-ui/react/utils/motion';
import { useDirection } from '@base-ui/react/direction-provider';
import { motion, useAnimate } from 'motion/react';
import { type ComponentProps, useEffect, useLayoutEffect, useRef } from 'react';
import {
  type ChevronProps,
  type DayButton as DayButtonPart,
  DayPicker,
  type RootProps,
  useDayPicker,
} from 'react-day-picker';
import { ShellGlyph } from '../components/AppShell/ShellGlyph';
import { onward } from '../primitives/along-line';
import { Button } from './button';
import { cn } from './cn';
import { Press, type PressProps } from './press';

/** How far a month comes in from the side it was asked from, in px. */
const MONTH_SLIDE_PX = 24;

/** The page's language stays the calendar's: React DayPicker would write its own, English. */
function Root({ rootRef, ...props }: RootProps) {
  return <div data-slot="calendar" ref={rootRef} {...props} lang={undefined} />;
}

function Chevron({ orientation }: ChevronProps) {
  return (
    <span className={cn('inline-flex', orientation === 'left' && 'rotate-180')}>
      <ShellGlyph name="chevron-right" size="sm" tone="current" />
    </span>
  );
}

/**
 * React DayPicker types a button by the DOM. Motion types the drag and animation handlers another
 * way, and none of them is passed.
 */
type Handed = Omit<ComponentProps<'button'>, 'ref'>;
const pressed = (props: Handed) => props as PressProps;

const MonthArrow = (props: Handed) => <Button variant="ghost" size="icon" {...pressed(props)} />;

/** The weeks come in from the side of the month that was asked for. */
function Weeks(props: ComponentProps<'tbody'>) {
  const { months } = useDayPicker();
  const month = months[0]?.date.getTime() ?? 0;
  const drawn = useRef(month);
  const on = onward(useDirection());
  const [weeks, animate] = useAnimate<HTMLTableSectionElement>();
  const calm = useShouldReduceMotion();
  const slide = useTempoTransition(spring.selection);
  useLayoutEffect(() => {
    if (month === drawn.current) return;
    const from = (month > drawn.current ? on : -on) * MONTH_SLIDE_PX;
    drawn.current = month;
    animate(weeks.current, { opacity: [0, 1], ...(calm ? {} : { x: [from, 0] }) }, slide);
  }, [month, weeks, animate, calm, slide, on]);
  return <tbody ref={weeks} {...props} />;
}

function Day({
  day,
  modifiers,
  className,
  children,
  ...props
}: ComponentProps<typeof DayButtonPart>) {
  const ref = useRef<HTMLButtonElement>(null);
  const pop = useTempoTransition(spring.pop);
  // Between the two ends of a range the band says it.
  const filled = modifiers.selected && !modifiers.range_middle;
  // The arrow keys move the calendar's own focus, and the day in hand takes the page's.
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);
  return (
    <Press
      ref={ref}
      className={cn(
        'relative grid size-touch cursor-pointer place-items-center rounded-sm text-sm text-foreground tabular-nums transition-colors hover:not-off:bg-accent off:cursor-not-allowed off:text-disabled',
        modifiers.today && 'font-medium inset-ring inset-ring-input',
        filled && 'font-medium text-primary-foreground off:text-primary-foreground',
        className,
      )}
      {...pressed(props)}
    >
      {filled ? (
        <ReducedMotionConfig>
          <motion.span
            className="absolute inset-0 rounded-sm bg-primary"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={pop}
          />
        </ReducedMotionConfig>
      ) : null}
      <span className="relative">{children}</span>
    </Press>
  );
}

const PARTS = {
  Root,
  Chevron,
  PreviousMonthButton: MonthArrow,
  NextMonthButton: MonthArrow,
  Weeks,
  DayButton: Day,
};

/** The tint behind a range. It covers the gap between two days, and rounds off at a week's ends. A cell
 * of another month has no day to stand behind. */
const BAND =
  'before:absolute before:inset-y-0 before:bg-muted before:transition-colors first:before:rounded-s-sm last:before:rounded-e-sm data-hidden:before:hidden';
const BAND_CLASSES = {
  range_start: cn(BAND, 'before:start-1/2 before:-end-px'),
  range_middle: cn(BAND, 'before:-inset-x-px'),
  range_end: cn(BAND, 'before:-start-px before:end-1/2'),
};

/** shadcn's calendar on React DayPicker: its days are one tab stop, walked by the arrow keys. */
export function Calendar({
  className,
  band = false,
  ...props
}: ComponentProps<typeof DayPicker> & {
  /** A range of two days or more, joined by its band. */
  band?: boolean;
}) {
  return (
    <DayPicker
      className={cn('mx-auto w-fit', className)}
      classNames={{
        months: 'relative flex gap-5',
        nav: 'absolute inset-x-0 top-0 flex justify-between',
        month_caption: 'flex h-touch items-center justify-center',
        caption_label: 'text-sm font-medium text-foreground select-none',
        month: 'overflow-x-clip',
        month_grid: 'mt-1 border-separate border-spacing-0.5',
        weekday: 'h-6 p-0 text-center text-xs font-medium text-muted-foreground select-none',
        day: 'relative p-0',
        ...(band ? BAND_CLASSES : {}),
      }}
      components={PARTS}
      {...props}
    />
  );
}
