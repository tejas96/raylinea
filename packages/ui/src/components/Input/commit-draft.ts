import { useEffect, useRef, useState } from 'react';
import { useFieldCommits } from '../../primitives/FieldCommits';
import { useCommitOnUnmount } from '../../primitives/use-commit-on-unmount';

export interface CommitDraft {
  focus: boolean;
  setFocus: (on: boolean) => void;
  /** Blur or Enter. Empty commits only as a clear, once; an unchanged string never commits. */
  commit: () => void;
  /** Escape, or any other cancel route: restore the last committed value. */
  cancel: () => void;
  /** What the field shows: the draft in commit-once mode, else the caller's value. */
  shown: string;
  /** A keystroke: drafted in commit-once mode, else handed straight to `onChange`. */
  change: (next: string) => void;
  /** Leaving the field: commit-once mode commits on the way out. */
  leave: () => void;
}

/**
 * Commit-once mode, the whole of it, shared by both platform halves.
 *
 * Three rules the DS spells out and this hook is the single home for: EMPTY NEVER COMMITS (the field restores
 * the last committed value instead; where the caller takes an empty one, `onClear`, it stays empty until it is
 * left), AN UNCHANGED STRING NEVER COMMITS (so a focus-and-leave never writes an undo entry), and cancelling
 * restores the last committed value.
 */
export function useCommitDraft(
  value: string | undefined,
  commitOnBlur: boolean,
  onCommit?: (value: string) => void,
  onChange?: (value: string) => void,
  onClear?: () => void,
): CommitDraft {
  const [focus, setFocus] = useState(false);
  const [draft, setDraft] = useState(value ?? '');
  /* The draft as last set, not as rendered: Escape puts the old text back and blurs in one act. */
  const latest = useRef(draft);
  const put = (next: string) => {
    latest.current = next;
    setDraft(next);
  };
  const cleared = useRef(false);
  /* A form with its own Save hears each keystroke too — under the same two rules as a commit. */
  const asTyped = useFieldCommits() === 'as-typed';

  useEffect(() => {
    if (commitOnBlur && !focus) {
      latest.current = value ?? '';
      setDraft(latest.current);
    }
  }, [value, focus, commitOnBlur]);

  const commit = () => {
    const raw = latest.current.trim();
    const last = value ?? '';
    if (raw === '') {
      if (onClear === undefined) {
        put(last); // empty never commits
      } else if (last !== '' && !cleared.current) {
        cleared.current = true;
        onClear();
      }
      return;
    }
    if (raw !== last) {
      onCommit?.(raw); // same string in, no undo entry out
    }
  };

  /* A touch press that unmounts the field (Next, Back, ✕) never blurs it first. */
  useCommitOnUnmount(commitOnBlur && focus, commit);

  return {
    focus,
    setFocus,
    commit,
    cancel: () => put(value ?? ''),
    shown: commitOnBlur ? draft : (value ?? ''),
    change: (next) => {
      if (commitOnBlur) {
        cleared.current = false;
        put(next);
        const raw = next.trim();
        if (asTyped && raw !== '' && raw !== (value ?? '')) onCommit?.(raw);
        return;
      }
      onChange?.(next);
    },
    leave: () => {
      setFocus(false);
      if (commitOnBlur) {
        commit();
      }
      cleared.current = false;
    },
  };
}
