import { useEffect, useRef, useState } from 'react';
import { commitEnd } from './RangeField.logic';
import type { RangeEndBoxProps } from './RangeField.types';

/**
 * One end's draft, committed once: while the box is not focused it follows `value`; a commit brings the
 * draft into the end's window (`commitEnd`) and reports only a changed value, and an empty or garbage
 * draft restores the last good one. `cancel` takes the typing back: the blur after it commits nothing.
 */
export function useEndDraft({
  value,
  min,
  max,
  step,
  onCommit,
}: Pick<RangeEndBoxProps, 'value' | 'min' | 'max' | 'step' | 'onCommit'>) {
  const [draft, showDraft] = useState(String(value));
  /* The draft as last set, ahead of the render: Escape puts the old figure back and blurs in one act. */
  const latest = useRef(draft);
  const setDraft = (next: string) => {
    latest.current = next;
    showDraft(next);
  };
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    if (focus) return;
    latest.current = String(value);
    showDraft(String(value));
  }, [value, focus]);

  const commit = () => {
    const next = commitEnd(latest.current, min, max, step);
    if (next === null) {
      setDraft(String(value));
      return;
    }
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };

  const cancel = () => setDraft(String(value));

  return { draft, setDraft, focus, setFocus, commit, cancel };
}
