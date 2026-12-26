'use client';
import type { FormatPack } from '@raylinea/domain';
import { useCallback, useMemo } from 'react';
import type { KeptFor } from './kept-change';
import { editingOf, useSaveRetries, useStudioDocument } from './studio-document-state';
import { useDesignScreen } from './use-design-screen';
import { useEditTurn } from './use-edit-turn';

/**
 * One opening of a design in the studio: the design read, its document and the queue that saves it,
 * the turn to edit it, and whether the reader may change it now.
 */
export function useStudioOpening(designId: string, formats: FormatPack, keeper: KeptFor) {
  const { read } = useDesignScreen(designId);
  const ready = read.kind === 'ready';
  const opened = ready ? read.value : null;
  const canEdit = opened?.canEdit === true;
  const opening = useStudioDocument(designId, ready, formats, keeper);
  const { documentQuery, history, saving, queue } = opening;
  const { refetch } = documentQuery;
  const readAgain = useCallback(() => refetch({ throwOnError: true }), [refetch]);
  const { turn, page } = useEditTurn(canEdit, designId, queue, readAgain);
  useSaveRetries(queue, saving);
  const hasHistory = history !== null;
  const editing = useMemo(
    () => editingOf(ready ? canEdit : null, saving, turn, hasHistory),
    [ready, canEdit, saving, turn, hasHistory],
  );
  const editable = editing.kind === 'editor' && saving.kind !== 'saved-first';
  return { read, ready, opened, opening, page, editing, editable };
}
