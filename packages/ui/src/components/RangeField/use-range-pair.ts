import { useState } from 'react';
import { pinnedPair, reportRange, resolveRange } from './RangeField.logic';
import type { RangeFieldProps, RangeValue } from './RangeField.types';

type RangePairProps = Pick<RangeFieldProps, 'value' | 'onInput' | 'onCommit' | 'ends'> & {
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

/**
 * The pair as drawn: `value`, or while a thumb is held where it is now, so a thumb follows the finger
 * also for a caller that takes only the committed pair. A thumb let go unmoved commits nothing.
 */
export function useRangePair({ value, min, max, step, ends, onInput, onCommit }: RangePairProps) {
  const [held, setHeld] = useState<RangeValue | null>(null);
  const pair = held ?? resolveRange(value, min, max);

  const set = (next: RangeValue, live: boolean) => {
    setHeld(live ? next : null);
    reportRange(next, live, { onInput, onCommit, ends });
  };
  const drag = (end: 'lo' | 'hi', at: number, live: boolean) => {
    const next = pinnedPair(end, at, pair, { min, max }, step);
    if (next === pair && held === null) return;
    set(next, live);
  };

  return { pair, set, drag };
}
