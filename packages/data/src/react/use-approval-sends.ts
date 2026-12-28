'use client';
import type { DesignCount } from '@raylinea/contracts';
import {
  type DesignSignKind,
  type History,
  historyAfter,
  historyMadeIn,
  objectPlacesAfter,
  placesAligned,
  type RoofFacts,
  SIGN_TICK_TEXT_MAX,
  SIGN_TICKS_MAX,
  type SiteSeen,
  type StudioDocument,
  withRiders,
} from '@raylinea/domain';
import { DesignMovedOnError } from '../studio/bom-paper-repository';
import { useAction } from './action';
import type { ApprovalMoves } from './approval-view';
import { yearWorkedOut } from './bom-paper-waits';
import { useRepositories } from './context';
import { useStableMoves } from './stable-moves';
import type { StudioSaveQueue, StudioSaveState } from './studio-save-queue';
import { type SignSent, signTroubleOf, UnsavedError, useDesignSigns } from './use-design-signs';

/** What a sign is written on, read as the press goes out: a change may still be on its way. */
export interface SignedOnNow {
  /** `null` while it is counted. */
  readonly count: () => DesignCount | null;
  /** The site it is counted for; `null` while the design is read. */
  readonly site: () => SiteSeen | null;
  /** What the design makes in a year is still worked out. */
  readonly yearComing: () => boolean;
}

const NEVER_LEFT = new AbortController().signal;

/** The kept drawing as the studio opens it, with the BOM of today: what a person typed there was not signed. */
function drawnAgain(
  history: History<StudioDocument>,
  drawing: StudioDocument,
  facts: RoofFacts,
): History<StudioDocument> {
  const aligned = withRiders(drawing, placesAligned(drawing));
  const { bom: _then, ...drawn } = objectPlacesAfter(drawing, aligned, facts);
  const { bom } = history.present;
  const next: StudioDocument = bom === undefined ? drawn : { ...drawn, bom };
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
  readonly now: SignedOnNow;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly facts: RoofFacts;
  /** Writes a drawing as it is: nothing asks about it again. */
  readonly write: (next: History<StudioDocument>) => void;
  readonly onSent: (sent: SignSent) => void;
}) {
  const { designId, me, on, saving, queue, readAgain, latest, onSent } = input;
  const { designSign } = useRepositories();
  const now = useStableMoves(input.now);
  const signs = useDesignSigns({ designId, me, on, saving, queue, readAgain, onSent });
  const lookedAt = async (kind: DesignSignKind) => {
    const seen = signs.last?.signs[kind].line?.id ?? null;
    const [drawing, site] = [latest.current?.present, now.site()];
    await yearWorkedOut(() => now.yearComing() || now.count() === null, NEVER_LEFT);
    const version = await queue.savedVersion();
    if (version === null) throw new UnsavedError();
    // An Undo while it was on its way: the design saved now is not the one that was looked at.
    if (latest.current?.present !== drawing) {
      throw new DesignMovedOnError('The design changed while the sign was on its way.', 'CONFLICT');
    }
    const counted = now.count();
    if (counted === null || site === null) throw new Error('The design is not counted yet.');
    return { version, site, counted, seen };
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
