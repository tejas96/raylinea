import type { ReactNode } from 'react';

interface PageColumnsProps {
  readonly children: ReactNode;
  /** What belongs beside it: at most three things. It comes after the column on a narrow page. */
  readonly aside?: ReactNode;
}

/** The body of a page that is read from top to bottom: one column of a width that reads well. */
export function PageColumns({ children, aside }: PageColumnsProps) {
  return (
    <div className="flex gap-12 max-lg:flex-col">
      <div className="max-w-panel-wide min-w-0 flex-1">{children}</div>
      {aside === undefined ? null : (
        <aside className="flex shrink-0 flex-col gap-12 empty:hidden lg:w-80">{aside}</aside>
      )}
    </div>
  );
}
