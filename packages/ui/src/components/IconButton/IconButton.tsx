import type { CSSProperties } from 'react';
import { Tip } from '../../primitives/Tip';
import { Button as BaseButton } from '../../shadcn/button';
import { cn } from '../../shadcn/cn';
import { joinOpeners, type OpenerProps } from '../../shadcn/opener';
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
 * shadcn's icon button, moved by Animate UI, under this package's contract. It draws no word, so a tip
 * says its name (`Tip`), or why it is off. Off, it stays focusable with or without a reason.
 */
export function IconButton({
  children,
  size = 36,
  label,
  variant = 'surface',
  disabled = false,
  disabledReason,
  pressed,
  busy,
  onClick,
  className,
  style,
  opener,
}: WebIconButtonProps) {
  const reason = disabled ? disabledReason : undefined;

  const held = disabled || busy === true;
  const press = () => {
    if (!held) onClick?.();
  };

  const square = (layer: OpenerProps) => (
    <BaseButton
      {...layer}
      variant={VARIANT[variant]}
      size="icon"
      className={cn(SQUARE, className)}
      data-variant={variant}
      style={sizeVars(size, style)}
      busy={busy}
      aria-label={label}
      // Never the native attribute: a button with no words must still say what it is.
      aria-disabled={disabled ? true : undefined}
      aria-pressed={pressed}
    >
      {children}
    </BaseButton>
  );

  return (
    <Tip
      name={label}
      reason={reason}
      opener={joinOpeners({ onClick: press }, held ? { ref: opener?.ref } : opener)}
    >
      {square}
    </Tip>
  );
}
