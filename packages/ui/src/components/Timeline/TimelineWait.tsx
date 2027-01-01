import { cn } from '../../shadcn/cn';

/** How long each waiting line is: two of them read as one entry. */
const LINES = ['w-3/5', 'w-2/5', 'w-1/2', 'w-1/3'] as const;

/** The entries before the first read came: the marks and the lines, where they will stand. */
export function TimelineWait({ apart }: { apart: boolean }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <span className="rl-skeleton h-4 w-16" />
      {LINES.map((line) => (
        <div key={line} className="flex items-center gap-3">
          {apart ? (
            <span className="w-14 shrink-0">
              <span className="rl-skeleton block h-3 w-9" />
            </span>
          ) : null}
          <span className="rl-skeleton size-7 shrink-0 rounded-full" />
          <span className={cn('rl-skeleton h-4', line)} />
        </div>
      ))}
    </div>
  );
}
