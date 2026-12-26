'use client';
import type { EditTurnWire, MemberRef } from '@raylinea/contracts';
import {
  EDIT_TURN_RENEW_SECONDS,
  type FormatPack,
  type History,
  historyOf,
  objectPlacesAfter,
  placesAligned,
  roofFactsOf,
  type StudioDocument,
  straightDownShown,
  wiringRulesOf,
  withRiders,
} from '@raylinea/domain';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { DesignActRefusedError } from '../studio/studio-repository';
import { useRepositories } from './context';
import { wireDocument } from './studio-document-wire';
import { StudioSaveQueue, type StudioSaveState } from './studio-save-queue';
import { useSkyPicture } from './use-sky-picture';
import { useTenantId } from './use-tenant-id';

/**
 * Whether the reader may change the design now. `view-only` with an editor: another person holds
 * the turn. Without one: the reader may not edit designs, or the lead takes no more change.
 */
export type StudioEditing =
  | { readonly kind: 'opening' }
  | { readonly kind: 'editor' }
  | { readonly kind: 'view-only'; readonly editor: MemberRef | null };

/** A change that could not go is tried again this often while it waits. */
const RETRY_MS = 5_000;
/** A first ask for the turn to edit that had no answer is asked again after this. */
const FIRST_TURN_AGAIN_MS = 2_000;
const MS_PER_SECOND = 1_000;

export type Turn =
  | { readonly kind: 'unknown' }
  | { readonly kind: 'closed' }
  | { readonly kind: 'mine' }
  | { readonly kind: 'theirs'; readonly editor: MemberRef };

/** Whether the reader may change the design now, and if not, whose turn it is. */
export function editingOf(
  canEdit: boolean | null,
  saving: StudioSaveState,
  turn: Turn,
  opened: boolean,
): StudioEditing {
  if (canEdit === null) return { kind: 'opening' };
  const shut = saving.kind === 'closed' || saving.kind === 'refused' || turn.kind === 'closed';
  if (!canEdit || shut) return { kind: 'view-only', editor: null };
  if (saving.kind === 'turn-held') return { kind: 'view-only', editor: saving.editor };
  if (turn.kind === 'theirs') return { kind: 'view-only', editor: turn.editor };
  if (turn.kind === 'unknown' || !opened) return { kind: 'opening' };
  return { kind: 'editor' };
}

/**
 * The turn to edit: taken on opening, renewed while open, given back on leaving. While another person
 * holds it, each renewal reads the design again, so the reader sees their changes; a turn that comes
 * free reads it as its last editor left it.
 */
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

export function useEditTurn(
  canEdit: boolean,
  designId: string,
  queue: StudioSaveQueue,
  readAgain: () => unknown,
): Turn {
  const repositories = useRepositories();
  const [turn, setTurn] = useState<Turn>({ kind: 'unknown' });
  useEffect(() => {
    if (!canEdit) return;
    let live = true;
    let held: Turn['kind'] = 'unknown';
    let again: ReturnType<typeof setTimeout> | undefined;
    const take = async () => {
      const next = await turnTaken(() => repositories.studio.takeEditTurn(designId));
      if (!live) return;
      // No answer to the first ask: asked again soon, not at the next renewal, so the studio does
      // not stay opening.
      if (next === null) {
        if (held === 'unknown') again = setTimeout(() => void take(), FIRST_TURN_AGAIN_MS);
        return;
      }
      // A turn that comes free reads the design as its last editor left it; while another person
      // holds it, each renewal reads it again, so the reader sees each change.
      if (held === 'theirs') void readAgain();
      held = next.kind;
      setTurn(next);
    };
    void take();
    const renew = setInterval(() => void take(), EDIT_TURN_RENEW_SECONDS * MS_PER_SECOND);
    return () => {
      live = false;
      clearInterval(renew);
      clearTimeout(again);
      // A save still out or waiting keeps the turn: it is handed back once its last try lands, or
      // does not — nothing tries again once the studio is closed.
      void queue
        .lastTry()
        .then(() => repositories.studio.giveEditTurn(designId))
        .catch(() => undefined);
    };
  }, [canEdit, repositories, designId, queue, readAgain]);
  return turn;
}

/** A change that waits goes when the connection returns, and is tried again while it waits. */
export function useSaveRetries(queue: StudioSaveQueue, saving: StudioSaveState): void {
  useEffect(() => onlineManager.subscribe((online) => online && void queue.flush()), [queue]);
  useEffect(() => {
    if (saving.kind !== 'offline' && saving.kind !== 'failed') return;
    const again = setTimeout(() => void queue.flush(), RETRY_MS);
    return () => clearTimeout(again);
  }, [saving, queue]);
}

/**
 * The design's document as the studio holds it: read once for the opening, its history of every
 * change since, and the one queue that saves each change. The sky picture is read beside it,
 * fetched for this opening and dropped with it — never kept.
 */
export function useStudioDocument(designId: string, ready: boolean, formats: FormatPack) {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const designKey = queryKeys.studio.design(tenantId, designId);
  const documentQuery = useQuery({
    queryKey: [...designKey, 'document'],
    queryFn: ({ signal }) => repositories.studio.document(designId, signal),
    enabled: tenantId !== '' && ready,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
  const [history, setHistoryShown] = useState<History<StudioDocument> | null>(null);
  const savedStraight = history !== null && straightDownShown(history.present);
  const sky = useSkyPicture(designId, ready, designKey, tenantId, savedStraight);

  // What a move reads at the moment it runs. It changes only with the history shown, in the one
  // setter below, never while rendering: a render thrown away leaves it as the screen shows it.
  const latest = useRef(history);
  const setHistory = useCallback((next: History<StudioDocument>) => {
    latest.current = next;
    setHistoryShown(next);
  }, []);
  const [saving, setSaving] = useState<StudioSaveState>({ kind: 'saved' });
  const queue = useMemo(
    () =>
      new StudioSaveQueue({
        send: (baseVersion, document, opening) =>
          repositories.studio.saveDocument(designId, {
            baseVersion,
            document: wireDocument(document),
            opening,
          }),
        online: () => onlineManager.isOnline(),
        changed: setSaving,
      }),
    [repositories, designId],
  );

  // A document read — the first, or the one "Open theirs" asks for — starts the history and the queue.
  const { data: stored } = documentQuery;
  // The roof facts the studio reads its roofs' heights with, and a read is placed with: read when it
  // lands, never a reason to read it again.
  const facts = useMemo(() => roofFactsOf(formats), [formats]);
  const wiringRules = useMemo(() => wiringRulesOf(formats), [formats]);
  const factsNow = useRef(facts);
  useInsertionEffect(() => {
    factsNow.current = facts;
  }, [facts]);
  useEffect(() => {
    if (stored === undefined) return;
    // A design whose roofs are put back on the picture it shows takes what stands on them along,
    // and each thing on the ground to its place there.
    const read = stored.document;
    const aligned = withRiders(read, placesAligned(read));
    setHistory(historyOf(objectPlacesAfter(read, aligned, factsNow.current)));
    queue.start(stored.version);
  }, [stored, queue, setHistory]);
  return { documentQuery, ...sky, history, latest, setHistory, saving, queue, facts, wiringRules };
}
