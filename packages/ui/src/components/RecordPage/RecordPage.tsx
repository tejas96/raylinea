import type { ReactNode } from 'react';
import { Text } from '../../primitives/Text';

export interface RecordPageProps {
  /** the name that a person typed. */
  readonly title: string;
  /** One line of facts under it, in words: where, and by whom it is handled. */
  readonly about?: ReactNode;
  /** Small round buttons at the end: to call, to write, the rest. */
  readonly acts?: ReactNode;
  /** Before the name: to the record before and after this one. */
  readonly above?: ReactNode;
  /** `WayLine`. */
  readonly line?: ReactNode;
  /** `NextStep`. */
  readonly next?: ReactNode;
  /** The parts of the record: `Tabs`. */
  readonly children: ReactNode;
}

/**
 * **The page of a record that goes a long way**: whose it is, the line with where it stands, the one thing
 * to do now, and only then all that is known.
 */
export function RecordPage({ title, about, acts, above, line, next, children }: RecordPageProps) {
  return (
    <div className="flex w-full max-w-page-wide flex-col">
      {above}
      <header className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1">
        <Text variant="title" as="h1" twoLines>
          {title}
        </Text>
        {acts === undefined ? null : (
          <div className="flex items-center gap-2 md:row-span-2 md:self-start">{acts}</div>
        )}
        {about === undefined ? null : (
          <div className="col-start-1 text-sm text-muted-foreground max-md:col-span-full">
            {about}
          </div>
        )}
      </header>
      {line === undefined ? null : <div className="pt-8">{line}</div>}
      {next === undefined ? null : <div className="pt-8 pb-4">{next}</div>}
      <div className="pt-4">{children}</div>
    </div>
  );
}

/** The same page before its record is there, so that nothing jumps when it comes. */
export function RecordWait() {
  return (
    <div className="flex w-full max-w-page-wide flex-col gap-8" aria-busy="true">
      <span className="rl-skeleton block h-8 w-64" />
      <span className="rl-skeleton block h-16 w-full" />
      <span className="rl-skeleton block h-12 w-2/3" />
      <PartWait />
    </div>
  );
}

/** One part of it, before its facts are there. */
export function PartWait() {
  return <span className="rl-skeleton block h-64 w-full" aria-busy="true" />;
}
