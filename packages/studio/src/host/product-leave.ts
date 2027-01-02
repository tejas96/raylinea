'use client';
import {
  FRAME_BRIDGE_VERSION,
  type FrameLeaveAnswer,
  frameLeaveAskSchema,
} from '@raylinea/contracts';
import type { LeaveHold } from '@raylinea/ui/web';
import { hearProduct, sayToProduct } from './product-line';

/** A save that runs is given so long before the person is asked about it. */
const SAVE_WAIT_MS = 2_000;
const LOOK_AGAIN_MS = 100;

type HoldOf = () => LeaveHold | null;

/** What the page still holds once a save that runs had its time; `null`: nothing. */
async function heldStill(holdOf: HoldOf): Promise<LeaveHold | null> {
  const until = Date.now() + SAVE_WAIT_MS;
  // Looks a moment later at the earliest: a field hands over its value as the press that leaves takes the focus.
  do {
    await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS));
  } while (holdOf()?.saves && Date.now() < until);
  return holdOf();
}

/** Goes once nothing is held, or the person chose to go. The page is gone after it, with every save that runs. */
export async function leaveApp(holdOf: HoldOf, go: () => void, onStay?: () => void): Promise<void> {
  const hold = await heldStill(holdOf);
  if (hold === null) go();
  else hold.ask(go, onStay);
}

/**
 * Answers the product each time it is about to close this page: at once where nothing is held, else with
 * what the person says to the page's own question. Returns the way to stop.
 */
export function answerLeaveAsks(holdOf: HoldOf): () => void {
  return hearProduct(frameLeaveAskSchema, async ({ ask }) => {
    const answer = (to: FrameLeaveAnswer) =>
      sayToProduct({ v: FRAME_BRIDGE_VERSION, kind: 'leave-answer', ask, answer: to });
    const hold = await heldStill(holdOf);
    if (hold === null) return answer('yes');
    answer('asking');
    hold.ask(
      () => answer('yes'),
      () => answer('stay'),
    );
  });
}
