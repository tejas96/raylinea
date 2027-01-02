import type { ReactNode } from 'react';

interface PageColumnsProps {
  /** The page's head, over all of it: its main act stands at the same edge on every page. */
  readonly head: ReactNode;
  readonly children: ReactNode;
  /** What belongs beside it: at most three things. It comes after the column on a narrow page. */
  readonly aside?: ReactNode;
}

/** The body of a page that is read from top to bottom, as wide as every other page. */
export function PageColumns({ head, children, aside }: PageColumnsProps) {
  return (
    <div className="w-full max-w-page-wide">
      {head}
      <div className="flex gap-12 max-xl:flex-col">
        <div className="min-w-0 flex-1">{children}</div>
        {aside === undefined ? null : (
          <aside className="flex shrink-0 flex-col gap-12 empty:hidden xl:w-80">{aside}</aside>
        )}
      </div>
    </div>
  );
}
