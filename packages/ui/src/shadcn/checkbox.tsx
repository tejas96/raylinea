import { Checkbox as CheckboxPrimitive } from '@animate-ui/react/primitives/base-ui/checkbox';
import { ShellGlyph } from '../components/AppShell/ShellGlyph';
import { cn } from './cn';

type CheckboxProps = Omit<CheckboxPrimitive.Root.Props, 'className'> & { className?: string };

/** Base UI's checkbox: the fill grows in at once, then Animate UI draws the tick. */
export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'relative isolate grid size-4.5 shrink-0 cursor-pointer place-items-center rounded-xs bg-control inset-ring inset-ring-input-hover before:absolute before:inset-0 before:-z-10 before:scale-70 before:rounded-[inherit] before:bg-primary before:opacity-0 before:transition-[opacity,scale] before:duration-(--dur-emphasised) data-checked:before:scale-100 data-checked:before:opacity-100 field:inset-ring-2 field:inset-ring-foreground off:cursor-not-allowed off:bg-control-off off:inset-ring-0 off:before:bg-transparent',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-items-center text-primary-foreground off:text-disabled"
      >
        <ShellGlyph name="check" size="dense" tone="current" still />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
