'use client';
import { type Action, useSettled } from '@raylinea/data/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isCode } from '../refusal';
import { type Draft, type DraftOptions, useDraft } from './use-draft';

interface AutosaveInput<T extends object>
  extends Pick<DraftOptions<T>, 'keepAs' | 'secret' | 'inParts'> {
  readonly saved: T;
  /** The version of what is saved now. */
  readonly version: number;
  /** Nothing typed is wrong. Until then it waits. */
  readonly isFine: (value: T) => boolean;
  readonly change: Pick<
    Action<Partial<T> & { readonly version: number }, { readonly version: number }>,
    'run' | 'clear' | 'pending' | 'failure'
  >;
}

export interface Autosave<T extends object> extends Draft<T> {
  readonly isSaving: boolean;
  /** All that is typed is with the server. */
  readonly isSaved: boolean;
  /** Nothing was typed for a moment: what is wrong may be said now, and not in the middle of a word. */
  readonly isResting: boolean;
  /** Why the last save did not work, once the person has to do something about it. */
  readonly failure: unknown;
  /** Now, and not after the moment of rest. Answers whether all is saved. */
  readonly save: () => Promise<boolean>;
}

/**
 * **A form that saves while a person types.** It sends only what differs, and only once nothing in it is
 * wrong. When somebody else saved first, what both wrote goes together, and the person is asked only where
 * both wrote in one place. Another refusal stops it until the person types again.
 */
export function useAutosave<T extends object>({
  saved,
  version,
  isFine,
  change,
  ...kept
}: AutosaveInput<T>): Autosave<T> {
  const saveNow = useRef<() => Promise<boolean>>(() => Promise.resolve(false));
  const draft = useDraft(saved, { ...kept, version, save: () => saveNow.current() });
  const { isDirty } = draft;
  const text = JSON.stringify(draft.changes);
  const isResting = useSettled(text, 'save') === text;
  const canSave = isFine(draft.value);
  /** The version that somebody else had changed already. */
  const [lateAt, setLateAt] = useState<number | null>(null);
  const now = useRef({ draft, version, text, canSave, change });
  useLayoutEffect(() => {
    const latest = Math.max(version, now.current.version);
    now.current = { draft, text, canSave, change, version: latest };
  });
  const save = useCallback(async (): Promise<boolean> => {
    const { draft: typed, text: sent, canSave: isRight, version: at, change: act } = now.current;
    setLateAt(null);
    if (!typed.isDirty) {
      act.clear();
      return true;
    }
    if (!isRight) return false;
    const settle = typed.settle();
    const answer = await act.run({ ...typed.changes, version: at });
    if (answer.kind === 'failed' && isCode(answer.error, 'CONFLICT')) setLateAt(at);
    if (answer.kind !== 'done') return false;
    now.current.version = answer.output.version;
    const isAll = now.current.text === sent;
    settle(answer.output.version);
    return isAll;
  }, []);
  const isLate = lateAt !== null;
  const hasTheirs = isLate && version > lateAt;
  const isAsked = hasTheirs && draft.isCrossed;
  useLayoutEffect(() => {
    saveNow.current = () => (isAsked ? Promise.resolve(false) : save());
  }, [isAsked, save]);
  useEffect(() => {
    if (isResting && isDirty && canSave && !isAsked) void save();
  }, [isResting, isDirty, canSave, isAsked, save]);
  useEffect(() => {
    if (hasTheirs && !isAsked) void save();
  }, [hasTheirs, isAsked, save]);
  return {
    ...draft,
    reset: () => {
      setLateAt(null);
      change.clear();
      draft.reset();
    },
    isSaving: change.pending || (isLate && !isAsked),
    isSaved: !isDirty,
    isResting,
    failure: isLate && !isAsked ? null : change.failure,
    save,
  };
}
