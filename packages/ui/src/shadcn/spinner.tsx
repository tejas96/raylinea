import { cn } from './cn';

/** The turning ring of a wait, in the words' own colour. The part that waits says so in words. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      data-slot="spinner"
      aria-hidden="true"
      className={cn(
        'inline-block size-4 animate-spin rounded-full border-2 border-current/30 border-t-current',
        className,
      )}
    />
  );
}
