import { ReducedMotionConfig, spring, useTempoTransition } from '@animate-ui/react/utils/motion';
import { useDirection } from '@base-ui/react/direction-provider';
import { motion } from 'motion/react';
import type { AriaAttributes, CSSProperties, KeyboardEvent } from 'react';
import { useId, useRef } from 'react';
import { alongLine, onward } from '../../primitives/along-line';
import { rovingTargetOf } from '../../primitives/press-keys';
import { Tip } from '../../primitives/Tip';
import { cn } from '../../shadcn/cn';
import { ActionReason } from '../ActionReason';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import {
  isChosen,
  isFieldControl,
  reasonedOptions,
  selectedIndex,
} from './SegmentedControl.options';
import type { SegmentedControlProps, SegmentedOption } from './SegmentedControl.types';

type StyleVars = CSSProperties & Record<`--${string}`, string | number>;

interface WebSegmentedControlProps<Value extends string> extends SegmentedControlProps<Value> {
  className?: string;
  style?: CSSProperties;
}

/** The thumb's corner: the track's, less the track's inset. */
const INNER_CORNER = 'rounded-[calc(var(--r-control)-var(--sp-1))]';

/** What a field says of itself: its name, and its error where it has one. */
function fieldState(
  id: string,
  { label, ariaLabel, error }: Pick<SegmentedControlProps, 'label' | 'ariaLabel' | 'error'>,
): AriaAttributes & { role: 'radiogroup' } {
  return {
    role: 'radiogroup',
    'aria-labelledby': label === undefined ? undefined : `${id}-lbl`,
    'aria-label': label === undefined ? ariaLabel : undefined,
    'aria-invalid': error === undefined ? undefined : true,
    'aria-describedby': error === undefined ? undefined : `${id}-err`,
  };
}

/** Arrow keys skip the natively-disabled segments — those are not focusable to land on. */
function unreachable(options: readonly SegmentedOption[]) {
  return (index: number) => {
    const candidate = options[index];
    return (
      candidate !== undefined &&
      candidate.disabled === true &&
      candidate.disabledReason === undefined
    );
  };
}

/**
 * A sunken track of equal segments; the raised thumb springs to the chosen one.
 *
 * A segment is a press target around the thumb: the track's inset is taken back as negative margin,
 * so the control is one press tall.
 *
 * With a `label`, an `ariaLabel` or an `error` it is a field: a `radiogroup` with one tab stop, whose
 * arrow keys move the choice. Without them it is a view switcher: a row of buttons, the one in view
 * pressed.
 */
export function SegmentedControl<Value extends string>({
  options,
  value,
  onChange,
  label,
  ariaLabel,
  error,
  iconOnly = false,
  fill = false,
  className,
  style,
}: WebSegmentedControlProps<Value>) {
  const direction = useDirection();
  const index = selectedIndex(options, value);
  const autoId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const reasoned = reasonedOptions(options);
  const isField = isFieldControl({ label, ariaLabel, error });
  const wrapped = isField || reasoned.length > 0;

  const onKeyDown = (from: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const target = rovingTargetOf(
      alongLine(event.key, direction),
      from,
      options.length,
      'both',
      unreachable(options),
    );
    if (target === null) {
      return;
    }
    event.preventDefault();
    refs.current[target]?.focus();
    const option = options[target];
    if (option !== undefined && option.disabled !== true) {
      onChange?.(option.value);
    }
  };

  const trackStyle: StyleVars = { '--segments': options.length, ...(wrapped ? undefined : style) };

  const pill = (
    <div
      role={wrapped ? 'group' : undefined}
      {...(isField ? fieldState(autoId, { label, ariaLabel, error }) : undefined)}
      className={cn(
        'relative auto-cols-fr grid-flow-col rounded-md bg-track p-1 inset-ring inset-ring-border',
        fill ? 'grid' : 'inline-grid',
        error !== undefined && 'inset-ring-2 inset-ring-destructive',
        !wrapped && className,
      )}
      style={trackStyle}
    >
      {isChosen(options, value) ? <Thumb at={index} /> : null}
      {options.map((option, position) => (
        <Segment
          key={option.value}
          option={option}
          active={option.value === value}
          isField={isField}
          iconOnly={iconOnly}
          roving={position === index}
          reasonId={
            option.disabled === true && option.disabledReason !== undefined
              ? `${autoId}-r-${option.value}`
              : undefined
          }
          buttonRef={(element) => {
            refs.current[position] = element;
          }}
          onKeyDown={isField ? onKeyDown(position) : undefined}
          onSelect={() => onChange?.(option.value)}
        />
      ))}
    </div>
  );

  if (!wrapped) {
    return pill;
  }
  return (
    <div
      className={cn('flex flex-col gap-1.5', fill ? 'items-stretch' : 'items-start', className)}
      style={style}
    >
      {label === undefined ? null : (
        <span id={`${autoId}-lbl`} className="text-sm font-medium text-muted-foreground">
          {label}
        </span>
      )}
      {pill}
      {reasoned.map((option) => (
        <ActionReason
          key={option.value}
          id={`${autoId}-r-${option.value}`}
          reason={option.disabledReason}
        />
      ))}
      {error === undefined ? null : (
        <span id={`${autoId}-err`} className="text-xs text-pretty text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}

/** It slides by its own width, so a move never lays the row out again. */
function Thumb({ at }: { at: number }) {
  const way = onward(useDirection());
  const slide = useTempoTransition(spring.selection);
  return (
    <ReducedMotionConfig>
      <motion.span
        className={cn(
          'absolute inset-y-1 start-1 w-[calc((100%-2*var(--sp-1))/var(--segments))] bg-raised shadow-xs ring ring-border',
          INNER_CORNER,
        )}
        initial={false}
        animate={{ x: `${way * at * 100}%` }}
        transition={slide}
      />
    </ReducedMotionConfig>
  );
}

interface SegmentProps {
  option: SegmentedOption;
  active: boolean;
  isField: boolean;
  iconOnly: boolean;
  roving: boolean;
  reasonId: string | undefined;
  buttonRef: (element: HTMLButtonElement | null) => void;
  onKeyDown: ((event: KeyboardEvent<HTMLButtonElement>) => void) | undefined;
  onSelect: () => void;
}

/** One of a field's radios, and its one tab stop while `roving`; else a button that is pressed. */
const segmentState = (isField: boolean, active: boolean, roving: boolean) =>
  isField
    ? { role: 'radio', 'aria-checked': active, tabIndex: roving ? 0 : -1 }
    : { 'aria-pressed': active };

function Segment({
  option,
  active,
  isField,
  iconOnly,
  roving,
  reasonId,
  buttonRef,
  onKeyDown,
  onSelect,
}: SegmentProps) {
  const off = option.disabled === true;
  /* An icon is named by its words, and a tip draws them. */
  const name = iconOnly ? option.label : undefined;
  return (
    <Tip
      name={name}
      opener={{
        ref: buttonRef,
        onKeyDown,
        onClick: () => {
          if (!off) {
            onSelect();
          }
        },
      }}
    >
      {(opener) => (
        <button
          {...opener}
          type="button"
          {...segmentState(isField, active, roving)}
          disabled={off && option.disabledReason === undefined}
          aria-disabled={off ? true : undefined}
          aria-describedby={reasonId}
          aria-label={name}
          className={cn(
            'relative z-1 -my-1 inline-flex h-control min-w-touch cursor-pointer items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap transition-colors off:cursor-not-allowed',
            INNER_CORNER,
            iconOnly ? 'px-0' : 'px-3',
            active ? 'text-chosen' : 'text-muted-foreground hover:text-foreground',
            off && 'hover:text-muted-foreground',
          )}
        >
          {off ? <OffGlyph /> : null}
          <SegmentFace option={option} active={active} iconOnly={iconOnly} />
        </button>
      )}
    </Tip>
  );
}

/** What a segment shows: its icon, its words unless the icon stands for them, its count. */
function SegmentFace({
  option,
  active,
  iconOnly,
}: {
  option: SegmentedOption;
  active: boolean;
  iconOnly: boolean;
}) {
  return (
    <>
      {option.glyph === undefined ? null : (
        <ShellGlyph name={option.glyph} size="sm" tone={active ? 'accent' : 'secondary'} />
      )}
      {iconOnly ? null : option.label}
      {option.count === undefined ? null : <span className="tabular-nums">{option.count}</span>}
    </>
  );
}

/**
 * Off is a glyph, not a colour step: no colour clears 4.5:1 on the track and still reads as off, so
 * the label keeps the secondary ink.
 */
function OffGlyph() {
  return (
    <span className="inline-flex shrink-0">
      <ShellGlyph name="minus-circle" size="dense" tone="current" />
    </span>
  );
}
