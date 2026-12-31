'use client';
import type { DrawingsPaper, PaperFile } from '@raylinea/contracts';
import type { History, StudioDocument } from '@raylinea/domain';
import { useCallback, useEffect, useState } from 'react';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { fileOnceMade, stillAsked } from './bom-paper-waits';
import type { PaperTaker } from './bom-papers-view';
import { useRepositories } from './context';
import { type CountedOnNow, designCountedNow } from './design-counted-now';
import { isSameAsk } from './drawings-press';
import type { DrawingsFile, DrawingsPaperAsk, DrawingsPaperScreen } from './drawings-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';
import { PaperMovedOnError, type PaperPressed, usePaperPresses } from './use-paper-presses';

type Out = PaperPressed<DrawingsPaperAsk>;

const IDLE: Out = { kind: 'idle' };
const PLACE = 'paper';

/** The place of a sheet in the paper's set, from 1: by its number, as the set of the screen may be older. */
function placeOf(
  { sheets }: DrawingsPaper,
  { code, part }: Extract<DrawingsFile, { use: 'png' }>['sheet'],
): number {
  const at = sheets.findIndex((sheet) => sheet.code === code && sheet.part === part);
  if (at < 0) throw new PaperMovedOnError();
  return at + 1;
}

/**
 * A design's drawings on paper: the server draws them from the design as it is saved and keeps them; the paper is
 * looked at, saved and sent, and so are the CAD file of all of them and the picture of one.
 */
export function useDrawingsPaper(input: {
  readonly designId: string;
  /** The window it is asked in stands open. */
  readonly open: boolean;
  /** With it, the red faults of Wiring, without its warnings; `null`: nobody has counted them. */
  readonly now: CountedOnNow & { readonly wiringFaults: () => number | null };
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): {
  readonly screen: DrawingsPaperScreen;
  /** The paper on the screen closes; `false` with none there. */
  readonly back: () => boolean;
} {
  const { designId, open, latest, queue, readAgain } = input;
  const { drawingsPaper } = useRepositories();
  const { outOf, press, leave } = usePaperPresses<typeof PLACE, DrawingsPaperAsk>();
  const [shown, setShown] = useState<DrawingsPaper | null>(null);
  const close = useCallback(() => {
    leave(PLACE);
    setShown(null);
  }, [leave]);
  // With its window closed nobody waits for a paper.
  useEffect(() => (open ? close : undefined), [open, close]);
  // A press goes on after it waited for the saves: what the design counts may be another by then.
  const now = useStableMoves(input.now);

  const make = async (signal: AbortSignal): Promise<DrawingsPaper> => {
    const counted = await designCountedNow({ now, queue, latest });
    stillAsked(signal);
    // What it counts has no year for two reasons, and a cover says which.
    const yearUnknown = now.year().kind === 'unknown' || undefined;
    const wiringFaults = now.wiringFaults() ?? undefined;
    try {
      return await drawingsPaper.make(designId, { ...counted, yearUnknown, wiringFaults });
    } catch (error) {
      // The next press is for the design as it is saved now.
      if (error instanceof DesignMovedOnError) await readAgain();
      throw error;
    }
  };

  const fileOf = (
    ask: DrawingsPaperAsk,
    paper: DrawingsPaper,
    signal: AbortSignal,
  ): Promise<PaperFile | null> => {
    if (ask.use === 'png')
      return drawingsPaper.sheetPng(designId, paper.id, placeOf(paper, ask.sheet), signal);
    return drawingsPaper[ask.use === 'dxf' ? 'dxf' : 'pdf'](designId, paper.id, signal);
  };

  const take = async (
    ask: DrawingsPaperAsk,
    hands: PaperTaker,
    signal: AbortSignal,
    refused: () => void,
  ): Promise<Out> => {
    const paper = shown ?? (await make(signal));
    stillAsked(signal);
    if (ask.use === 'look') {
      setShown(paper);
      return IDLE;
    }
    const file = await fileOnceMade((asked) => fileOf(ask, paper, asked), signal);
    stillAsked(signal);
    const go = await hands.take(file, signal, refused);
    return go === null ? IDLE : { kind: 'made', ask, go };
  };

  const moves = useStableMoves<DrawingsPaperScreen['moves']>({
    take: (ask, hands) => {
      const before = outOf(PLACE);
      const waits = before.kind === 'made' && isSameAsk(before.ask, ask);
      void press(PLACE, ask, (signal, refused) =>
        waits ? before.go().then(() => IDLE) : take(ask, hands, signal, refused),
      );
    },
    close,
  });
  return {
    screen: useSameFields<DrawingsPaperScreen>({ shown, out: outOf(PLACE), moves }),
    back: () => {
      if (shown === null) return false;
      close();
      return true;
    },
  };
}
