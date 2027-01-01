import { AlertDialog as AlertDialogPrimitive } from '@animate-ui/react/primitives/base-ui/alert-dialog';
import { Dialog as DialogPrimitive } from '@animate-ui/react/primitives/base-ui/dialog';
import type { ComponentProps } from 'react';
import { cn, type Styled } from './cn';
import { OVERLAY, OVERLAY_PLACE, OVERLAY_TITLE, SCRIM } from './overlay';

/** Base UI's dialog, moved by Animate UI. It holds the focus, the page's scroll and Escape. */
export const Dialog = DialogPrimitive.Root;
/** A dialog that must be answered: a press outside does not close it. It takes the same content. */
export const AlertDialog = AlertDialogPrimitive.Root;

/** The dialog in the middle of the page; one taller than the window scrolls with the page dimmed. */
export function DialogContent({ className, ...props }: Styled<DialogPrimitive.Popup.Props>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop data-slot="dialog-overlay" className={SCRIM} />
      <DialogPrimitive.Viewport className={cn(OVERLAY_PLACE, 'overflow-y-auto')}>
        <div className="grid min-h-full place-items-center p-4">
          <DialogPrimitive.Popup
            data-slot="dialog-content"
            className={cn(
              OVERLAY,
              'flex w-full max-w-dialog flex-col gap-4 rounded-2xl p-6',
              className,
            )}
            {...props}
          />
        </div>
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: Styled<DialogPrimitive.Title.Props>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(OVERLAY_TITLE, className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: Styled<DialogPrimitive.Description.Props>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('m-0 text-sm text-pretty text-muted-foreground', className)}
      {...props}
    />
  );
}

/**
 * The acts at the dialog's end, the main one last. Two that do not fit side by side — a long
 * language, a narrow window — stand one over the other, the main one on top.
 */
export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('mt-2 flex flex-wrap-reverse justify-end gap-2', className)}
      {...props}
    />
  );
}
