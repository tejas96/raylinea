import type { FrameLeaveAnswer } from '@raylinea/contracts';
import type { CanLeave } from './types';

/** A studio that says nothing for so long is stuck. It may first wait two seconds for a save that runs. */
const ANSWER_WAIT_MS = 4_000;

/** The one question that is open, and its answers. */
export function leaveQuestion(send: (ask: number) => void) {
  let ask = 0;
  let open: { readonly answer: Promise<CanLeave>; readonly settle: (to: CanLeave) => void } | null =
    null;
  let wait: ReturnType<typeof setTimeout> | undefined;

  const end = (answer: CanLeave) => {
    clearTimeout(wait);
    open?.settle(answer);
    open = null;
  };
  return {
    /** Asked again while it is open, it is the same question. */
    ask(): Promise<CanLeave> {
      if (open !== null) return open.answer;
      let settle: (to: CanLeave) => void = () => undefined;
      const answer = new Promise<CanLeave>((resolve) => {
        settle = resolve;
      });
      open = { answer, settle };
      ask += 1;
      wait = setTimeout(() => end('no-answer'), ANSWER_WAIT_MS);
      send(ask);
      return answer;
    },
    /** The person decides now, and nobody hurries them. */
    heard(of: number, answer: FrameLeaveAnswer): void {
      if (of !== ask) return;
      if (answer === 'asking') clearTimeout(wait);
      else end(answer);
    },
    /** The page that was asked is gone. */
    gone: () => end('no-answer'),
  };
}
