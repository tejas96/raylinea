'use client';
import { useCorner, useGo, useInvite } from '../shared';
import { CORNER, INVITE } from './steps';

/** Goes to where a step is done. The to-dos and the invite open over the page in view. */
export function useStepAct(): (at: string) => void {
  const go = useGo();
  const corner = useCorner();
  const invite = useInvite();
  return (at) => {
    if (at === CORNER) corner.open();
    else if (at === INVITE) invite.open();
    else go(at);
  };
}
