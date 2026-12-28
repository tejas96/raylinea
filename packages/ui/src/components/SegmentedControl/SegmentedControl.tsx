import { ReducedMotionConfig, spring, useTempoTransition } from '@animate-ui/react/utils/motion';
import { motion } from 'motion/react';
import type { AriaAttributes, CSSProperties, KeyboardEvent } from 'react';
import { useId, useRef } from 'react';
import { rovingTargetOf } from '../../primitives/press-keys';
import { Tip } from '../../primitives/Tip';
import { cn } from '../../shadcn/cn';
import { clampCount } from '../../utils/count';
import { ActionReason } from '../ActionReason';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { renderMarks } from '../ChipGroup';
import {
  isChosen,
  isFieldControl,
  reasonedOptions,
  selectedIndex,
} from './SegmentedControl.options';
import type { SegmentedControlProps, SegmentedOption } from './SegmentedControl.types';

type StyleVars = CSSProperties & Record<`--${string}`, string | number>;

interface WebSegmentedControlProps extends SegmentedControlProps {
  className?: string;
  style?: CSSProperties;
}

/** The thumb's corner: the track's, less the track's inset. */
const INNER_CORNER = 'rounded-[calc(var(--r-control)-var(--sp-0-5))]';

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
function unreachable(options: SegmentedOption[]) {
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
 * A NAMED OR ERRORED CONTROL IS A FIELD, so it is a real `radiogroup` of `radio`s: one tab
 * stop, arrow keys move the selection, `aria-checked` on each. `aria-invalid` is not supported
 * on `role="group"`, so the errored state used to announce nothing. Without `label` or `error`
 * it is a view switcher: a row of buttons, the one in view pressed.
 */
export function SegmentedControl({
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
}: WebSegmentedControlProps) {
  const index = selectedIndex(options, value);
  const autoId = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const reasoned = reasonedOptions(options);
  const isField = isFieldControl({ label, ariaLabel, error });
  const wrapped = isField || reasoned.length > 0;

  const onKeyDown = (from: number) => (event: KeyboardEvent<HTMLButtonElement>) => {
    const target = rovingTargetOf(event.key, from, options.length, 'both', unreachable(options));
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
        'hg-segmented-control-pill relative auto-cols-fr grid-flow-col rounded-md bg-track p-0.5 inset-ring inset-ring-border',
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
      className={cn(
        'hg-segmented-control flex flex-col gap-1.5',
        fill ? 'items-stretch' : 'items-start',
        className,
      )}
      style={style}
    >
      {label === undefined ? null : (
        <span id={`${autoId}-lbl`} className="text-xs leading-5 font-medium text-muted-foreground">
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
  const slide = useTempoTransition(spring.selection);
  return (
    <ReducedMotionConfig>
      <motion.span
        className={cn(
          'hg-segmented-control-indicator absolute inset-y-0.5 start-0.5 w-[calc((100%-2*var(--sp-0-5))/var(--segments))] bg-raised shadow-xs ring ring-border',
          INNER_CORNER,
        )}
        initial={false}
        animate={{ x: `${at * 100}%` }}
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
            'hg-segmented-control-segment relative z-1 -my-0.5 inline-flex h-touch min-w-touch cursor-pointer items-center justify-center gap-1.5 text-body-sm font-medium whitespace-nowrap transition-colors off:cursor-not-allowed',
            INNER_CORNER,
            iconOnly ? 'px-0' : 'px-3',
            active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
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

/** What a segment shows: its icon, its words unless the icon stands for them, its count, its marks. */
function SegmentFace({
  option,
  active,
  iconOnly,
}: {
  option: SegmentedOption;
  active: boolean;
  iconOnly: boolean;
}) {
  const words =
    option.lang === undefined ? option.label : <span lang={option.lang}>{option.label}</span>;
  return (
    <>
      {option.glyph === undefined ? null : (
        <ShellGlyph name={option.glyph} size="md" tone={active ? 'primary' : 'secondary'} />
      )}
      {iconOnly ? null : words}
      {option.count === undefined ? null : (
        <span className="tabular-nums">{clampCount(option.count, option.countMax)}</span>
      )}
      {renderMarks(option.marks)}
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
