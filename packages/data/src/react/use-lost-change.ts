'use client';
import type { DesignDocumentWire, MemberRef } from '@raylinea/contracts';
import {
  type History,
  historyAfter,
  historyMadeIn,
  type StepInHand,
  type StudioDocument,
} from '@raylinea/domain';
import { replaceEqualDeep } from '@tanstack/react-query';
import { type RefObject, useEffect, useMemo, useState } from 'react';
import { useDataLayer } from './context';
import { type ChangeHolder, type KeptChange, type KeptFor, keptChangeOf } from './kept-change';
import type { StudioEditing } from './studio-document-state';
import { useSession } from './use-session';

/** The last change of the opening before this one, which its lost login kept from being saved. */
export type LostChange = {
  /** Lets the change go. */
  readonly leave: () => void;
} & (
  | {
      readonly kind: 'ready';
      /** Makes the change again, as one step Undo takes back. */
      readonly use: () => void;
    }
  /** The design was drawn on since it opened: the change goes in only over the design as it was left. */
  | { readonly kind: 'drawn_over' }
  /** Someone saved the design since: the change was made on an older one, and has no way back in. */
  | { readonly kind: 'saved_since'; readonly by: MemberRef | null; readonly at: string }
  /** The change could not be held whole, or the design takes no more change: it is only told. */
  | { readonly kind: 'gone' }
);

/**
 * The change a lost login kept from being saved, offered to the person who made it once they are back
 * in the design. It is never written by itself: the person uses it, or leaves it. While another person
 * edits it waits, for the design may change under it.
 */
export function useLostChange(facts: {
  designId: string;
  keeper: KeptFor;
  /** This opening's own hold on the device: a change of its own may stand over the one offered. */
  holder: ChangeHolder;
  stored: DesignDocumentWire | undefined;
  history: History<StudioDocument> | null;
  latest: RefObject<History<StudioDocument> | null>;
  editing: StudioEditing;
  /** The step the change is made in, which Undo names it by. */
  madeIn: StepInHand;
  /** Shown and saved as it is. */
  write: (next: History<StudioDocument>) => void;
}): LostChange | null {
  const { designId, keeper, holder, stored, history, latest, editing, madeIn, write } = facts;
  const { user } = useSession();
  const who = user?.id ?? null;
  const kept = useMemo(
    () => (who === null ? null : keptChangeOf(keeper.read(who), designId)),
    [keeper, who, designId],
  );
  const [answered, setAnswered] = useState<KeptChange | null>(null);
  const untouched = history !== null && history.past.length === 0;
  const waits =
    editing.kind === 'opening' || (editing.kind === 'view-only' && editing.editor !== null);
  const shut = editing.kind === 'view-only';
  return useMemo(() => {
    if (who === null || kept === null || kept === answered || waits || stored === undefined) {
      return null;
    }
    const leave = () => {
      holder.answered(who);
      setAnswered(kept);
    };
    const { save } = kept;
    if (save === null || shut) return { kind: 'gone', leave };
    if (stored.version !== save.baseVersion && stored.savedAt !== null) {
      return { kind: 'saved_since', by: stored.savedBy, at: stored.savedAt, leave };
    }
    if (!untouched) return { kind: 'drawn_over', leave };
    const use = () => {
      const now = latest.current;
      if (now === null) return;
      // Every part the change left alone stays the very same, so Undo names the change by what it did.
      const next: StudioDocument = replaceEqualDeep(now.present, save.document);
      // Written as it is: everything in it already went to its place when the change was made.
      write(historyMadeIn(historyAfter(now, next), madeIn));
      leave();
    };
    return { kind: 'ready', use, leave };
  }, [who, kept, answered, waits, shut, stored, untouched, holder, latest, madeIn, write]);
}

/**
 * Something typed beside the design is not saved as the login ends, or as a page on a lent login asks whether it
 * still stands: its person is told once they are back.
 */
export function useToldIfLost(holder: ChangeHolder, unsent: boolean): void {
  const { session, onTokenAsked } = useDataLayer();
  useEffect(() => {
    if (!unsent) {
      holder.untell();
      return;
    }
    const noMoreAsked = onTokenAsked(holder.tell);
    const noMoreLost = session.subscribe(() => {
      if (session.getSnapshot().lost !== null) holder.tell();
    });
    return () => {
      noMoreAsked();
      noMoreLost();
    };
  }, [holder, unsent, session, onTokenAsked]);
}
