import { Radio as RadioPrimitive } from '@animate-ui/react/primitives/base-ui/radio';
import { RadioGroup as RadioGroupPrimitive } from '@animate-ui/react/primitives/base-ui/radio-group';
import { cn, type Styled } from './cn';

/** Base UI's radio group: one tab stop, and the arrow keys move the choice. */
export const RadioGroup = RadioGroupPrimitive;

/** The checkbox's box as a circle: the fill grows in, then Animate UI springs the dot. */
export function Radio({ className, ...props }: Styled<RadioPrimitive.Root.Props>) {
  return (
    <RadioPrimitive.Root
      data-slot="radio"
      className={cn(
        'relative isolate grid size-4.5 shrink-0 cursor-pointer place-items-center rounded-full bg-control inset-ring inset-ring-input-hover before:absolute before:inset-0 before:-z-1 before:scale-70 before:rounded-[inherit] before:bg-primary before:opacity-0 before:transition-[opacity,scale] before:duration-(--dur-emphasised) data-checked:before:scale-100 data-checked:before:opacity-100 off:cursor-not-allowed off:bg-control-off off:inset-ring-0 off:before:bg-transparent',
        className,
      )}
      {...props}
    >
      <RadioPrimitive.Indicator
        data-slot="radio-indicator"
        className="size-1.5 rounded-full bg-primary-foreground off:bg-disabled"
      />
    </RadioPrimitive.Root>
  );
}
