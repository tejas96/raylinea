'use client';
import { useEffect } from 'react';
import type { AfterBuildScreen, AfterBuildShown } from './after-build-view';
import { useSameFields } from './same-data';
import { useDesignStage } from './use-design-stage';
import { isBuiltPage, type ResultWindow, sheetsWindowOf } from './use-result-window';
import { useSession } from './use-session';

/** What the drawings are for, read while a window that says it stands open: the drawings, or the signs. */
export function useStageOfDrawings({
  window,
  ...input
}: Omit<Parameters<typeof useDesignStage>[0], 'me' | 'on'> & { readonly window: ResultWindow }) {
  const { user } = useSession();
  const on = sheetsWindowOf(window) !== null || window.at?.tab === 'approval';
  return useDesignStage({ ...input, on, me: user?.id ?? '' });
}

/** The page *After the build* in the window of the signs. */
export function useAfterBuild(
  { at }: Pick<ResultWindow, 'at'>,
  { said, unread, sending, forget, moves }: ReturnType<typeof useDesignStage>,
  drawn: Omit<AfterBuildShown, 'said' | 'unread' | 'sending'>,
): AfterBuildScreen {
  const isOpen = isBuiltPage({ at });
  // What went wrong is said until the page closes. A press that fails after that is told as it opens again.
  useEffect(() => (isOpen ? forget : undefined), [isOpen, forget]);
  const shown = useSameFields<AfterBuildShown>({ said, unread, sending, ...drawn });
  return useSameFields<AfterBuildScreen>({ shown: isOpen ? shown : null, said, moves });
}
