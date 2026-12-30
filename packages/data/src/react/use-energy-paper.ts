'use client';
import type { EnergyPaperWrite } from '@raylinea/contracts';
import type { History, StudioDocument } from '@raylinea/domain';
import { roofAreaM2 } from '@raylinea/domain/studio-kernel';
import { useCallback, useEffect, useState } from 'react';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { fileOnceMade, stillAsked } from './bom-paper-waits';
import type { PaperTaker } from './bom-papers-view';
import { useRepositories } from './context';
import { type CountedOnNow, designCountedNow } from './design-counted-now';
import type { EnergyPaperAsk, EnergyPaperScreen, ShadePage } from './energy-papers-view';
import type { EnergyWindow } from './energy-view';
import { houseKept } from './house-kept';
import type { DesignSize } from './result-screen-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';
import type { useHouseCamera } from './use-house-camera';
import type { ReadHouseSun } from './use-house-sun';
import { PaperMovedOnError, type PaperPressed, usePaperPresses } from './use-paper-presses';

type Figures = Omit<EnergyPaperWrite, 'version' | 'site' | 'counted' | 'withoutShade'>;

/** The roofs that hold panels, as seen from above; `null` where none does. */
function roofWithPanels(document: StudioDocument): number | null {
  const holds = new Set(document.panels?.rows.map(({ on }) => on));
  const area = document.roofs.reduce(
    (sum, { id }, index) => (holds.has(id) ? sum + roofAreaM2(document, index) : sum),
    0,
  );
  return area > 0 ? area : null;
}

/** What the year shows, as the paper says it; `null` while it shows none. */
function figuresOf(
  { shown, inverterKw }: Pick<EnergyWindow, 'shown' | 'inverterKw'>,
  { kwp, panels }: DesignSize,
  document: StudioDocument | null,
): Figures | null {
  if (shown === null || document === null) return null;
  const { kwhPerKw, loadPercent, guessed, limitUnknown, usual, last, sun } = shown;
  return {
    ...{ kw: kwp, panels, inverterKw, roofM2: roofWithPanels(document) },
    ...{ kwhPerKw, loadPercent, guessed, limitUnknown, usual: [...usual], last },
    sun: sun && {
      kwhM2: sun.kwhM2,
      ...{ performancePercent: sun.performancePercent, ninetyKwh: sun.ninetyKwh },
    },
  };
}

type Shown = NonNullable<EnergyPaperScreen['shown']>;
type Out = PaperPressed<EnergyPaperAsk>;

const IDLE: Out = { kind: 'idle' };
const PLACE = 'paper';

/**
 * A design's year on paper: made by the server from what its window shows, looked at, saved and sent. Its page of the
 * shade is of the pictures that the design's version keeps: where that has none yet, this device makes them first.
 */
export function useEnergyPaper(input: {
  readonly designId: string;
  /** The window it is asked in stands open. */
  readonly open: boolean;
  /** What the year shows now, also while that window is closed. */
  readonly energy: () => Pick<EnergyWindow, 'shown' | 'inverterKw'>;
  readonly size: DesignSize;
  readonly now: CountedOnNow;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  readonly house: ReturnType<typeof useHouseCamera>;
  readonly sunOf: ReadHouseSun;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): {
  readonly screen: EnergyPaperScreen;
  /** The paper on the screen closes; `false` with none there. */
  readonly back: () => boolean;
  /** The report of the year as it stands at the press, for a set that it goes with. */
  readonly make: (signal: AbortSignal) => Promise<Shown>;
} {
  const { designId, open, latest, queue, house, sunOf } = input;
  const { energyPaper, designProposal, file } = useRepositories();
  const { outOf, press, leave } = usePaperPresses<typeof PLACE, EnergyPaperAsk>();
  const [shown, setShown] = useState<Shown | null>(null);
  const close = useCallback(() => {
    leave(PLACE);
    setShown(null);
  }, [leave]);
  // With its window closed nobody waits for a paper.
  useEffect(() => (open ? close : undefined), [open, close]);
  // A press goes on after it waited for the saves: what the year shows may be another by then.
  const now = useStableMoves({
    ...input.now,
    figures: () => figuresOf(input.energy(), input.size, latest.current?.present ?? null),
  });

  /**
   * Makes the pictures of the shade on this device and keeps them with the version. The answer is only what to say
   * if the paper still comes without them: `none` where the sun could not be worked out, else `failed`.
   */
  const shadeKept = async (
    versionId: string,
    drawn: StudioDocument,
    signal: AbortSignal,
  ): Promise<ShadePage> => {
    let page: ShadePage = 'failed';
    await house.take(
      (camera) =>
        houseKept(
          camera,
          { houseWantedFor: null, sunWantedFor: versionId, house3dWantedFor: null },
          {
            ...{ designId, drawn, file, designProposal },
            isOfIt: () => latest.current?.present === drawn,
            sunOf: async (design) => {
              const read = await sunOf(design);
              if (read.sun === null) page = 'none';
              return read;
            },
          },
        ),
      signal,
    );
    return page;
  };

  /** The paper of what is asked for, with its page of the shade where there can be one. */
  const paperOf = async (
    body: Omit<EnergyPaperWrite, 'withoutShade'>,
    drawn: StudioDocument,
    signal: AbortSignal,
  ): Promise<Shown> => {
    const ask = async (withoutShade: boolean) => {
      const answer = await energyPaper.make(designId, { ...body, withoutShade });
      stillAsked(signal);
      return answer;
    };
    const first = await ask(false);
    if (first.answer === 'made') {
      return { paper: first.paper, shade: first.paper.shade === null ? 'none' : 'in' };
    }
    const shade = await shadeKept(first.versionId, drawn, signal);
    stillAsked(signal);
    const second = await ask(false);
    if (second.answer === 'made') return { paper: second.paper, shade: 'in' };
    // Pictures that came late may be kept by now: the paper itself says whether it has the page.
    const third = await ask(true);
    if (third.answer === 'made') {
      return { paper: third.paper, shade: third.paper.shade === null ? shade : 'in' };
    }
    throw new Error('The report was asked for without its page of the shade, and none came.');
  };

  const make = async (signal: AbortSignal): Promise<Shown> => {
    const { counted, ...of } = await designCountedNow({ now, queue, latest });
    stillAsked(signal);
    const [drawn, figures] = [latest.current?.present, now.figures()];
    const { energy } = counted;
    if (drawn === undefined || figures === null || energy === null) throw new PaperMovedOnError();
    const body = { ...of, counted: { ...counted, energy }, ...figures };
    return paperOf(body, drawn, signal).catch(async (error: unknown) => {
      // The next press is for the design as it is saved now.
      if (error instanceof DesignMovedOnError) await input.readAgain();
      throw error;
    });
  };

  const take = async (
    ask: EnergyPaperAsk,
    hands: PaperTaker | null,
    signal: AbortSignal,
    refused: () => void,
  ): Promise<Out> => {
    const made = shown !== null && ask.use !== 'look' ? shown : await make(signal);
    stillAsked(signal);
    setShown(made);
    if (ask.use === 'look' || hands === null) return IDLE;
    const { paper } = made;
    const pdf = await fileOnceMade((asked) => energyPaper.pdf(designId, paper.id, asked), signal);
    stillAsked(signal);
    const go = await hands.take(pdf, signal, refused);
    return go === null ? IDLE : { kind: 'made', ask, go };
  };

  const moves = useStableMoves<EnergyPaperScreen['moves']>({
    take: (ask, hands) => {
      const before = outOf(PLACE);
      const waits = before.kind === 'made' && before.ask.use === ask.use;
      void press(PLACE, ask, (signal, refused) =>
        waits ? before.go().then(() => IDLE) : take(ask, hands, signal, refused),
      );
    },
    again: () => {
      const ask = { use: 'look' } as const;
      void press(PLACE, ask, (signal, refused) => take(ask, null, signal, refused));
    },
    close,
  });
  return {
    make,
    screen: useSameFields<EnergyPaperScreen>({ shown, out: outOf(PLACE), moves }),
    back: () => {
      if (shown === null) return false;
      close();
      return true;
    },
  };
}
