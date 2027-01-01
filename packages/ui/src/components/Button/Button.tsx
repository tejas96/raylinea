import type { CSSProperties } from 'react';
import { useImperativeHandle, useRef } from 'react';
import { Tip } from '../../primitives/Tip';
import { Button as BaseButton } from '../../shadcn/button';
import { cn } from '../../shadcn/cn';
import { joinOpeners, type OpenerProps, useJoinedRef } from '../../shadcn/opener';
import { labelRunsOf, toneOf } from './Button.logic';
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
 * A DISABLED BUTTON CAN SAY WHY. With a `disabledReason` the button is `aria-disabled` and STAYS
 * FOCUSABLE, its act held back, and the sentence opens in a tip over it (`Tip`): a native
 * `disabled` leaves the tab order, so the keyboard user who most needs the sentence could never reach
 * it. `disabled` with no reason keeps the native attribute; there is nothing to go and hear.
 *
 * Where the act is ABSENT rather than off, this is the wrong component: don't render a button at all
 * and let the surface say why.
 */
export function Button({
  children,
  figures,
  variant = 'primary',
  size = 'md',
  disabled = false,
  disabledReason,
  loading,
  icon = null,
  iconRight = null,
  fullWidth = false,
  submits = false,
  form,
  tone,
  expanded,
  spokenName,
  ref,
  onClick,
  className,
  style,
  opener,
}: WebButtonProps) {
  const element = useRef<HTMLButtonElement>(null);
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
  const reason = disabled ? disabledReason : undefined;
  const toned = toneOf(variant, tone);

  // A working button sends nothing more: its first press is still out.
  const held = disabled || loading === true;
  const press = () => {
    if (!held) onClick?.();
  };
  const joined = useJoinedRef(element, opener?.ref);

  const button = (layer: OpenerProps) => (
    <BaseButton
      {...layer}
      variant={VARIANT[variant]}
      size={SIZE[size]}
      className={cn(
        toned !== undefined && TONE[toned],
        fullWidth && FULL_WIDTH,
        /* A label with a reason is there to be read, so it keeps the readable ink. */
        reason !== undefined && 'off:text-muted-foreground',
        className,
      )}
      // Out or off it sends nothing, and a form hears Enter through its own button.
      type={submits && !held ? 'submit' : 'button'}
      form={form}
      data-variant={variant}
      data-size={size}
      data-tone={toned}
      style={style}
      busy={loading}
      disabled={disabled && reason === undefined}
      aria-disabled={disabled ? true : undefined}
      aria-expanded={expanded ?? layer['aria-expanded']}
      aria-label={spokenName ?? figures?.spoken}
    >
      {icon}
      <Label label={children} figures={figures?.values} />
      {iconRight}
    </BaseButton>
  );

  return (
    <Tip
      reason={reason}
      opener={{ ...joinOpeners({ onClick: press }, held ? undefined : opener), ref: joined }}
    >
      {button}
    </Tip>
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
