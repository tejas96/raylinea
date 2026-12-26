'use client';
import type { BomPaper, PaperFile } from '@raylinea/contracts';
import {
  type History,
  onPaperOf,
  PAPER_READERS,
  type ShownBom,
  type StudioDocument,
} from '@raylinea/domain';
import { boughtOf } from '@raylinea/domain/studio-kernel';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RequestCancelledError, RequestTimeoutError } from '../errors/errors';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import type {
  BomPaperFrom,
  BomPaperMoves,
  BomPapers,
  PaperAsk,
  PaperChoice,
  PaperHands,
  PaperOut,
  PaperTrouble,
} from './bom-papers-view';
import type { BomRateQueue } from './bom-rate-queue';
import { useRepositories } from './context';
import { readFailureOf } from './read';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';
import { MADE_FILE_LOOK_MS, MADE_FILE_LOOKS } from './use-made-file';

class UnsavedError extends Error {}
class LateError extends Error {}
/** The list is another by now, or is being counted again. */
class ListMovedOnError extends Error {}

function troubleOf(error: unknown): PaperTrouble {
  if (error instanceof UnsavedError) return 'unsaved';
  if (error instanceof LateError) return 'late';
  if (error instanceof DesignMovedOnError || error instanceof ListMovedOnError) return 'moved_on';
  return readFailureOf(error) === 'no_connection' ? 'offline' : 'failed';
}

/** What a paper is of. One with no rate on it is the same paper, whatever a rate becomes. */
interface Stands {
  readonly design: StudioDocument | null;
  readonly round: number | null;
}
const isStill = (of: Stands, now: Stands): boolean =>
  of.design === now.design && of.round === now.round;

/** Where a press stands, with what only the next one needs. */
type Out =
  | Exclude<PaperOut, { kind: 'made' }>
  | (Extract<PaperOut, { kind: 'made' }> & {
      readonly of: Stands;
      readonly go: () => Promise<void>;
    });
type Place = 'card' | 'foot';

const IDLE: Out = { kind: 'idle' };
const placeOf = ({ use }: PaperAsk): Place => (use === 'excel' ? 'foot' : 'card');

interface Press {
  readonly left: AbortController;
  going: boolean;
}

/**
 * One press at a time in each place. A place that is left lets go of its press: nothing of it comes later, and
 * the place takes the next press at once. One that ended may still turn out to have given no file (`refused`).
 */
function usePresses() {
  const [out, setOut] = useState<Readonly<Record<Place, Out>>>({ card: IDLE, foot: IDLE });
  const last = useRef<Partial<Record<Place, Press>>>({});
  const say = useCallback(
    (place: Place, to: Out) => setOut((was) => ({ ...was, [place]: to })),
    [],
  );
  const press = async (
    ask: PaperAsk,
    work: (signal: AbortSignal, refused: () => void) => Promise<Out>,
  ) => {
    const place = placeOf(ask);
    if (last.current[place]?.going === true) return;
    const mine: Press = { left: new AbortController(), going: true };
    last.current[place] = mine;
    const end = (to: Out) => {
      if (last.current[place] !== mine) return;
      mine.going = false;
      say(place, to);
    };
    const failed = (why: PaperTrouble): Out => ({ kind: 'failed', ask, why });
    say(place, { kind: 'making', ask });
    end(
      await work(mine.left.signal, () => end(failed('failed'))).catch((error: unknown) =>
        failed(troubleOf(error)),
      ),
    );
  };
  const leave = useCallback(
    (place: Place) => {
      last.current[place]?.left.abort();
      delete last.current[place];
      say(place, IDLE);
    },
    [say],
  );
  return { out, press, leave };
}

/** Nothing more is done for a press that was let go. */
function stillAsked(signal: AbortSignal): void {
  if (signal.aborted) throw new RequestCancelledError();
}

function waited(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new RequestCancelledError());
    });
  });
}

/** The api holds an ask while the file is made, longer than the device waits for an answer: it is not there yet. */
function notYet(error: unknown): null {
  if (error instanceof RequestTimeoutError) return null;
  throw error;
}

/** Asked for until it is there: a PDF is printed some seconds after it is first asked for. */
async function fileOnceMade(
  read: (signal: AbortSignal) => Promise<PaperFile | null>,
  signal: AbortSignal,
): Promise<PaperFile> {
  const wait = new AbortController();
  const end = () => wait.abort();
  const timer = setTimeout(end, MADE_FILE_LOOK_MS * MADE_FILE_LOOKS);
  signal.addEventListener('abort', end);
  try {
    for (;;) {
      const file = await read(wait.signal).catch(notYet);
      if (file !== null) return file;
      await waited(MADE_FILE_LOOK_MS, wait.signal);
    }
  } catch (error) {
    stillAsked(signal);
    throw wait.signal.aborted ? new LateError() : error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', end);
  }
}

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
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly rates: Pick<BomRateQueue, 'held' | 'settled'>;
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
}): {
  readonly papers: BomPapers;
  readonly moves: BomPaperMoves;
  /** The paper on the screen closes; `false` with none there. */
  readonly back: () => boolean;
} {
  const { designId, bom, open, choice, latest, rates } = input;
  const { bomPaper } = useRepositories();
  const { out, press, leave } = usePresses();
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

  const standsNow = ({ withRates }: PaperAsk): Stands => ({
    design: latest.current?.present ?? null,
    round: withRates ? rates.held().round : null,
  });
  // A press goes on after it waited for the saves: the list it was made on may be another by then.
  const now = useStableMoves({
    list: () => ({
      bom: input.counting ? null : input.listNow(),
      ...{ kw: input.kw, notes: input.notes },
    }),
  });

  const make = async (ask: PaperAsk, hands: PaperHands, signal: AbortSignal) => {
    if (ask.withRates) await rates.settled();
    const version = await input.queue.savedVersion();
    if (version === null) throw new UnsavedError();
    const of = standsNow(ask);
    const { bom: list, ...facts } = now.list();
    if (list === null) throw new ListMovedOnError();
    const { reader, size, withRates } = ask;
    const body = await hands.write({
      ...{ reader, size, withRates, ...facts, version },
      ...{ bom: list, bought: boughtOf(list) },
    });
    stillAsked(signal);
    try {
      return { paper: await bomPaper.make(designId, body), of };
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
    if (!isStill(of, standsNow(ask))) throw new ListMovedOnError();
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
    papers: useSameFields<BomPapers>({
      empty,
      shown: shown?.paper ?? null,
      card: out.card,
      foot: out.foot,
    }),
    moves: {
      takePaper: (ask, hands) => {
        const before = out[placeOf(ask)];
        const waits =
          before.kind === 'made' &&
          before.ask.use === ask.use &&
          isStill(before.of, standsNow(ask));
        void press(ask, (signal, refused) =>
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
