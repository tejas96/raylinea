'use client';
import type { BomPaper, DesignCount } from '@raylinea/contracts';
import {
  type History,
  onPaperOf,
  PAPER_READERS,
  type PaperReader,
  type ShownBom,
  type SiteSeen,
  type StudioDocument,
} from '@raylinea/domain';
import { boughtOf } from '@raylinea/domain/studio-kernel';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { fileOnceMade, settledFrom, stillAsked } from './bom-paper-waits';
import type {
  BomPaperFrom,
  BomPaperMoves,
  BomPapers,
  PaperAsk,
  PaperChoice,
  PaperHands,
  PaperOf,
} from './bom-papers-view';
import type { BomRateQueue } from './bom-rate-queue';
import { useRepositories } from './context';
import { UnsavedError } from './design-counted-now';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';
import { PaperMovedOnError, type PaperPressed, usePaperPresses } from './use-paper-presses';

/** What a paper is of. One with no rate on it is the same paper, whatever a rate becomes. */
interface Stands {
  readonly design: StudioDocument | null;
  readonly round: number | null;
}
const isStill = (of: Stands, now: Stands): boolean =>
  of.design === now.design && of.round === now.round;

/** What a file that waits for its press is of. */
interface Held {
  readonly of: Stands;
}
type Out = PaperPressed<PaperAsk, Held>;
type Place = 'card' | 'foot';

const IDLE: Out = { kind: 'idle' };
const placeOf = ({ use }: PaperAsk): Place => (use === 'excel' ? 'foot' : 'card');

/**
 * The BOM on paper: made by the server from the newest list there is, looked at, saved and sent. What is made is
 * handed on only while the list is still the one it is of.
 */
export function useBomPapers(input: {
  readonly designId: string;
  readonly kw: number;
  /** The list in sight; `null` before its count. */
  readonly bom: ShownBom | null;
  /** It is being counted again. */
  readonly counting: boolean;
  readonly open: boolean;
  /** What the open card asks for; `null`: it is closed. */
  readonly choice: PaperChoice | null;
  readonly notes: BomPaperFrom['notes'];
  /** The list with every change made up to now. */
  readonly listNow: () => ShownBom | null;
  /** What the design counts, before those changes; `null` before its count. */
  readonly count: () => DesignCount | null;
  /** The site it counts for. */
  readonly site: () => SiteSeen | null;
  /** What the design makes in a year is still worked out. */
  readonly yearComing: boolean;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly rates: Pick<BomRateQueue, 'held' | 'settled'>;
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): {
  readonly papers: BomPapers;
  readonly moves: BomPaperMoves;
  /** The readers that the list has nothing for, on the print page too; with no list counted, all of them. */
  readonly empty: ReadonlySet<PaperReader>;
  /** A paper of the list as it stands at the press, for a set that it goes with. */
  readonly make: (of: PaperOf, hands: PaperHands, signal: AbortSignal) => Promise<BomPaper>;
  /** The paper on the screen closes; `false` with none there. */
  readonly back: () => boolean;
} {
  const { designId, bom, open, choice, latest, rates } = input;
  const { bomPaper } = useRepositories();
  const { outOf, press, leave } = usePaperPresses<Place, PaperAsk, Held>();
  const [shown, setShown] = useState<{ readonly paper: BomPaper; readonly of: Stands } | null>(
    null,
  );
  const closePaper = useCallback(() => {
    leave('card');
    setShown(null);
  }, [leave]);
  // Another choice is another paper, and with its card closed nobody waits for one.
  useEffect(() => (choice === null ? undefined : closePaper), [choice, closePaper]);
  useEffect(() => (open ? () => leave('foot') : undefined), [open, leave]);

  const standsNow = ({ withRates }: PaperOf): Stands => ({
    design: latest.current?.present ?? null,
    round: withRates ? rates.held().round : null,
  });
  // A press goes on after it waited for the saves: the list it was made on may be another by then.
  const now = useStableMoves({
    list: () => ({
      bom: input.counting ? null : input.listNow(),
      ...{ kw: input.kw, notes: input.notes },
    }),
    ...{ count: input.count, site: input.site },
    yearComing: () => input.yearComing,
  });

  const make = async (ask: PaperOf, hands: PaperHands, signal: AbortSignal) => {
    if (ask.withRates) await rates.settled();
    await settledFrom(now.yearComing, signal);
    const version = await input.queue.savedVersion();
    if (version === null) throw new UnsavedError();
    const of = standsNow(ask);
    const { bom: list, ...facts } = now.list();
    const [counted, site] = [now.count(), now.site()];
    if (list === null || counted === null || site === null) throw new PaperMovedOnError();
    const { reader, size, withRates } = ask;
    const body = await hands.write({
      ...{ reader, size, withRates, ...facts, version },
      ...{ bom: list, bought: boughtOf(list) },
    });
    stillAsked(signal);
    try {
      return { paper: await bomPaper.make(designId, { ...body, counted, site }), of };
    } catch (error) {
      // The next press is for the design as it is saved now.
      if (error instanceof DesignMovedOnError) await input.readAgain();
      throw error;
    }
  };

  const take = async (
    ask: PaperAsk,
    hands: PaperHands,
    signal: AbortSignal,
    refused: () => void,
  ): Promise<Out> => {
    // The paper in sight is the one that is saved, as long as the list is still the one it is of.
    const holds = shown !== null && isStill(shown.of, standsNow(ask));
    const made = holds ? shown : await make(ask, hands, signal);
    stillAsked(signal);
    if (ask.use === 'look' || shown !== null) setShown(made);
    if (ask.use === 'look') return IDLE;
    const { paper, of } = made;
    const read = ask.use === 'excel' ? bomPaper.excel : bomPaper.pdf;
    const file = await fileOnceMade((asked) => read(designId, paper.id, asked), signal);
    stillAsked(signal);
    if (!isStill(of, standsNow(ask))) throw new PaperMovedOnError();
    const go = await hands.take(file, signal, refused);
    return go === null ? IDLE : { kind: 'made', ask, of, go };
  };

  const empty = useMemo(() => {
    const lines = bom?.groups.flatMap((group) => group.lines) ?? [];
    return new Set(
      PAPER_READERS.filter((reader) => !lines.some((line) => onPaperOf(reader, line))),
    );
  }, [bom]);
  return {
    empty,
    make: async (of, hands, signal) => (await make(of, hands, signal)).paper,
    papers: useSameFields<BomPapers>({
      empty,
      shown: shown?.paper ?? null,
      card: outOf('card'),
      foot: outOf('foot'),
    }),
    moves: {
      takePaper: (ask, hands) => {
        const place = placeOf(ask);
        const before = outOf(place);
        const waits =
          before.kind === 'made' &&
          before.ask.use === ask.use &&
          isStill(before.of, standsNow(ask));
        void press(place, ask, (signal, refused) =>
          waits ? before.go().then(() => IDLE) : take(ask, hands, signal, refused),
        );
      },
      closePaper,
    },
    back: () => {
      if (shown === null) return false;
      closePaper();
      return true;
    },
  };
}
