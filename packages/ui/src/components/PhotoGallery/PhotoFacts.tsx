import { cn } from '../../shadcn/cn';
import { ShellGlyph } from '../AppShell/ShellGlyph';
import { useFormat } from '../MarketProvider/market-context';
import type { Photo } from './PhotoGallery.types';

/** When it was taken and by whom, or what is wrong with it. `whole`, in its window, says all of it. */
export function PhotoFacts({ photo, whole = false }: { photo: Photo; whole?: boolean }) {
  const format = useFormat();
  const { at, by, problem } = photo;
  if (!whole && problem !== undefined) return <Problem>{problem}</Problem>;
  const day = at === undefined ? null : format.date(at);
  return (
    <span className={cn('flex flex-wrap gap-x-3 gap-y-1', whole && 'justify-center')}>
      {whole && problem !== undefined ? <Problem>{problem}</Problem> : null}
      {day === null ? null : (
        <time dateTime={at} className="text-xs text-muted-foreground tabular-nums">
          {whole && at !== undefined ? `${day}, ${format.clockAt(at)}` : day}
        </time>
      )}
      {by === undefined || !whole ? null : (
        <span className="text-xs text-muted-foreground">{by}</span>
      )}
    </span>
  );
}

function Problem({ children }: { children: NonNullable<Photo['problem']> }) {
  return (
    <span className="flex items-start gap-1 text-xs text-pretty text-destructive">
      <span className="flex h-lh shrink-0 items-center">
        <ShellGlyph name="alert-circle" size="xs" tone="current" />
      </span>
      {children}
    </span>
  );
}
