'use client';
import { type ObjectGroup, type ObjectListed, objectGroupsMatching } from '@raylinea/domain';
import { useMemo, useState } from 'react';

/**
 * The Objects list's search (owner pick 2026-12-07): what is typed, and the kinds it
 * finds in. `say` reads a thing as the screen names it — its name and its place in the reader's
 * language — so a search finds what the person sees. It starts empty each time the list opens.
 */
export function useObjectsListSearch(
  groups: readonly ObjectGroup[],
  say: (thing: ObjectListed) => string,
) {
  const [search, setSearch] = useState('');
  const shown = useMemo(() => objectGroupsMatching(groups, search, say), [groups, search, say]);
  return { search, setSearch, shown, searching: search.trim() !== '' };
}
