import { Drawer as DrawerPrimitive } from '@animate-ui/react/primitives/base-ui/drawer';
import { cn, type Styled } from './cn';
import { OVERLAY, OVERLAY_PLACE, OVERLAY_TITLE, SCRIM } from './overlay';

/** Base UI's drawer, moved by Animate UI: it slides in from an edge, and a finger throws it back. */
export const Drawer = DrawerPrimitive.Root;

interface DrawerContentProps extends Styled<DrawerPrimitive.Popup.Props> {
  /** `right`: a card beside a page that stays in use. `bottom`: a sheet over a dimmed page. */
  side: 'right' | 'bottom';
}

export function DrawerContent({ side, className, children, ...props }: DrawerContentProps) {
  const beside = side === 'right';
  return (
    <DrawerPrimitive.VirtualKeyboardProvider>
      <DrawerPrimitive.Portal>
        {beside ? null : <DrawerPrimitive.Backdrop data-slot="drawer-overlay" className={SCRIM} />}
        <DrawerPrimitive.Viewport
          className={cn(
            OVERLAY_PLACE,
            'flex',
            beside ? 'pointer-events-none justify-end p-2' : 'items-end',
          )}
        >
          <DrawerPrimitive.Popup
            data-slot="drawer-content"
            className={cn(
              OVERLAY,
              'pointer-events-auto flex min-h-0 w-full flex-col data-ending-style:pointer-events-none',
              beside
                ? 'max-w-4xl rounded-2xl [--closed-transform:translateX(calc(100%+--spacing(2)))]'
                : 'max-h-11/12 rounded-t-2xl',
              className,
            )}
            {...props}
          >
            {beside ? null : (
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
