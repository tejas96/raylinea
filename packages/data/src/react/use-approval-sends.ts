'use client';
import {
  type DesignSignKind,
  type History,
  historyAfter,
  historyMadeIn,
  objectPlacesAfter,
  papersOfSign,
  placesAligned,
  type RoofFacts,
  SIGN_TICK_TEXT_MAX,
  SIGN_TICKS_MAX,
  type StudioDocument,
  withRiders,
} from '@raylinea/domain';
import { useAction } from './action';
import type { StageSaid } from './after-build-view';
import type { ApprovalMoves } from './approval-view';
import { useRepositories } from './context';
import { type CountedOnNow, designCountedNow } from './design-counted-now';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue, StudioSaveState } from './studio-save-queue';
import { type SignSent, signTroubleOf, useDesignSigns } from './use-design-signs';

/** The kept drawing as the studio opens it, with the BOM and the losses of today: what a person said of them was not signed. */
function drawnAgain(
  history: History<StudioDocument>,
  drawing: StudioDocument,
  facts: RoofFacts,
): History<StudioDocument> {
  const aligned = withRiders(drawing, placesAligned(drawing));
  const { bom: _bom, energy: _energy, ...drawn } = objectPlacesAfter(drawing, aligned, facts);
  const { bom, energy } = history.present;
  const next: StudioDocument = {
    ...drawn,
    ...(bom === undefined ? {} : { bom }),
    ...(energy === undefined ? {} : { energy }),
  };
  return historyMadeIn(historyAfter(history, next), 'result');
}

/** What a person sends of a sign, and the way back to the drawing that was signed. */
export function useApprovalSends(input: {
  readonly designId: string;
  readonly me: string;
  readonly on: boolean;
  readonly saving: StudioSaveState;
  readonly queue: Pick<StudioSaveQueue, 'savedVersion' | 'isPast'>;
  readonly readAgain: () => Promise<unknown>;
  readonly now: CountedOnNow;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly facts: RoofFacts;
  /** Writes a drawing as it is: nothing asks about it again. */
  readonly write: (next: History<StudioDocument>) => void;
  readonly onSent: (sent: SignSent) => void;
  /** What the papers say they are for, as it is on the screen; `null`: it is not read. */
  readonly stage: Pick<StageSaid, 'line'> | null;
}) {
  const { designId, me, on, saving, queue, readAgain, latest, onSent, stage } = input;
  const { designSign } = useRepositories();
  const now = useStableMoves(input.now);
  const signs = useDesignSigns({ designId, me, on, saving, queue, readAgain, onSent });
  const lookedAt = async (kind: DesignSignKind) => {
    const seen = signs.last?.signs[kind].line?.id ?? null;
    const counted = await designCountedNow({ now, queue, latest });
    return { ...counted, seen };
  };
  const goBack = useAction(async (version: number) => {
    const drawing = await designSign.versionDrawing(designId, version);
    const history = latest.current;
    if (history !== null) input.write(drawnAgain(history, drawing.document, input.facts));
  });
  const { forget } = useStableMoves({
    forget: () => {
      signs.moves.forget();
      goBack.clear();
    },
  });
  const sending =
    signs.sending.kind !== 'idle' || (!goBack.pending && goBack.failure === null)
      ? signs.sending
      : goBack.pending
        ? ({ kind: 'sending' } as const)
        : ({ kind: 'failed', why: signTroubleOf(goBack.failure) } as const);
  return {
    ...{ unread: signs.unread, now: signs.now, last: signs.last, sending },
    readAgain: signs.moves.readAgain,
    sign: (
      kind: DesignSignKind,
      { paperFileId, ...signer }: Parameters<ApprovalMoves['sign']>[0],
      ticks: Parameters<ApprovalMoves['sign']>[1],
    ) =>
      signs.moves.send(kind, async () => ({
        ...{ decision: 'approved', kind, signer, paperFileId, ticks: [...ticks] },
        shown: [...papersOfSign(kind)],
        ...(stage === null ? {} : { stage: stage.line }),
        ...(await lookedAt(kind)),
      })),
    sendBack: (
      kind: DesignSignKind,
      { point, ...back }: Parameters<ApprovalMoves['sendBack']>[0],
    ) =>
      signs.moves.send(kind, async () => ({
        ...{ decision: 'returned', kind, ...back },
        // A line of a big site names more than a note keeps.
        point: point && {
          title: point.title.slice(0, SIGN_TICK_TEXT_MAX),
          step: point.step,
          things: point.things.slice(0, SIGN_TICKS_MAX),
        },
        ...(await lookedAt(kind)),
      })),
    takeBack: (kind: DesignSignKind, signId: string) =>
      signs.moves.send(kind, async () => ({ decision: 'taken_back', kind, signId })),
    ask: (to: string, note: string | null) =>
      signs.moves.ask({ to, note, seen: signs.last?.ask?.at ?? null }),
    toVersion: (version: number) => {
      signs.moves.forget();
      void goBack.run(version);
    },
    forget,
  };
}
