import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn';
import { Press, type PressProps } from './press';

const toggleVariants = cva(
  // The `before` is the room a finger takes round a toggle drawn smaller than that.
  'relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 bg-control px-3 text-sm font-medium whitespace-nowrap text-foreground inset-ring transition-[background-color,box-shadow] select-none before:absolute before:inset-x-0 aria-pressed:bg-chosen-soft aria-pressed:inset-ring-chosen',
  {
    variants: {
      shape: {
        pill: 'min-h-chip rounded-full inset-ring-border before:-inset-y-[calc((var(--touch-min)-var(--chip-h))/2)] hover:not-aria-pressed:inset-ring-input',
        control:
          'min-h-control rounded-md inset-ring-input before:inset-y-0 hover:not-aria-pressed:bg-accent aria-pressed:inset-ring-2',
      },
    },
    defaultVariants: { shape: 'pill' },
  },
);

/** shadcn's toggle: a press sinks it, and `aria-pressed` says and draws whether it is on. */
export function Toggle({
  shape,
  className,
  ...props
}: PressProps & VariantProps<typeof toggleVariants>) {
  return (
    <Press data-slot="toggle" className={cn(toggleVariants({ shape }), className)} {...props} />
  );
}
