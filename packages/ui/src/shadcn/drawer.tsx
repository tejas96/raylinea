import { Drawer as DrawerPrimitive } from '@animate-ui/react/primitives/base-ui/drawer';
import { useDirection } from '@base-ui/react/direction-provider';
import { cn, type Styled } from './cn';
import { OVERLAY, OVERLAY_PLACE, OVERLAY_TITLE, SCRIM } from './overlay';

const TURNED = { left: 'right', right: 'left', up: 'up', down: 'down' } as const;

/**
 * Base UI's drawer, moved by Animate UI: it slides in from an edge, and a finger throws it back. Its
 * `swipeDirection` is named as `side` is: where words run from the right, left and right change places.
 */
export function Drawer({ swipeDirection = 'down', ...props }: DrawerPrimitive.Root.Props) {
  const turned = useDirection() === 'rtl';
  return (
    <DrawerPrimitive.Root
      swipeDirection={turned ? TURNED[swipeDirection] : swipeDirection}
      {...props}
    />
  );
}

interface DrawerContentProps extends Styled<DrawerPrimitive.Popup.Props> {
  /**
   * `right`: a card beside a page that stays in use. `bottom`: a sheet over a dimmed page. `left`: the
   * side menu over a dimmed page. Where words run from right to left, the two sides change places.
   */
  side: 'right' | 'bottom' | 'left';
}

/** Where each stands in the window, and its shape there. */
const SIDE = {
  right: {
    place: 'pointer-events-none justify-end p-2',
    shape:
      'max-w-panel rounded-2xl [--closed-transform:translateX(calc(100%+--spacing(2)))] rtl:[--closed-transform:translateX(calc(-100%---spacing(2)))]',
  },
  bottom: { place: 'items-end', shape: 'max-h-11/12 rounded-t-2xl' },
  left: {
    place: 'justify-start',
    shape:
      'max-w-sidebar [--closed-transform:translateX(-100%)] rtl:[--closed-transform:translateX(100%)]',
  },
} as const;

export function DrawerContent({ side, className, children, ...props }: DrawerContentProps) {
  return (
    <DrawerPrimitive.VirtualKeyboardProvider>
      <DrawerPrimitive.Portal>
        {side === 'right' ? null : (
          <DrawerPrimitive.Backdrop data-slot="drawer-overlay" className={SCRIM} />
        )}
        <DrawerPrimitive.Viewport className={cn(OVERLAY_PLACE, 'flex', SIDE[side].place)}>
          <DrawerPrimitive.Popup
            data-slot="drawer-content"
            className={cn(
              OVERLAY,
              'pointer-events-auto flex min-h-0 w-full flex-col data-ending-style:pointer-events-none',
              SIDE[side].shape,
              className,
            )}
            {...props}
          >
            {side !== 'bottom' ? null : (
              <div
                aria-hidden="true"
                className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-input"
              />
            )}
            <DrawerPrimitive.Content className="flex min-h-0 flex-1 flex-col">
              {children}
            </DrawerPrimitive.Content>
          </DrawerPrimitive.Popup>
        </DrawerPrimitive.Viewport>
      </DrawerPrimitive.Portal>
    </DrawerPrimitive.VirtualKeyboardProvider>
  );
}

export function DrawerTitle({ className, ...props }: Styled<DrawerPrimitive.Title.Props>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn(OVERLAY_TITLE, className)}
      {...props}
    />
  );
}
