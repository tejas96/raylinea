'use client';
import {
  kindIsOld,
  kindsRenewed,
  type PanelKind,
  type PanelNow,
  type StudioDocument,
} from '@raylinea/domain';
import { useQueries } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { useRepositories } from './context';
import { panelOfferedOf } from './panel-kind-of';
import type { PanelsCommit } from './panels-commit';
import type { PanelsNews } from './panels-screen-view';
import { useTenantId } from './use-tenant-id';

/**
 * What the catalog says now of the design's own panels (`T-M05-004`, G16), read once as the step is taken
 * in hand: other numbers than the copy in the design, or a panel nobody sells any more. It is told once;
 * the design keeps its panel and its numbers until a person says yes.
 */
export function usePanelNews(input: {
  readonly kinds: readonly PanelKind[];
  readonly here: boolean;
  readonly editable: boolean;
  readonly commit: PanelsCommit;
}) {
  const { kinds, here, editable, commit } = input;
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const [seen, setSeen] = useState<string | null>(null);
  const items = useMemo(() => kinds.filter(({ item }) => item !== null), [kinds]);
  const reads = useQueries({
    queries: items.map(({ item }) => ({
      queryKey: queryKeys.catalog.items(tenantId, { mode: 'studio-own', item }),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        repositories.catalog.item(item as string, signal),
      enabled: here && editable && tenantId !== '',
      // A panel the company has no more is an answer too: asking again changes nothing.
      retry: false,
    })),
    combine: (all) => all.map(({ data }) => data ?? null),
  });
  const found = useMemo(() => {
    const now = new Map<string, PanelNow>();
    const old: PanelKind[] = [];
    const ended: PanelKind[] = [];
    items.forEach((kind, i) => {
      const read = reads[i] ?? null;
      const offered = read === null ? null : panelOfferedOf(read);
      if (read === null || offered === null) return;
      if (read.archived || offered.stock === 'discontinued') ended.push(kind);
      else if (kindIsOld(kind, offered)) {
        now.set(kind.id, offered);
        old.push(kind);
      }
    });
    return { now, old, ended };
  }, [items, reads]);
  const told = found.old[0] ?? found.ended[0];
  const what = found.old.length > 0 ? ('numbers' as const) : ('ended' as const);
  const key = told === undefined ? null : `${what}:${told.id}`;
  const news: PanelsNews | null =
    told === undefined || key === seen ? null : { what, brand: told.brand, watt: told.spec.watt };
  return {
    news,
    moves: {
      newsSeen: () => setSeen(key),
      useNews: () => {
        commit((at: StudioDocument, rules) => kindsRenewed(at, found.now, rules));
      },
    },
  };
}
