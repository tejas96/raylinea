import { Toast as ToastPrimitive } from '@animate-ui/react/primitives/base-ui/toast';
import { cn, type Styled } from './cn';

/** Base UI's toast, moved by Animate UI: it rises from the window's foot, and the newest stands in front. */
export const ToastProvider = ToastPrimitive.Provider;
export const useToastManager = ToastPrimitive.useToastManager;
export type ToastObject = ToastPrimitive.Root.ToastObject;

/**
 * The corner they stand in: the page's end, or the whole foot of a narrow window. Where a page has a foot
 * with its buttons (`data-foot`), they stand above it. Beside an open panel they stand on the page, between
 * it and the menu, and over a sheet at the top: a panel's foot holds its failure and its buttons, and is as tall as they need.
 */
export function ToastViewport({ className, ...props }: Styled<ToastPrimitive.Viewport.Props>) {
  return (
    <ToastPrimitive.Portal>
      <ToastPrimitive.Viewport
        data-slot="toast-viewport"
        className={cn(
          'fixed inset-x-4 bottom-4 z-toast mb-[env(safe-area-inset-bottom)] outline-none md:start-auto md:end-6 md:bottom-6 md:w-96 [:root:has([data-foot])_&]:bottom-24',
          'max-md:[:root:has([data-slot=drawer-content])_&]:top-4 max-md:[:root:has([data-slot=drawer-content])_&]:h-(--toast-frontmost-height) max-md:[:root:has([data-slot=drawer-content])_&]:bottom-auto',
          '[--beside:var(--sp-6)] lg:[--beside:calc(var(--sidebar-w)+var(--sp-6))]',
          'md:[:root:has([data-slot=drawer-content])_&]:start-(--beside) md:[:root:has([data-slot=drawer-content])_&]:end-auto md:[:root:has([data-slot=drawer-content])_&]:bottom-6 md:[:root:has([data-slot=drawer-content])_&]:w-[clamp(--spacing(60),calc(100vw-var(--beside)-var(--panel-w)-var(--sp-6)),--spacing(96))]',
          className,
        )}
        {...props}
      />
    </ToastPrimitive.Portal>
  );
}

/**
 * One toast, as tall as the front one until the pointer or the keyboard is on them. The strip under it
 * (`after`) keeps the pointer on the pile as it crosses the gap to the next.
 */
export function Toast({ className, ...props }: Styled<ToastPrimitive.Root.Props>) {
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      swipeDirection={['down', 'left', 'right']}
      style={{ zIndex: 'calc(9 - min(9, var(--toast-index)))' }}
      className={cn(
        'rl-float absolute inset-x-0 bottom-0 h-(--toast-frontmost-height,var(--toast-height)) rounded-xl bg-popover text-popover-foreground shadow-xl ring ring-border select-none after:absolute after:inset-x-0 after:top-full after:h-3 data-expanded:h-(--toast-height)',
        className,
      )}
      {...props}
    />
  );
}

export function ToastContent({ className, ...props }: Styled<ToastPrimitive.Content.Props>) {
  return (
    <ToastPrimitive.Content
      data-slot="toast-content"
      className={cn(
        'flex items-start gap-3 overflow-hidden py-2.5 ps-4 pe-2 data-behind:opacity-0 data-expanded:opacity-100',
        className,
      )}
      {...props}
    />
  );
}

export function ToastTitle({ className, ...props }: Styled<ToastPrimitive.Title.Props>) {
  return (
    <ToastPrimitive.Title
      data-slot="toast-title"
      className={cn('m-0 font-sans text-sm font-medium text-pretty wrap-anywhere', className)}
      {...props}
    />
  );
}

export function ToastDescription({
  className,
  ...props
}: Styled<ToastPrimitive.Description.Props>) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      className={cn('m-0 text-sm text-pretty wrap-anywhere text-muted-foreground', className)}
      {...props}
    />
  );
}

export const ToastAction = ToastPrimitive.Action;
export const ToastClose = ToastPrimitive.Close;
