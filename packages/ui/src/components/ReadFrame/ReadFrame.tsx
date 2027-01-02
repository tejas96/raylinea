import { useRef } from 'react';
import { useLastReady } from '../../primitives/use-last-ready';
import { cn } from '../../shadcn/cn';
import { FailedRead } from '../EmptyState/FailedRead';
import type { ReadFrameProps } from './ReadFrame.types';

export function ReadFrame<Value>({
  read,
  isNone,
  empty,
  failed,
  className,
  children,
}: ReadFrameProps<Value>) {
  const frame = useRef<HTMLDivElement>(null);
  const value = useLastReady(read);
  const none = read.kind === 'empty' || (value !== null && isNone(value));
  return (
    <div ref={frame} tabIndex={-1} className={cn('rl-focus-target min-w-0', className)}>
      {read.kind === 'failed' ? (
        <FailedRead title={failed} failure={read.failure} onRetry={read.retry} focusAfter={frame} />
      ) : none ? (
        empty
      ) : (
        children(value, read.kind === 'loading')
      )}
    </div>
  );
}
