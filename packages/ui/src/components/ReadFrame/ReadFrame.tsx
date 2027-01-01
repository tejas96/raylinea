import { useRef } from 'react';
import { useLastReady } from '../../primitives/use-last-ready';
import { cn } from '../../shadcn/cn';
import { FailedRead } from '../EmptyState/FailedRead';
import type { ReadFrameProps } from './ReadFrame.types';

export function ReadFrame<Value>({
  read,
  isNone,
  empty,
  words,
  className,
  children,
}: ReadFrameProps<Value>) {
  const frame = useRef<HTMLDivElement>(null);
  const value = useLastReady(read);
  const none = read.kind === 'empty' || (value !== null && isNone(value));
  return (
    <div ref={frame} tabIndex={-1} className={cn('hg-focus-target min-w-0', className)}>
      {read.kind === 'failed' ? (
        <FailedRead
          title={words.failed}
          message={words.failedHint}
          retryLabel={words.retry}
          onRetry={read.retry}
          focusAfter={frame}
        />
      ) : none ? (
        empty
      ) : (
        children(value, read.kind === 'loading')
      )}
    </div>
  );
}
