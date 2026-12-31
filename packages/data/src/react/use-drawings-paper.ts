'use client';
import type { DrawingsPaper, PaperFile } from '@raylinea/contracts';
import {
  type ConnectionNumbers,
  type DrawingCode,
  type DrawingReader,
  drawingsFor,
  type History,
  type StudioDocument,
  VIEWS_SHEET,
} from '@raylinea/domain';
import { useEffect, useRef, useState } from 'react';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { fileOnceMade, stillAsked } from './bom-paper-waits';
import type { PaperTaker } from './bom-papers-view';
import { useRepositories } from './context';
import { designCountedNow, type PaperToldNow, toldBeside } from './design-counted-now';
import {
  type DrawingsPaperMade,
  drawingsPaperOf,
  ViewsNotKeptError,
  type ViewsOnTheirWay,
} from './drawing-views-kept';
import { isSameFile } from './drawings-press';
import type { DrawingsFile, DrawingsFilesScreen } from './drawings-view';
import { useSameFields } from './same-data';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue } from './studio-save-queue';
import type { useDrawings } from './use-drawings';
import { PaperMovedOnError, type PaperPressed, usePaperPresses } from './use-paper-presses';

const IDLE = { kind: 'idle' } as const;
const PLACE = 'file';

/** Which drawings a paper is asked for with, and for whom. */
export interface DrawingsOf {
  readonly reader: DrawingReader;
  readonly drawings: readonly DrawingCode[];
  /** For a power company alone. */
  readonly connection: ConnectionNumbers | null;
}
/** The whole set, whichever papers a person picked: the CAD file and the pictures are of it. */
const WHOLE: DrawingsOf = { reader: 'all', drawings: drawingsFor('all'), connection: null };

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
 * A design's drawings on paper: the server draws them from the design as it is saved and keeps them. The CAD file of
 * all of them, the picture of one, and the design's files for other programs leave from here; the paper itself leaves
 * with the others of its set.
 */
export function useDrawingsPaper(input: {
  readonly designId: string;
  /** The window they are asked in stands open. */
  readonly open: boolean;
  readonly now: PaperToldNow;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly queue: Pick<StudioSaveQueue, 'savedVersion'>;
  /** The design is read again: it was saved elsewhere. */
  readonly readAgain: () => Promise<unknown>;
  readonly shotsOf: ReturnType<typeof useDrawings>['shotsOf'];
}): {
  readonly screen: DrawingsFilesScreen;
  /** A paper of the design as it stands at the press. */
  readonly make: (of: DrawingsOf, signal: AbortSignal) => Promise<DrawingsPaperMade>;
} {
  const { designId, open, latest, queue, readAgain } = input;
  const { drawingsPaper, designPrograms, file } = useRepositories();
  const { outOf, press, leave } = usePaperPresses<typeof PLACE, DrawingsFile>();
  const [unpictured, setUnpictured] = useState<DrawingsFile | null>(null);
  const [version, setVersion] = useState<number | null>(null);
  const onTheirWay = useRef<ViewsOnTheirWay>(new Map()).current;
  // With its window closed nobody waits for a file.
  useEffect(() => {
    if (!open) return;
    return () => {
      leave(PLACE);
      setUnpictured(null);
      setVersion(null);
    };
  }, [open, leave]);
  // A press goes on after it waited for the saves: what the design counts may be another by then.
  const now = useStableMoves(input.now);

  /** The next press is for the design as it is saved now. */
  const movedOn = async (error: unknown): Promise<never> => {
    if (error instanceof DesignMovedOnError) await readAgain();
    throw error;
  };

  const make = async (
    { reader, drawings, connection }: DrawingsOf,
    signal: AbortSignal,
  ): Promise<DrawingsPaperMade> => {
    const counted = await designCountedNow({ now, queue, latest });
    stillAsked(signal);
    const drawn = latest.current?.present ?? null;
    const made = await drawingsPaperOf(
      { drawingsPaper, file, designId, onTheirWay },
      {
        asked: {
          ...{ ...counted, ...toldBeside(now), reader, drawings: [...drawings] },
          connection: connection ?? undefined,
        },
        panelled: (drawn?.panels?.rows.length ?? 0) > 0,
        shots: () => (drawn === null ? Promise.resolve(null) : input.shotsOf(drawn, signal)),
      },
      signal,
    ).catch(movedOn);
    // An api that does not know readers makes the whole set: a customer never gets that one.
    if ((made.paper.reader ?? 'all') !== reader)
      throw new Error('the drawings are not of this reader');
    return made;
  };

  const fileOf = async (
    ask: DrawingsFile,
    signal: AbortSignal,
  ): Promise<{
    readonly version: number | null;
    readonly read: (asked: AbortSignal) => Promise<PaperFile | null>;
  }> => {
    setUnpictured(null);
    const made = await make(WHOLE, signal);
    stillAsked(signal);
    const { id, sheets }: DrawingsPaper = made.paper;
    const version = made.paper.version ?? null;
    if (ask.use === 'dxf')
      return { version, read: (asked) => drawingsPaper.dxf(designId, id, asked) };
    if (ask.use !== 'png')
      return {
        version,
        read: (asked) => designPrograms.file(designId, id, ask.use, asked).catch(movedOn),
      };
    const at = placeOf(made, ask.sheet);
    if (ask.sheet.pictures !== undefined && sheets[at - 1]?.pictures === undefined)
      setUnpictured(ask);
    return { version, read: (asked) => drawingsPaper.sheetPng(designId, id, at, asked) };
  };

  const take = async (
    ask: DrawingsFile,
    hands: PaperTaker,
    signal: AbortSignal,
    refused: () => void,
  ): Promise<PaperPressed<DrawingsFile>> => {
    const { version: of, read } = await fileOf(ask, signal);
    stillAsked(signal);
    const made = await fileOnceMade(read, signal);
    stillAsked(signal);
    setVersion(of);
    const go = await hands.take(made, signal, refused);
    return go === null ? IDLE : { kind: 'made', ask, go };
  };

  const moves = useStableMoves<Pick<DrawingsFilesScreen, 'take'>>({
    take: (ask, hands) => {
      const before = outOf(PLACE);
      const waits = before.kind === 'made' && isSameFile(before.ask, ask);
      void press(PLACE, ask, (signal, refused) =>
        waits ? before.go().then(() => IDLE) : take(ask, hands, signal, refused),
      );
    },
  });
  return {
    screen: useSameFields<DrawingsFilesScreen>({
      ...{ unpictured, version, file: outOf(PLACE) },
      ...moves,
    }),
    make,
  };
}
