import type { ComponentProps } from 'react';
import { cn } from './cn';

/** shadcn's badge: a small corner, never a pill, and never pressed. Its colours are its caller's. */
export function Badge({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex min-h-badge items-center gap-1.5 rounded-(--r-sm) px-2 text-xs font-medium whitespace-nowrap',
        className,
      )}
      {...props}
    />
  );
}
