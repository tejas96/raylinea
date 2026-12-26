'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { type RefObject, useEffect, useState } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';

/** Whether the camera stands in the view on the screen: not from a new view's first render until it lands there. */
export function useViewStands(
  drive: RefObject<StudioDrive | null>,
  view: StudioScreen['view'],
): boolean {
  const [stood, setStood] = useState(view);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      const now = drive.current;
      if (now !== null && now.flat === (view === 'top') && !now.flying()) setStood(view);
      else frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [drive, view]);
  return stood === view;
}
