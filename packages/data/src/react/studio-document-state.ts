'use client';
import type { DesignDocumentWire, MemberRef } from '@raylinea/contracts';
import {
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
import { onlineManager, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { useDataLayer } from './context';
import { changeHolder, type KeptFor } from './kept-change';
import { useStableMoves } from './stable-moves';
import { wireDocument } from './studio-document-wire';
import { StudioSaveQueue, type StudioSaveState } from './studio-save-queue';
import type { Turn } from './use-edit-turn';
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
  const isReadAgain = saving.kind === 'saved' && saving.readsAgain === true;
  if (turn.kind === 'unknown' || !opened || isReadAgain) return { kind: 'opening' };
  return { kind: 'editor' };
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
export function useStudioDocument(
  designId: string,
  ready: boolean,
  formats: FormatPack,
  keeper: KeptFor,
) {
  const { repositories, session, onTokenAsked } = useDataLayer();
  const tenantId = useTenantId();
  const designKey = queryKeys.studio.design(tenantId, designId);
  const documentQuery = useQuery({
    queryKey: [...designKey, 'document'],
    queryFn: ({ signal }) => repositories.studio.document(designId, signal),
    enabled: tenantId !== '' && ready,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
  const { data: stored, refetch } = documentQuery;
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
  const holder = useMemo(
    () =>
      // A person whose access was removed, or who left by *Sign out*, leaves nothing behind.
      changeHolder(keeper, designId, () => {
        const { user, lost, ended } = session.getSnapshot();
        return ended === null ? (user?.id ?? lost?.userId ?? null) : null;
      }),
    [keeper, designId, session],
  );
  const client = useQueryClient();
  const { reopen } = useStableMoves({
    /**
     * Opens the design as it is saved now, also where that is the one read before: nothing written in over it stays.
     * Asked past the query, which would wait for a connection: this one fails at once with none.
     */
    reopen: async () => {
      const now = await repositories.studio.document(designId);
      client.setQueryData([...designKey, 'document'], now);
      open(now);
    },
  });
  const queue = useMemo(() => {
    return new StudioSaveQueue({
      send: (baseVersion, document, opening) =>
        repositories.studio.saveDocument(designId, {
          baseVersion,
          document: wireDocument(document),
          opening,
        }),
      online: () => onlineManager.isOnline(),
      hold: (baseVersion, document, opening) =>
        holder.hold({ baseVersion, document: wireDocument(document), opening }),
      release: holder.release,
      changed: setSaving,
      readAgain: reopen,
    });
  }, [repositories, designId, holder, reopen]);
  useEffect(() => onTokenAsked(() => queue.holdUnsaved()), [onTokenAsked, queue]);

  /**
   * The design as it is saved now, its drawing and its site: a write was refused, as one of the two is another. A sign
   * that counted for the one before may count no more.
   */
  const readAgain = useCallback(async () => {
    const { design, signs } = queryKeys.studio;
    await Promise.all([
      refetch(),
      client.invalidateQueries({ queryKey: design(tenantId, designId), exact: true }),
      client.invalidateQueries({ queryKey: signs(tenantId, designId) }),
    ]);
  }, [refetch, client, tenantId, designId]);
  // The roof facts the studio reads its roofs' heights with, and a read is placed with: read when it
  // lands, never a reason to read it again.
  const facts = useMemo(() => roofFactsOf(formats), [formats]);
  const wiringRules = useMemo(() => wiringRulesOf(formats), [formats]);
  const factsNow = useRef(facts);
  useInsertionEffect(() => {
    factsNow.current = facts;
  }, [facts]);
  /** A document read — the first, or the one "Open theirs" asks for — starts the history and the queue. */
  const open = useCallback(
    ({ version, document }: DesignDocumentWire) => {
      // Read again, and nobody else changed it: the history and its Undo stand.
      if (latest.current !== null && queue.madeVersion(version)) return;
      // A design whose roofs are put back on the picture it shows takes what stands on them along,
      // and each thing on the ground to its place there.
      const aligned = withRiders(document, placesAligned(document));
      setHistory(historyOf(objectPlacesAfter(document, aligned, factsNow.current)));
      queue.start(version);
    },
    [queue, setHistory],
  );
  useEffect(() => {
    if (stored !== undefined) open(stored);
  }, [stored, open]);
  return {
    ...{ documentQuery, readAgain, ...sky, history, latest, setHistory, saving, queue, holder },
    ...{ facts, wiringRules },
  };
}
