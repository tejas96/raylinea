'use client';

import {
  type PopoverPopupProps,
  Popover as PopoverPrimitive,
} from '@animate-ui/react/primitives/base-ui/popover';
import { cn } from 'cn';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

export function PopoverContent({ className, ...props }: PopoverPopupProps) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        side="bottom"
        align="end"
        sideOffset={8}
        className="isolate z-50"
      >
        <PopoverPrimitive.Popup
          className={cn(
            'origin-(--transform-origin) rounded-[16px] bg-popover p-1.5 text-popover-foreground shadow-menu outline-hidden',
            className,
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}
