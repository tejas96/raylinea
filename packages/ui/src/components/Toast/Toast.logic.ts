import { theme } from '@raylinea/theme';
import type { ToastMessage } from './Toast.types';

/**
 * How long it stays, in ms; 0 is until the person puts it away. What went wrong is never taken from
 * them, and what is still being done stays until its end is told.
 */
export function stayOf({ tone, act, stays }: ToastMessage, turn: number): number {
  if (stays || tone === 'working' || tone === 'danger') return 0;
  const stay = act === undefined ? theme.motion.toastStayMs.told : theme.motion.toastStayMs.act;
  return stay + (turn % 2);
}

let turns = 0;

/**
 * The turn of each message told. A toast told again starts its time anew, but the bar that draws it
 * starts anew only when the time has changed: by one ms, every other turn.
 */
export function nextTurn(): number {
  turns += 1;
  return turns;
}
