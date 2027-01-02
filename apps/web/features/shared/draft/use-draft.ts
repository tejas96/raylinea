'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { useHold } from '../leave/leave-context';
import {
  baseOf,
  type Crossing,
  chosenOf,
  crossingOf,
  isSame,
  shownOf,
  type Typed,
  typedFrom,
} from './typed';
import { useKept } from './use-kept';

/** A field in which somebody else saved another word than this person typed. */
export interface CrossedField extends Crossing {
  readonly field: string;
}

export interface Draft<T extends object> {
  /** What the form shows: what is saved, with what was typed over it. */
  readonly value: T;
  /** Only what was typed and differs: the body of the save. */
  readonly changes: Partial<T>;
  readonly isDirty: boolean;
  /** While there is one, nothing is sent: the person sees both words and chooses (`SaveFailure`). */
  readonly crossed: readonly CrossedField[];
  set(part: Partial<T>): void;
  /** The answer for every crossed field. What was typed elsewhere stays either way. */
  choose(keeps: 'mine' | 'theirs'): void;
  /** Called as a save goes out. What it answers is called with the version that has what was sent. */
  settle(): (version: number) => void;
  /** Forgets what was typed: after a save, or as the person takes it back. */
  reset(): void;
}

export interface DraftOptions<T extends object> {
  /** Keeps what is typed on this device under this name, for when the session ends. Never for a password. */
  readonly keepAs?: string;
  /** Fields that the device must not keep. */
  readonly secret?: readonly (keyof T)[];
  /** Fields with fields in them, such as an address: what two people typed in two of them both stays. */
  readonly inParts?: readonly (keyof T)[];
  /** The version of what is saved now, for a form that stays open after a save. */
  readonly version?: number;
  /** Saves what is typed now, for a form that saves by itself. */
  readonly save?: () => Promise<boolean>;
}

/**
 * **What a person types over a saved record.** Each typed field keeps the value it started from, here and
 * on the device. When the record is read again, every other field follows it, and a field that somebody
 * else changed meanwhile is asked about. While something differs, no way out goes without a question.
 */
export function useDraft<T extends object>(
  saved: T,
  { keepAs, secret = [], inParts = [], version, save }: DraftOptions<T> = {},
): Draft<T> {
  const savedAs = saved as Readonly<Record<string, unknown>>;
  const [typed, setTyped] = useState<Typed>({});
  const latest = useRef(typed);
  const keep = useKept(keepAs, (before) => {
    latest.current = typedFrom(before);
    setTyped(latest.current);
  });
  const put = (next: Typed) => {
    latest.current = next;
    setTyped(next);
    const open = Object.entries(next).filter(
      ([name, { takenAt }]) => takenAt === undefined && !secret.includes(name as keyof T),
    );
    keep(open.length === 0 ? null : Object.fromEntries(open));
  };
  const reset = () => put({});
  const hasParts = (name: string) => inParts.includes(name as keyof T);

  // The server can write a field in another form, such as without a space. That is no change to follow
  // while the person still types in it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, as this person's own save arrives
  useLayoutEffect(() => {
    const own = Object.entries(typed).filter(([, { takenAt }]) => takenAt === version);
    if (version === undefined || own.length === 0) return;
    const based = own.map(([name, field]) => [name, { ...field, from: savedAs[name] }]);
    put({ ...typed, ...Object.fromEntries(based) });
  }, [version]);

  const fields = Object.entries(typed);
  const shown = fields.map(([name, field]) => [
    name,
    shownOf(field, savedAs[name], hasParts(name)),
  ]);
  const value = { ...saved, ...Object.fromEntries(shown) } as T;
  const changed = fields
    .filter(([, { takenAt }]) => takenAt === undefined)
    .map(([name]) => name as keyof T)
    .filter((name) => !isSame(value[name], saved[name]));
  const isDirty = changed.length > 0;
  useHold(isDirty, { save, drop: reset });
  return {
    value,
    changes: Object.fromEntries(changed.map((name) => [name, value[name]])) as Partial<T>,
    isDirty,
    crossed: fields.flatMap(([name, field]) => {
      const crossing = crossingOf(field, savedAs[name], hasParts(name));
      return crossing === null ? [] : [{ field: name, ...crossing }];
    }),
    set: (part) => {
      const now = latest.current;
      const next = Object.entries(part).map(([name, to]) => {
        const was = now[name];
        if (was === undefined) return [name, { from: savedAs[name], to }];
        if (was.takenAt === undefined) {
          return [name, { from: baseOf(was, savedAs[name], hasParts(name)), to }];
        }
        const isHere = version !== undefined && version >= was.takenAt;
        return [name, { from: isHere ? savedAs[name] : was.to, to }];
      });
      put({ ...now, ...Object.fromEntries(next) });
    },
    choose: (keeps) => {
      const chosen = Object.entries(latest.current).map(([name, field]) =>
        crossingOf(field, savedAs[name], hasParts(name)) === null
          ? [name, field]
          : [name, chosenOf(field, savedAs[name], hasParts(name), keeps)],
      );
      put(Object.fromEntries(chosen));
    },
    settle: () => {
      const sent = latest.current;
      return (at) => {
        // What was sent is no longer only here, and what was typed meanwhile stands on it.
        const after = Object.entries(latest.current).map(([name, field]) => {
          const was = sent[name];
          if (was === undefined) return [name, field];
          const gone = shownOf(was, savedAs[name], hasParts(name));
          return isSame(was.to, field.to)
            ? [name, { from: field.from, to: gone, takenAt: at }]
            : [name, { from: gone, to: shownOf(field, gone, hasParts(name)) }];
        });
        put(Object.fromEntries(after));
      };
    },
    reset,
  };
}
