import type { Read } from '@raylinea/domain';
import { useState } from 'react';

/**
 * What a list draws while its next read is out: the last value that came, so the rows do not jump to
 * a wait and back at each letter or page. `null` until one came, and once the read is empty or failed.
 */
export function useLastReady<T>(read: Read<T>): T | null {
  const [last, setLast] = useState<T | null>(null);
  const now = read.kind === 'ready' ? read.value : read.kind === 'loading' ? last : null;
  if (now !== last) setLast(now);
  return now;
}
