'use client';
import type { HandoverPaper } from '@raylinea/contracts';
import type { HandoverPaperKind, History, StudioDocument } from '@raylinea/domain';
import { useCallback, useEffect, useState } from 'react';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { fileOnceMade, settledFrom, stillAsked } from './bom-paper-waits';
import type { PaperTaker } from './bom-papers-view';
import { useRepositories } from './context';
import { designCountedNow, type PaperToldNow, toldBeside } from './design-counted-now';
import type { HandoverPaperAsk, HandoverPaperScreen } from './handover-papers-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';
import { type PaperPressed, usePaperPresses } from './use-paper-presses';

type Out = PaperPressed<HandoverPaperAsk>;
const IDLE: Out = { kind: 'idle' };
const PLACE = 'paper';

const isSameAsk = (one: HandoverPaperAsk, other: HandoverPaperAsk): boolean =>
  one.use === other.use && one.what === other.what;

/**
 * The O&M manual, the test report and the work completion report: the server makes each from the design as it is
 * saved. A person looks at one, saves it or sends it, or ticks it among the papers for a reader.
 */
export function useHandoverPaper(input: {
  readonly designId: string;
  /** The page it is asked for on stands open. */
  readonly open: boolean;
  readonly now: PaperToldNow & {
    /** What the drawings are for is on its way to the server, and the paper says it. */
    readonly stageComing: () => boolean;
  };
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): {
  readonly screen: HandoverPaperScreen;
  /** The paper on the screen closes; `false` with none there. */
  readonly back: () => boolean;
  /** One of them, of the design as it stands at the press. */
  readonly make: (what: HandoverPaperKind, signal: AbortSignal) => Promise<HandoverPaper>;
} {
  const { designId, open, latest, queue, readAgain } = input;
  const { handoverPaper } = useRepositories();
  const { outOf, press, leave } = usePaperPresses<typeof PLACE, HandoverPaperAsk>();
  const [shown, setShown] = useState<HandoverPaper | null>(null);
  const close = useCallback(() => {
    leave(PLACE);
    setShown(null);
  }, [leave]);
  // With its page closed nobody waits for a paper.
  useEffect(() => (open ? close : undefined), [open, close]);
  // A press goes on after it waited for the saves: what the design counts may be another by then.
  const now = useStableMoves(input.now);

  const make = async (what: HandoverPaperKind, signal: AbortSignal): Promise<HandoverPaper> => {
    await settledFrom(now.stageComing, signal);
    const counted = await designCountedNow({ now, queue, latest });
    stillAsked(signal);
    const { yearUnknown } = toldBeside(now);
    return handoverPaper
      .make(designId, { ...counted, yearUnknown, what })
      .catch(async (error: unknown) => {
        // The next press is for the design as it is saved now.
        if (error instanceof DesignMovedOnError) await readAgain();
        throw error;
      });
  };

  const take = async (
    ask: HandoverPaperAsk,
    hands: PaperTaker,
    signal: AbortSignal,
    refused: () => void,
  ): Promise<Out> => {
    const paper = shown !== null && ask.use !== 'look' ? shown : await make(ask.what, signal);
    stillAsked(signal);
    setShown(paper);
    if (ask.use === 'look') return IDLE;
    const pdf = await fileOnceMade((asked) => handoverPaper.pdf(designId, paper.id, asked), signal);
    stillAsked(signal);
    const go = await hands.take(pdf, signal, refused);
    return go === null ? IDLE : { kind: 'made', ask, go };
  };

  const moves = useStableMoves<HandoverPaperScreen['moves']>({
    take: (ask, hands) => {
      const before = outOf(PLACE);
      const waits = before.kind === 'made' && isSameAsk(before.ask, ask);
      if (before.kind === 'making' && before.ask.what !== ask.what) leave(PLACE);
      void press(PLACE, ask, (signal, refused) =>
        waits ? before.go().then(() => IDLE) : take(ask, hands, signal, refused),
      );
    },
    close,
  });
  return {
    make,
    screen: useSameFields<HandoverPaperScreen>({ shown, out: outOf(PLACE), moves }),
    back: () => {
      if (shown === null) return false;
      close();
      return true;
    },
  };
}
