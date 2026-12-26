'use client';
import { type SiteFormEvent, samePin } from '@raylinea/domain';
import { useEffect, useRef } from 'react';
import type { SiteFormHeld } from './use-site-form';
import type { SitePlaceSearch } from './use-site-place-search';

/** A point the person gave becomes the pin; the search is then asked what lies there. */
export function usePointGiven(held: SiteFormHeld, at: SitePlaceSearch['at']) {
  const asked = useRef<Promise<void>>(Promise.resolve());
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);
  const given = (event: SiteFormEvent): void => {
    const before = held.now()?.pin ?? null;
    const pin = held.step(event)?.pin ?? null;
    if (pin === null || samePin(before, pin)) return;
    asked.current = at(pin).then((place) => {
      // Used only while it is still the last point given; the pin may have been moved from it meanwhile.
      if (place !== null && samePin(held.now()?.placed ?? null, pin)) {
        held.step({ kind: 'point-located', place });
      }
    });
  };
  /**
   * Waits for the answer about the last point given: a save before it would hold the point without its
   * district. `false`: the person left the form meanwhile.
   */
  const answered = async (): Promise<boolean> => {
    await asked.current;
    return open.current;
  };
  return { given, answered };
}
