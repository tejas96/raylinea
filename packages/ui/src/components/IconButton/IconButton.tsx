import type { CSSProperties } from 'react';
import { useId } from 'react';
import { classNames } from '../../primitives/class-names';
import { ReasonExplainer } from '../ActionReason';
import type { ReasonTriggerProps } from '../ActionReason/ActionReason.types';
import { isStatedOff } from '../Button/Button.logic';
import type { IconButtonProps } from './IconButton.types';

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
 * A square icon button with a control's corner. White fill + e1 at rest.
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

  const circle = (reason?: ReasonTriggerProps) => (
    <button
      ref={reason?.ref}
      type="button"
      className={classNames('hg-icon-button', className)}
      data-variant={variant}
      style={sizeVars(size, style)}
      aria-label={label}
      disabled={disabled && !stated}
      aria-disabled={disabled ? true : undefined}
      aria-pressed={pressed}
      aria-busy={busy}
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
    </button>
  );

  if (href !== undefined && !disabled) {
    return (
      <a
        href={href}
        className={classNames('hg-icon-button', className)}
        data-variant={variant}
        style={sizeVars(size, style)}
        aria-label={label}
      >
        {children}
      </a>
    );
  }
  if (!stated) {
    return circle();
  }
  return (
    <ReasonExplainer spec={disabledReason} id={reasonId} open={reasonOpen}>
      {circle}
    </ReasonExplainer>
  );
}
