import type { ComponentProps } from 'react';
import { cn } from './cn';

/** shadcn's badge: a pill that is never pressed. Its tint and its words are its caller's, and its edge is the words' own ink, thinned. */
export function Badge({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex min-h-badge items-center gap-1.5 rounded-full px-2 text-xs font-medium whitespace-nowrap inset-ring inset-ring-current/18 dark:inset-ring-current/24',
        className,
      )}
      {...props}
    />
  );
}
