import { Switch as SwitchPrimitive } from '@animate-ui/react/primitives/base-ui/switch';
import { cn } from './cn';

type SwitchProps = Omit<SwitchPrimitive.Root.Props, 'className'> & { className?: string };

/** Base UI's switch: Animate UI stretches the thumb while it is held and glides it across. */
export function Switch({ className, ...props }: SwitchProps) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'inline-flex h-6 w-10 shrink-0 cursor-pointer items-center justify-start rounded-full bg-input p-0.5 transition-[background-color,box-shadow] aria-invalid:inset-ring-2 aria-invalid:inset-ring-destructive data-checked:justify-end data-checked:bg-primary field:data-unchecked:inset-ring-2 field:data-unchecked:inset-ring-foreground off:cursor-not-allowed off:bg-control-off',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="block size-5 rounded-full bg-card shadow-md transition-colors data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground off:bg-disabled off:shadow-none"
      />
    </SwitchPrimitive.Root>
  );
}
