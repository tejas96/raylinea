import type { CSSProperties } from 'react';
import { useId } from 'react';
import { Button as BaseButton, ButtonLink } from '../../shadcn/button';
import { cn } from '../../shadcn/cn';
import { ReasonExplainer } from '../ActionReason';
import type { ReasonTriggerProps } from '../ActionReason/ActionReason.types';
import { isStatedOff } from '../Button/Button.logic';
import type { IconButtonProps, IconButtonVariant } from './IconButton.types';

const VARIANT = {
  surface: 'control',
  dark: 'default',
  ghost: 'ghost',
} as const satisfies Record<IconButtonVariant, string>;

const SQUARE = 'hg-icon-button size-(--hg-icon-button-size)';

/** The side lands as a custom property, so a surface with its own scale (the studio) can size it. */
type SizeVars = CSSProperties & Record<'--hg-icon-button-size', string>;

const sizeVars = (size: number, style: CSSProperties | undefined): SizeVars => ({
  '--hg-icon-button-size': `${size}px`,
  ...style,
});

interface WebIconButtonProps extends IconButtonProps {
  className?: string;
  /** Lands on the button — the DS contract for `style`. */
  style?: CSSProperties;
}

/**
 * shadcn's icon button, moved by Animate UI, under this package's contract.
 *
 * A DISABLED ICON BUTTON CAN SAY WHY, on the same terms as Button: `disabledReason` opens in the
 * Explainer bubble above the button (`ReasonExplainer`), the control becomes aria-disabled and stays
 * focusable, and its press opens the bubble instead of the act. A spec with no sentence leaves the
 * button natively `disabled`.
 */
export function IconButton({
  children,
  size = 36,
  label,
  variant = 'surface',
  disabled = false,
  disabledReason,
  reasonOpen,
  pressed,
  busy,
  onClick,
  href,
  className,
  style,
}: WebIconButtonProps) {
  const reasonId = useId();
  const stated = isStatedOff(disabled, disabledReason);

  const square = (reason?: ReasonTriggerProps) => (
    <BaseButton
      ref={reason?.ref}
      variant={VARIANT[variant]}
      size="icon"
      sink="icon"
      className={cn(SQUARE, className)}
      data-variant={variant}
      style={sizeVars(size, style)}
      still={disabled}
      busy={busy}
      aria-label={label}
      disabled={disabled && !stated}
      aria-disabled={disabled ? true : undefined}
      aria-pressed={pressed}
      aria-describedby={reason?.describedBy}
      aria-expanded={reason?.expanded}
      onClick={() => {
        if (reason !== undefined) {
          reason.onPress();
          return;
        }
        if (disabled) {
          return;
        }
        onClick?.();
      }}
    >
      {children}
    </BaseButton>
  );

  if (href !== undefined && !disabled) {
    return (
      <ButtonLink
        href={href}
        aria-label={label}
        variant={VARIANT[variant]}
        size="icon"
        sink="icon"
        className={cn(SQUARE, className)}
        data-variant={variant}
        style={sizeVars(size, style)}
      >
        {children}
      </ButtonLink>
    );
  }
  if (!stated) {
    return square();
  }
  return (
    <ReasonExplainer spec={disabledReason} id={reasonId} open={reasonOpen}>
      {square}
    </ReasonExplainer>
  );
}
