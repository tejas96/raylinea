'use client';
import { useGo, useOverPages } from '../shared';
import type { StepPlace } from './steps';

/** Goes to where a step is done. */
export function useStepAct(): (at: StepPlace) => void {
  const go = useGo();
  const { open, close } = useOverPages();
  return (at) => {
    if ('over' in at) {
      open(at.over);
      return;
    }
    // The step before may have been done over the page that this one goes to.
    close();
    go(at.page);
  };
}
