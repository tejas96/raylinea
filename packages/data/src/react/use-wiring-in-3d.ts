'use client';
import type { StudioView } from '@raylinea/domain';
import { useEffect } from 'react';

interface Seen {
  readonly view: StudioView;
  readonly see: (view: StudioView) => void;
}

/** With a thing in hand the view is 3D: a wall has no width from above. */
export function useWiringIn3d({ view, see }: Seen, carries: boolean): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: only as a thing is taken in hand
  useEffect(() => {
    if (carries && view === 'top') see('3d');
  }, [carries]);
}
