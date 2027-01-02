'use client';
import { useElsewhere, useIsOnline, useSettled } from '@raylinea/data/react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { type Draft, type DraftOptions, useDraft } from './use-draft';
import { type ChangeAct, type Sending, useSending } from './use-sending';

interface SavedFormInput<T extends object>
  extends Pick<DraftOptions<T>, 'keepAs' | 'secret' | 'inParts'> {
  readonly saved: T;
  /** The version of what is saved now. */
  readonly version: number;
  /** Nothing typed is wrong. Until then it waits. */
  readonly isFine: (value: T) => boolean;
  readonly change: ChangeAct<T>;
}

export type SavedForm<T extends object> = Omit<Draft<T>, 'reset' | 'settle' | 'choose'> & Sending;

export interface Autosave<T extends object> extends SavedForm<T> {
  /** Nothing was typed for a moment: what is wrong may be said now, and not in the middle of a word. */
  readonly isResting: boolean;
}

/** **A form with a save button** over a saved record (`useDraft`, `useSending`). */
export function useSavedForm<T extends object>({
  saved,
  version,
  isFine,
  change,
  ...kept
}: SavedFormInput<T>): SavedForm<T> {
  const draft = useDraft(saved, { ...kept, version });
  const { value, changes, isDirty, set } = draft;
  const sending = useSending({ draft, version, canSave: isFine(value), change });
  return { value, changes, isDirty, set, ...sending };
}

/** **A form that saves while a person types**, once nothing in it is wrong. */
export function useAutosave<T extends object>({
  saved,
  version,
  isFine,
  change,
  ...kept
}: SavedFormInput<T>): Autosave<T> {
  const saveNow = useRef<() => Promise<boolean>>(() => Promise.resolve(false));
  const draft = useDraft(saved, { ...kept, version, save: () => saveNow.current() });
  const { value, changes, isDirty, set, crossed } = draft;
  const text = JSON.stringify(changes);
  const isResting = useSettled(text, 'save') === text;
  const canSave = isFine(value);
  const isAsked = crossed.length > 0;
  const sending = useSending({ draft, version, canSave, change });
  const { save } = sending;
  const isOnline = useIsOnline();
  const isSignedIn = useElsewhere() === null;
  useLayoutEffect(() => {
    saveNow.current = save;
  }, [save]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: back on the net or signed in again, what waited goes out by itself
  useEffect(() => {
    if (isResting && isDirty && canSave && !isAsked) void save();
  }, [isResting, isDirty, canSave, isAsked, save, isOnline, isSignedIn]);
  return { value, changes, isDirty, set, isResting, ...sending };
}
