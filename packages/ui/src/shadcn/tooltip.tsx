import { Tooltip as TooltipPrimitive } from '@animate-ui/react/primitives/base-ui/tooltip';
import { useFloatHost } from '../primitives/FloatHost';
import { cn, type Styled } from './cn';
import { FLOAT_EDGE, FLOAT_PLACE } from './float';

/** Base UI's tooltip, moved by Animate UI: a line of words over a control, on hover and on focus. */
export const Tooltip = TooltipPrimitive.Root;
export const TooltipProvider = TooltipPrimitive.Provider;
export const TooltipTrigger = TooltipPrimitive.Trigger;

type TooltipContentProps = Styled<TooltipPrimitive.Popup.Props> &
  Pick<TooltipPrimitive.Positioner.Props, 'side' | 'sideOffset' | 'anchor'>;

export function TooltipContent({
  className,
  side = 'top',
  sideOffset = 8,
  anchor,
  ...props
}: TooltipContentProps) {
  const host = useFloatHost();
  return (
    <TooltipPrimitive.Portal container={host}>
      <TooltipPrimitive.Positioner
        className={FLOAT_PLACE}
        side={side}
        sideOffset={sideOffset}
        anchor={anchor}
        collisionPadding={FLOAT_EDGE}
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            'max-w-[min(var(--available-width),calc(var(--sp-12)*6))] rounded-sm bg-ink px-2.5 py-1.5 text-xs font-medium text-pretty text-ink-foreground shadow-md',
            className,
          )}
          {...props}
        />
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}
