'use client';
import type { BasisPaper } from '@raylinea/contracts';
import type { History, StudioDocument } from '@raylinea/domain';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { stillAsked } from './bom-paper-waits';
import { useRepositories } from './context';
import { designCountedNow, type PaperToldNow, toldBeside } from './design-counted-now';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';

/**
 * The design basis report: the server says each value that the saved design was worked out from. It has no window of
 * its own: a person ticks it among the papers for a reader.
 */
export function useBasisPaper(input: {
  readonly designId: string;
  readonly now: PaperToldNow;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): {
  /** The report of the design as it stands at the press. */
  readonly make: (signal: AbortSignal) => Promise<BasisPaper>;
} {
  const { basisPaper } = useRepositories();
  // A press goes on after it waited for the saves: what the design counts may be another by then.
  const now = useStableMoves(input.now);
  return {
    make: async (signal) => {
      const { designId, latest, queue, readAgain } = input;
      const counted = await designCountedNow({ now, queue, latest });
      stillAsked(signal);
      return basisPaper
        .make(designId, { ...counted, ...toldBeside(now) })
        .catch(async (error: unknown) => {
          // The next press is for the design as it is saved now.
          if (error instanceof DesignMovedOnError) await readAgain();
          throw error;
        });
    },
  };
}
