'use client';
import type { Action } from '@raylinea/data/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isCode } from '../refusal';
import type { CrossedField, Draft } from './use-draft';

export type ChangeAct<T extends object> = Pick<
  Action<Partial<T> & { readonly version: number }, { readonly version: number }>,
  'run' | 'clear' | 'pending' | 'failure'
>;

interface SendingInput<T extends object> {
  readonly draft: Draft<T>;
  /** The version of what is saved now. */
  readonly version: number;
  /** Nothing typed is wrong. Until then it waits. */
  readonly canSave: boolean;
  readonly change: ChangeAct<T>;
}

/** What `SaveFailure` needs to say why something typed is not saved, and to ask. */
export interface Sending {
  readonly crossed: readonly CrossedField[];
  /** Why the last save did not work, once the person has to do something about it. */
  readonly failure: unknown;
  readonly isSaving: boolean;
  /** Answers whether all is saved. */
  readonly save: () => Promise<boolean>;
  readonly keepMine: () => void;
  readonly takeTheirs: () => void;
  /** Takes back what was typed. */
  readonly reset: () => void;
}

/**
 * **How a draft goes to the server**: only what differs, with the version that it was compared with. When
 * somebody else saved first, the record is read again. What both wrote in different places goes together;
 * where both wrote in one place nothing is sent, and the person is asked.
 */
export function useSending<T extends object>({
  draft,
  version,
  canSave,
  change,
}: SendingInput<T>): Sending {
  /** The version that somebody else had changed already. */
  const [lateAt, setLateAt] = useState<number | null>(null);
  /** The person chose their own words, and that is a yes to saving them. */
  const [isChosen, setChosen] = useState(false);
  const isAsked = draft.crossed.length > 0;
  const text = JSON.stringify(draft.changes);
  const now = useRef({ draft, version, text, canSave, isAsked, change });
  useLayoutEffect(() => {
    const latest = Math.max(version, now.current.version);
    now.current = { draft, text, canSave, isAsked, change, version: latest };
  });
  const save = useCallback(async (): Promise<boolean> => {
    const { draft: typed, text: sent, version: at, change: act, ...state } = now.current;
    if (!typed.isDirty) {
      act.clear();
      setLateAt(null);
      return true;
    }
    if (!state.canSave || state.isAsked) return false;
    setLateAt(null);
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
  const goesOn = !isAsked && (hasTheirs || isChosen);
  useEffect(() => {
    if (!goesOn) return;
    setChosen(false);
    void save();
  }, [goesOn, save]);
  const clear = () => {
    setLateAt(null);
    change.clear();
  };
  return {
    crossed: draft.crossed,
    isSaving: change.pending || (isLate && !isAsked),
    failure: isLate || isCode(change.failure, 'CONFLICT') ? null : change.failure,
    save,
    keepMine: () => {
      setChosen(true);
      draft.choose('mine');
    },
    takeTheirs: () => {
      clear();
      draft.choose('theirs');
    },
    reset: () => {
      clear();
      draft.reset();
    },
  };
}
