import { OTPInput, type SlotProps } from '@animate-ui/react/primitives/input-otp';
import type { ComponentProps } from 'react';
import { type FieldBoxState, fieldBox } from '../primitives/FieldBox';
import { cn } from './cn';

type InputOTPProps = Omit<
  ComponentProps<typeof OTPInput>,
  'render' | 'children' | 'containerClassName'
> &
  Pick<FieldBoxState, 'tone'>;

/**
 * shadcn's code field, moved by Animate UI: one input behind a row of boxes, so a pasted code and one
 * the phone reads from its message both fill them all. The focus ring glides from box to box.
 */
export function InputOTP({ tone, className, disabled, readOnly, ...props }: InputOTPProps) {
  return (
    // A code is read from left to right in every language.
    <div dir="ltr">
      <OTPInput
        data-slot="input-otp"
        className={cn('outline-none! disabled:cursor-not-allowed', className)}
        containerClassName="flex w-full items-center gap-2"
        disabled={disabled}
        readOnly={readOnly}
        {...props}
        render={({ slots }) =>
          slots.map((slot, index) => (
            <InputOTPSlot
              // biome-ignore lint/suspicious/noArrayIndexKey: a box is its place in the code
              key={index}
              {...slot}
              // A read-only code shows no caret.
              hasFakeCaret={slot.hasFakeCaret && readOnly !== true}
              tone={tone}
              disabled={disabled}
            />
          ))
        }
      />
    </div>
  );
}

function InputOTPSlot({
  char,
  isActive,
  hasFakeCaret,
  tone,
  disabled,
}: SlotProps & Pick<FieldBoxState, 'tone' | 'disabled'>) {
  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      className="relative flex h-12 min-w-0 flex-1 items-center justify-center text-lg font-medium text-foreground tabular-nums"
      {...fieldBox({ focused: isActive, tone, disabled, density: 'expressive' })}
    >
      {char}
      {hasFakeCaret ? (
        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="h-5 w-px animate-pulse bg-foreground motion-reduce:animate-none" />
        </span>
      ) : null}
    </div>
  );
}
