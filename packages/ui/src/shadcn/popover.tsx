import { Popover as PopoverPrimitive } from '@animate-ui/react/primitives/base-ui/popover';
import { useFloatHost } from '../primitives/FloatHost';
import { cn, type Styled } from './cn';
import { FLOAT, FLOAT_EDGE, FLOAT_PLACE } from './float';

/** Base UI's popover, moved by Animate UI: it grows out of the control that opened it. */
export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

type PopoverContentProps = Styled<PopoverPrimitive.Popup.Props> &
  Pick<PopoverPrimitive.Positioner.Props, 'align' | 'side' | 'sideOffset' | 'anchor'>;

export function PopoverContent({
  className,
  align = 'center',
  side = 'bottom',
  sideOffset = 6,
  anchor,
  ...props
}: PopoverContentProps) {
  const host = useFloatHost();
  return (
    <PopoverPrimitive.Portal container={host}>
      <PopoverPrimitive.Positioner
        className={FLOAT_PLACE}
        align={align}
        side={side}
        sideOffset={sideOffset}
        anchor={anchor}
        collisionPadding={FLOAT_EDGE}
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            FLOAT,
            'max-h-(--available-height) max-w-(--available-width) overflow-y-auto',
            className,
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

export function PopoverTitle({ className, ...props }: Styled<PopoverPrimitive.Title.Props>) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      className={cn('m-0 font-heading text-sm font-medium text-pretty', className)}
      {...props}
    />
  );
}
