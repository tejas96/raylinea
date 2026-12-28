import type { CSSProperties } from 'react';
import { useId, useImperativeHandle, useRef } from 'react';
import type { FocusHandle } from '../../primitives/FocusAfter';
import { Button as BaseButton } from '../../shadcn/button';
import { cn } from '../../shadcn/cn';
import { ReasonExplainer } from '../ActionReason';
import type { ReasonTriggerProps } from '../ActionReason/ActionReason.types';
import { isStatedOff, labelRunsOf, toneOf } from './Button.logic';
import type { ButtonProps, ButtonSize, ButtonTone, ButtonVariant } from './Button.types';

const VARIANT = {
  primary: 'default',
  secondary: 'outline',
  ghost: 'ghost',
  destructive: 'destructive',
} as const satisfies Record<ButtonVariant, string>;

const SIZE = {
  prominent: 'xl',
  lg: 'lg',
  md: 'default',
  sm: 'sm',
} as const satisfies Record<ButtonSize, string>;

/** The glyph takes the words' colour, over the tone it sets on itself. */
const TONE: Record<ButtonTone, string> = {
  danger: 'text-destructive hover:text-destructive [&_svg]:text-inherit!',
  inverse: 'text-ink-foreground hover:text-ink-foreground',
};

/** A label sized by its button wraps instead of running over, and the button grows to hold it. */
const FULL_WIDTH = 'h-auto min-h-(--button-h) w-full py-1.5 whitespace-normal';

interface WebButtonProps extends ButtonProps {
  className?: string;
  /** Lands on the button — the DS contract for `style`. */
  style?: CSSProperties;
}

/**
 * shadcn's button, moved by Animate UI, under this package's contract.
 *
 * A DISABLED BUTTON CAN SAY WHY. `disabledReason` is the sentence — the precondition half of "when
 * unavailable the control STATES THE REASON" — and it opens in the Explainer bubble
 * above the button (`ReasonExplainer`), never as a line under it. With a reason the button is
 * `aria-disabled` and STAYS FOCUSABLE, its act suppressed and its press opening the bubble: a native
 * `disabled` leaves the tab order, and `aria-describedby` on an unreachable element is never
 * announced — so the keyboard user who most needs the sentence is the one who cannot get to it.
 * `disabled` with no reason keeps the native attribute; there is nothing to go and hear.
 *
 * Where the act is ABSENT rather than off, this is the wrong component: don't render a button at all
 * and let the surface carry a `ScopeNote`.
 */
export function Button({
  children,
  figures,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  disabledReason,
  reasonOpen,
  loading,
  icon = null,
  iconRight = null,
  fullWidth = false,
  tone,
  expanded,
  spokenName,
  ref,
  onClick,
  className,
  style,
}: WebButtonProps) {
  const reasonId = useId();
  const element = useRef<FocusHandle | null>(null);
  /* One turn late: a caller asks in the turn it closes an overlay or redraws
     this button, and the element to focus is the one drawn after it. */
  useImperativeHandle(
    ref,
    () => ({
      /* Returns nothing: a timer's id handed back through `focus()` reached an effect written as
         `useEffect(() => handle.focus())`, which React then called as its cleanup. */
      focus: () => {
        setTimeout(() => element.current?.focus(), 0);
      },
    }),
    [],
  );
  /* A spec with no sentence opens nothing and describes nothing, so the button keeps the native
     `disabled` attribute. */
  const stated = isStatedOff(disabled, disabledReason);
  const toned = toneOf(variant, tone);

  const button = (reason?: ReasonTriggerProps) => (
    <BaseButton
      ref={(node) => {
        element.current = node;
        reason?.ref?.(node);
      }}
      variant={VARIANT[variant]}
      size={SIZE[size]}
      className={cn(
        'hg-button',
        toned !== undefined && TONE[toned],
        fullWidth && FULL_WIDTH,
        /* A label with a reason is there to be read, so it keeps the readable ink. */
        stated && 'off:text-muted-foreground',
        className,
      )}
      data-variant={variant}
      data-size={size}
      data-tone={toned}
      style={style}
      still={disabled || loading === true || expanded !== undefined}
      busy={loading}
      disabled={disabled && !stated}
      aria-disabled={disabled ? true : undefined}
      aria-describedby={reason?.describedBy}
      aria-expanded={expanded ?? reason?.expanded}
      aria-label={spokenName ?? figures?.spoken}
      onClick={() => {
        if (reason !== undefined) {
          reason.onPress();
          return;
        }
        // A working button sends nothing more: its first press is still out.
        if (disabled || loading === true) {
          return;
        }
        onClick?.();
      }}
    >
      {icon}
      <Label label={children} figures={figures?.values} />
      {iconRight}
    </BaseButton>
  );

  if (!stated) {
    return button();
  }
  return (
    <ReasonExplainer spec={disabledReason} id={reasonId} open={reasonOpen} block={fullWidth}>
      {button}
    </ReasonExplainer>
  );
}

/** The words, or the words with each figure's digits in step; the button's name carries the whole line. */
function Label({ label, figures }: { label: string; figures: readonly string[] | undefined }) {
  if (figures === undefined) return label;
  return (
    <span aria-hidden="true">
      {labelRunsOf(label, figures).map((run, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: runs are positional slices of one label
        <span key={index} className={run.figure ? 'tabular-nums' : undefined}>
          {run.text}
        </span>
      ))}
    </span>
  );
}
