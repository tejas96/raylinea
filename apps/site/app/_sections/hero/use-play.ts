import { type RefObject, useCallback, useEffect } from 'react';
import type { Residential } from './residential/residential';

const firstScroll = 4;

/** The day starts with the first scroll, or with a press on the arrow. */
export function usePlay(house: RefObject<Residential | undefined>, ready: boolean) {
  const play = useCallback(() => house.current?.play(), [house]);
  useEffect(() => {
    const scrolled = () => {
      if (scrollY > firstScroll) play();
    };
    // A scroll from before the scene was ready counts too.
    if (ready) scrolled();
    addEventListener('scroll', scrolled, { passive: true });
    return () => removeEventListener('scroll', scrolled);
  }, [play, ready]);
  return { play };
}
