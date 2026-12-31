'use client';
import type { DrawingsPaper, PaperFile } from '@raylinea/contracts';
import {
  type DesignSignKind,
  type DrawingReader,
  type History,
  type StudioDocument,
  VIEWS_SHEET,
} from '@raylinea/domain';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { DrawingsNotSignedError } from '../studio/drawings-paper-repository';
import type { ApprovalScreen } from './approval-view';
import { fileOnceMade, stillAsked } from './bom-paper-waits';
import type { PaperTaker } from './bom-papers-view';
import { useRepositories } from './context';
import { type CountedOnNow, designCountedNow } from './design-counted-now';
import {
  type DrawingsPaperMade,
  drawingsPaperOf,
  ViewsNotKeptError,
  type ViewsOnTheirWay,
} from './drawing-views-kept';
import { isSameAsk } from './drawings-press';
import type {
  DrawingsFile,
  DrawingsPaperAsk,
  DrawingsPaperScreen,
  DrawingsPrintAsk,
  ViewsLeftOut,
} from './drawings-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';
import type { useDrawings } from './use-drawings';
import { PaperMovedOnError, type PaperPressed, usePaperPresses } from './use-paper-presses';

const IDLE = { kind: 'idle' } as const;
const NONE: readonly DesignSignKind[] = [];

/** The signs that the server missed, and the signs as this device knew them then. */
interface Refused {
  readonly missing: readonly DesignSignKind[];
  readonly signed: ApprovalScreen['signed'];
}

/** The place of a sheet in the paper's set, from 1: by its number, as the set of the screen may be older. */
function placeOf(
  { paper: { sheets }, viewsLeftOut }: DrawingsPaperMade,
  { code, part }: Extract<DrawingsFile, { use: 'png' }>['sheet'],
): number {
  const at = sheets.findIndex((sheet) => sheet.code === code && sheet.part === part);
  if (at >= 0) return at + 1;
  if (code !== VIEWS_SHEET || viewsLeftOut === null) throw new PaperMovedOnError();
  throw viewsLeftOut === 'failed'
    ? new Error('The 3D views were not kept.')
    : new ViewsNotKeptError(viewsLeftOut);
}

/**
 * A design's drawings on paper: the server draws them from the design as it is saved and keeps them; the paper is
 * looked at, saved and sent, and so are the CAD file of all of them and the picture of one.
 */
export function useDrawingsPaper(input: {
  readonly designId: string;
  /** The window it is asked in stands open. */
  readonly open: boolean;
  /** Who the page that prints them is at; `null`: it is closed. */
  readonly reader: DrawingReader | null;
  /** With it, the red faults of Wiring, without its warnings; `null`: nobody has counted them. */
  readonly now: CountedOnNow & { readonly wiringFaults: () => number | null };
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
  /** The signs as this device knows them, and the way to read them again: the server may know of one less. */
  readonly signed: ApprovalScreen['signed'];
  readonly signsAgain: () => void;
  readonly shotsOf: ReturnType<typeof useDrawings>['shotsOf'];
}): {
  readonly screen: DrawingsPaperScreen;
  /** The paper on the screen closes; `false` with none there. */
  readonly back: () => boolean;
} {
  const { designId, open, reader, latest, queue, readAgain, signed } = input;
  const { drawingsPaper, file } = useRepositories();
  const papers = usePaperPresses<'paper', DrawingsPrintAsk>();
  const files = usePaperPresses<'file', DrawingsFile>();
  const [shown, setShown] = useState<DrawingsPaper | null>(null);
  const [viewsLeftOut, setLeftOut] = useState<ViewsLeftOut | null>(null);
  const [unpictured, setUnpictured] = useState<DrawingsFile | null>(null);
  const [refused, setRefused] = useState<Refused | null>(null);
  const onTheirWay = useRef<ViewsOnTheirWay>(new Map()).current;
  // Signs that are read since say themselves what is missing, and the refusal of before them is told no more.
  const refusal = refused?.signed === signed ? refused : null;
  const last = papers.outOf('paper');
  const isOver = last.kind === 'failed' && last.why === 'not_signed' && refusal === null;
  const { leave } = papers;
  const { leave: leaveFile } = files;
  const close = useCallback(() => {
    leave('paper');
    setShown(null);
    setLeftOut(null);
    setRefused(null);
  }, [leave]);
  // With its window closed nobody waits for a paper, nor for a file.
  useEffect(() => (open ? close : undefined), [open, close]);
  useEffect(() => {
    if (!open) return;
    return () => {
      leaveFile('file');
      setUnpictured(null);
    };
  }, [open, leaveFile]);
  // Nor for the paper of a reader that is no longer picked.
  useEffect(() => (reader === null ? undefined : close), [reader, close]);
  // A press goes on after it waited for the saves: what the design counts may be another by then.
  const now = useStableMoves(input.now);

  const make = async (forWhom: DrawingReader, signal: AbortSignal): Promise<DrawingsPaperMade> => {
    const counted = await designCountedNow({ now, queue, latest });
    stillAsked(signal);
    // What it counts has no year for two reasons, and a cover says which.
    const yearUnknown = now.year().kind === 'unknown' || undefined;
    const wiringFaults = now.wiringFaults() ?? undefined;
    const asked = { ...counted, yearUnknown, wiringFaults, reader: forWhom };
    const drawn = latest.current?.present ?? null;
    const made = await drawingsPaperOf(
      { drawingsPaper, file, designId, onTheirWay },
      {
        asked,
        panelled: (drawn?.panels?.rows.length ?? 0) > 0,
        shots: () => (drawn === null ? Promise.resolve(null) : input.shotsOf(drawn, signal)),
      },
      signal,
    ).catch(async (error: unknown) => {
      // The next press is for the design, and for its signs, as they are saved now.
      if (error instanceof DesignMovedOnError) await readAgain();
      if (error instanceof DrawingsNotSignedError) {
        // One that was let go is of another reader, or of a window that closed.
        if (!signal.aborted) setRefused({ missing: error.missing, signed });
        input.signsAgain();
      }
      throw error;
    });
    // An api that does not know readers makes the whole set: a customer never gets that one.
    if ((made.paper.reader ?? 'all') !== forWhom)
      throw new Error('the drawings are not of this reader');
    return made;
  };

  /** The paper that a press for a reader is of: the one in sight, else a new one, and then it is told what that one lacks. */
  const paperFor = async (forWhom: DrawingReader, signal: AbortSignal): Promise<DrawingsPaper> => {
    if (shown !== null) return shown;
    setLeftOut(null);
    const made = await make(forWhom, signal);
    stillAsked(signal);
    setLeftOut(made.viewsLeftOut);
    return made.paper;
  };

  /** The file of a press; the CAD file and the picture are of the whole set, whichever paper was looked at. */
  const fileOf = async (
    ask: DrawingsPaperAsk,
    signal: AbortSignal,
  ): Promise<(asked: AbortSignal) => Promise<PaperFile | null>> => {
    if (ask.use === 'dxf' || ask.use === 'png') {
      setUnpictured(null);
      const made = await make('all', signal);
      stillAsked(signal);
      const { id, sheets } = made.paper;
      if (ask.use === 'dxf') return (asked) => drawingsPaper.dxf(designId, id, asked);
      const at = placeOf(made, ask.sheet);
      if (ask.sheet.pictures !== undefined && sheets[at - 1]?.pictures === undefined)
        setUnpictured(ask);
      return (asked) => drawingsPaper.sheetPng(designId, id, at, asked);
    }
    const { id } = await paperFor(ask.reader, signal);
    return (asked) => drawingsPaper.pdf(designId, id, asked);
  };

  /** One press, from the paper to the hands that take its file. */
  const work =
    <Ask extends DrawingsPaperAsk>(before: PaperPressed<Ask>, ask: Ask, hands: PaperTaker) =>
    async (signal: AbortSignal, refused: () => void): Promise<PaperPressed<Ask>> => {
      if (before.kind === 'made' && isSameAsk(before.ask, ask)) {
        await before.go();
        return IDLE;
      }
      if (ask.use === 'look') {
        setShown(await paperFor(ask.reader, signal));
        return IDLE;
      }
      const read = await fileOf(ask, signal);
      stillAsked(signal);
      const made = await fileOnceMade(read, signal);
      stillAsked(signal);
      const go = await hands.take(made, signal, refused);
      return go === null ? IDLE : { kind: 'made', ask, go };
    };

  /** The paper in sight made anew, in its place. */
  const again = (forWhom: DrawingReader) =>
    void papers.press('paper', { use: 'look', reader: forWhom }, async (signal) => {
      const made = await make(forWhom, signal);
      stillAsked(signal);
      setShown(made.paper);
      setLeftOut(made.viewsLeftOut);
      return IDLE;
    });

  const moves = useStableMoves<DrawingsPaperScreen['moves']>({
    take: (ask, hands) => {
      // One in sight that did not come anew is asked for once more: a look at it would only show what is there.
      if (ask.use === 'look' && shown !== null) {
        again(ask.reader);
        return;
      }
      if (ask.use === 'dxf' || ask.use === 'png') {
        void files.press('file', ask, work(files.outOf('file'), ask, hands));
        return;
      }
      void papers.press('paper', ask, work(papers.outOf('paper'), ask, hands));
    },
    again,
    close,
  });
  return {
    screen: useSameFields<DrawingsPaperScreen>({
      ...{ shown, viewsLeftOut, unpictured, missing: refusal?.missing ?? NONE },
      ...{ out: isOver ? IDLE : last, file: files.outOf('file') },
      moves,
    }),
    back: () => {
      if (shown === null) return false;
      close();
      return true;
    },
  };
}
