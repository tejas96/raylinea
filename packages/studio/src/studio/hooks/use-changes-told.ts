'use client';
import type { AfterBuildShown } from '@raylinea/data/react';
import type { DrawnSet } from '@raylinea/domain';
import { useDeferredValue, useMemo } from 'react';
import { usePaperWords } from './use-paper-words';

/** The drawings of the design with what changed on the site, as far as they are worked out. */
export interface ChangesSeen {
  /** `null`: still worked out, or not to be. */
  readonly drawn: DrawnSet | null;
  readonly failed: boolean;
  /** The design or what is said of it changed since, and it is worked out again. */
  readonly old: boolean;
}

export function useChangesTold(shown: AfterBuildShown): ChangesSeen {
  const { words } = usePaperWords();
  // A large design takes a while: the page stands open before its list does.
  const tell = useDeferredValue(shown.tell, null);
  const made = useMemo(() => {
    if (tell === null) return { drawn: null, failed: false };
    try {
      return { drawn: tell(words), failed: false };
    } catch (error) {
      // One design that cannot be drawn never takes the studio down with it.
      console.error('What changed on the site could not be worked out', error);
      return { drawn: null, failed: true };
    }
  }, [tell, words]);
  return { ...made, old: tell !== shown.tell };
}
