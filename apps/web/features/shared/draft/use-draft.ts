'use client';
import { useState } from 'react';
import { useHold } from '../leave/leave-context';

export interface Draft<T extends object> {
  /** What the form shows: what is saved, with what was typed over it. */
  readonly value: T;
  /** Only what was typed and differs: the body of the save. */
  readonly changes: Partial<T>;
  readonly isDirty: boolean;
  set(part: Partial<T>): void;
  /** Forgets what was typed: after a save, or to take what somebody else saved. */
  reset(): void;
}

const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);

/**
 * **What a person types over a saved record.** Only the typed fields are theirs: when the record is read
 * again, every other field follows it, and nothing typed is lost. While something differs, no way out of
 * the page goes without a question.
 */
export function useDraft<T extends object>(saved: T): Draft<T> {
  const [typed, setTyped] = useState<Partial<T>>({});
  const names = Object.keys(typed) as (keyof T)[];
  const changed = names.filter((name) => !same(typed[name], saved[name]));
  const isDirty = changed.length > 0;
  useHold(isDirty);
  return {
    value: { ...saved, ...typed },
    changes: Object.fromEntries(changed.map((name) => [name, typed[name]])) as Partial<T>,
    isDirty,
    set: (part) => setTyped((before) => ({ ...before, ...part })),
    reset: () => setTyped({}),
  };
}
