'use client';
import {
  type DesignSignKind,
  type DrawingWords,
  type DrawnSet,
  drawingsFor,
  papersOfSign,
} from '@raylinea/domain';
import {
  type DrawingAsk,
  drawingsFramed,
  drawnSetOf,
  NOT_PICTURED,
  type SetAsk,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { StageSaid } from './after-build-view';
import type { SignsUnread } from './approval-view';
import type { SheetsShown } from './drawings-view';
import { useBuiltFrom } from './use-built-from';
import type { AskOfVersion } from './use-drawing-ask';

/** What the drawings are for, as far as it is read. */
export interface StageRead {
  readonly said: StageSaid | null;
  readonly unread: SignsUnread | null;
}

type Drawn = Omit<SetAsk, 'built'>;

const wholeSet = (signed: SetAsk['signed'], pictured: SetAsk['pictured']): Drawn => ({
  ...{ only: drawingsFor('all'), signed, pictured, connection: null },
});

/** A sign is of the drawings alone: no picture of the 3D is under it. */
const setOfSign = (kind: DesignSignKind): Drawn => ({
  ...{ only: papersOfSign(kind), signed: [], pictured: NOT_PICTURED, connection: null },
});

const NOT_BUILT = () => null;

/** What the drawings are for, and what they are told against as built. Where it could not be read, no sheet says it. */
function useStageShown(designId: string, { said, unread }: StageRead, on: BuiltOn) {
  const { built, coming, retry } = useBuiltFrom(designId, said, on);
  const lost = unread === 'coming' ? null : unread;
  const isLost = lost !== null || retry !== null;
  return {
    said: isLost ? null : (said?.onSheets ?? null),
    built: isLost ? NOT_BUILT : built,
    coming: coming || unread === 'coming',
    missing: lost ?? (retry && { retry }),
    again: retry,
  };
}

type BuiltOn = Parameters<typeof useBuiltFrom>[2];

/** The sheets of the open window, ready to be worked out: all of them, or those that a sign covers. */
export function useDrawnSet(input: {
  readonly designId: string;
  readonly stage: StageRead;
  readonly isOpen: boolean;
  readonly ask: DrawingAsk | null;
  readonly askOf: AskOfVersion | null;
  /** The sign that is written; `null`: every sheet. */
  readonly kind: DesignSignKind | null;
  readonly signed: SetAsk['signed'];
  readonly signedComing: boolean;
  readonly pictured: SetAsk['pictured'];
}): {
  /** The sheets with what changed on the site; `null` until all that they say is known. */
  readonly tell: ((words: DrawingWords) => DrawnSet) | null;
  readonly draw: SheetsShown['draw'];
  readonly stage: ReturnType<typeof useStageShown>;
} {
  const { designId, isOpen, ask, askOf, kind, signed, signedComing, pictured } = input;
  const stage = useStageShown(designId, input.stage, { isOpen, askOf });
  const { built } = stage;
  const waits = signedComing || stage.coming;
  const tell = useMemo((): ((words: DrawingWords) => DrawnSet) | null => {
    if (ask === null || built === null || waits) return null;
    const set = kind === null ? wholeSet(signed, pictured) : setOfSign(kind);
    return (words) => drawnSetOf(ask, words, { ...set, built: built() });
  }, [ask, built, waits, kind, signed, pictured]);
  const draw = useMemo(
    (): SheetsShown['draw'] =>
      tell && ((head, words) => drawingsFramed(tell(words).pages, head, words)),
    [tell],
  );
  return { tell, draw, stage };
}
