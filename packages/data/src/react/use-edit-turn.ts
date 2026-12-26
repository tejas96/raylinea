'use client';
import type { EditTurnWire, MemberRef } from '@raylinea/contracts';
import { EDIT_TURN_ASK_SECONDS, EDIT_TURN_RENEW_SECONDS } from '@raylinea/domain';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DesignActRefusedError } from '../studio/studio-repository';
import { useRepositories } from './context';
import type { StudioSaveQueue } from './studio-save-queue';

/** A first ask for the turn to edit that had no answer is asked again after this. */
const FIRST_TURN_AGAIN_MS = 2_000;
const MS_PER_SECOND = 1_000;
/** While another person holds the turn, the design is read again at one ask in this many. */
const READ_EVERY = EDIT_TURN_RENEW_SECONDS / EDIT_TURN_ASK_SECONDS;

export type Turn =
  | { readonly kind: 'unknown' }
  | { readonly kind: 'closed' }
  | { readonly kind: 'mine' }
  | { readonly kind: 'theirs'; readonly editor: MemberRef };

/** The browser puts the page away for good or for later, and brings it back. */
export interface PageMoves {
  /** The page goes: its turn is given back, for nothing of it runs on. A change not saved yet keeps it. */
  pageGone(): void;
  /** The same page comes back as it was left: it takes its turn again, and reads what others did. */
  pageBack(): void;
}

/**
 * Whose turn it is after one ask: the reader's, another person's, or no one's on a closed lead,
 * which opens the studio view-only. `null` when no answer came: the turn stays as it was, and the
 * next renewal asks again.
 */
async function turnTaken(ask: () => Promise<EditTurnWire>): Promise<Turn | null> {
  try {
    const answer = await ask();
    return answer === null || answer.mine
      ? { kind: 'mine' }
      : { kind: 'theirs', editor: answer.editor };
  } catch (error) {
    return error instanceof DesignActRefusedError ? { kind: 'closed' } : null;
  }
}

/** The turn kept from opening to leaving: `take` runs on its own clock until `stop`. */
function turnKept(input: {
  readonly take: () => Promise<Turn | null>;
  readonly give: () => Promise<void>;
  /** A change still waits to be saved, or is on its way. */
  readonly unsaved: () => boolean;
  /** Reads the design again; whether the read landed. */
  readonly readAgain: () => Promise<boolean>;
  readonly shown: (turn: Turn) => void;
}): PageMoves & { readonly start: () => void; readonly stop: () => void } {
  let live = true;
  /** The page was put away with its turn given back: others may have changed the design since. */
  let away = false;
  let held: Turn['kind'] = 'unknown';
  let asks = 0;
  let again: ReturnType<typeof setTimeout> | undefined;
  /** The one read a free turn waits for: a renewal joins it, for a second read would start it over. */
  let reading: Promise<boolean> | null = null;
  const nextIn = (ms: number) => {
    clearTimeout(again);
    again = setTimeout(() => void take(), ms);
  };
  /**
   * A turn that comes free reads the design as its last editor left it, before a change is made on it; while
   * another person holds it the design is read again too, so the reader sees each change. `false`: a turn
   * is free and the design could not be read, so nothing may be drawn on it yet.
   */
  const readFor = async (next: Turn): Promise<boolean> => {
    asks += 1;
    if (held !== 'theirs' && !away) return true;
    if (next.kind !== 'theirs') {
      reading ??= input.readAgain().finally(() => {
        reading = null;
      });
      return reading;
    }
    if (asks % READ_EVERY === 0) void input.readAgain();
    return true;
  };
  const took = async (next: Turn) => {
    // Asked often while another person holds it, so a turn they gave back is soon the reader's.
    if (next.kind === 'theirs') nextIn(EDIT_TURN_ASK_SECONDS * MS_PER_SECOND);
    const read = await readFor(next);
    if (!live) return;
    if (!read) {
      nextIn(FIRST_TURN_AGAIN_MS);
      return;
    }
    away = false;
    held = next.kind;
    input.shown(next);
  };
  const take = async () => {
    // Counted from the ask, not its answer: a slow line never lets the turn run out.
    nextIn(EDIT_TURN_RENEW_SECONDS * MS_PER_SECOND);
    const next = await input.take();
    if (!live) return;
    if (next !== null) await took(next);
    // No answer to the first ask: asked again soon, not at the next renewal, so the studio does not
    // stay opening.
    else if (held === 'unknown') nextIn(FIRST_TURN_AGAIN_MS);
  };
  return {
    start: () => void take(),
    stop: () => {
      live = false;
      clearTimeout(again);
    },
    pageGone: () => {
      clearTimeout(again);
      // A change that waits keeps the turn, as it does when the studio closes: it goes when the page is back.
      if (held !== 'mine' || input.unsaved()) return;
      away = true;
      held = 'unknown';
      // Nothing is drawn on the page until it has its turn again, and the design as others left it.
      input.shown({ kind: 'unknown' });
      void input.give().catch(() => undefined);
    },
    pageBack: () => void take(),
  };
}

/**
 * The turn to edit: taken on opening, renewed while open, given back on leaving and as the page itself goes.
 */
export function useEditTurn(
  canEdit: boolean,
  designId: string,
  queue: StudioSaveQueue,
  /** Reads the design again; it throws where the read did not land. */
  readAgain: () => Promise<unknown>,
): { readonly turn: Turn; readonly page: PageMoves } {
  const repositories = useRepositories();
  const [turn, setTurn] = useState<Turn>({ kind: 'unknown' });
  const kept = useRef<PageMoves | null>(null);
  useEffect(() => {
    if (!canEdit) return;
    const give = () => repositories.studio.giveEditTurn(designId);
    const keeper = turnKept({
      take: () => turnTaken(() => repositories.studio.takeEditTurn(designId)),
      give,
      unsaved: () => queue.unsaved,
      readAgain: () =>
        readAgain().then(
          () => true,
          () => false,
        ),
      shown: setTurn,
    });
    kept.current = keeper;
    keeper.start();
    return () => {
      kept.current = null;
      keeper.stop();
      // A save still out or waiting keeps the turn: it is handed back once its last try lands, or
      // does not — nothing tries again once the studio is closed.
      void queue
        .lastTry()
        .then(give)
        .catch(() => undefined);
    };
  }, [canEdit, repositories, designId, queue, readAgain]);
  const page = useMemo<PageMoves>(
    () => ({
      pageGone: () => kept.current?.pageGone(),
      pageBack: () => kept.current?.pageBack(),
    }),
    [],
  );
  return { turn, page };
}

/**
 * The turn given back by the app around the studio's page as it closes that page: a page taken down with its
 * web view may run nothing of its own. One that is not the person's own stays as it is.
 */
export function useTurnGivenBack(designId: string): void {
  const repositories = useRepositories();
  useEffect(
    () => () => void repositories.studio.giveEditTurn(designId).catch(() => undefined),
    [repositories, designId],
  );
}
