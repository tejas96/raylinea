'use client';
import type { BomItemsWire, BomItemWrite } from '@raylinea/contracts';
import { BOM_GROUPS, type BomOwn, mapRead, ownItemKeyOf } from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { aKey } from '../client/creation-key';
import { ApiError } from '../errors/errors';
import type { BomItems } from './bom-money-view';
import { useRepositories } from './context';
import { useRead } from './read';
import { type SideSaving, worstSaving } from './studio-save-queue';
import { useTenantId } from './use-tenant-id';

/** A change on its way, or one that was not saved: it stands as the person wants it. */
interface Wanted {
  readonly write: BomItemWrite;
  readonly failed: boolean;
}

/** The items new designs have by `ownItemKeyOf`, with each change that is not there yet. */
function everyOf(wire: BomItemsWire, wanted: ReadonlyMap<string, Wanted>): ReadonlySet<string> {
  const every = new Set(wire.every.map(ownItemKeyOf));
  for (const [key, { write }] of wanted) {
    if (write.every) every.add(key);
    else every.delete(key);
  }
  return every;
}

/** The list once such a change is saved. The id of a new one is the server's own, and nobody reads it here. */
function listAfter(wire: BomItemsWire, { item, every }: BomItemWrite): BomItemsWire {
  const key = ownItemKeyOf(item);
  const others = wire.every.filter((each) => ownItemKeyOf(each) !== key);
  return { ...wire, every: every ? [...others, { ...item, id: aKey() }] : others };
}

const usedOf = (used: BomItemsWire['used']): BomItems['used'] =>
  used.flatMap(({ name, unit, group: from }) => {
    const group = BOM_GROUPS.find((each) => each === from);
    return group === undefined ? [] : [{ name, unit, group }];
  });

/**
 * The company's own items: which every new design has, and the names its people typed before. No money is in
 * them, so whoever may change a design reads them.
 */
export function useBomItems(open: boolean): {
  readonly items: BomItems;
  readonly setEvery: (item: Omit<BomOwn, 'id'>, every: boolean) => void;
  /** Where the changes of what new designs have stand. */
  readonly saving: SideSaving;
} {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.studio.bomItems(tenantId),
    queryFn: ({ signal }) => repositories.bom.items(signal),
    enabled: open && tenantId !== '',
    staleTime: 0,
  });
  const read = useRead(query);
  const [wanted, setWanted] = useState<ReadonlyMap<string, Wanted>>(() => new Map());
  const [full, setFull] = useState(false);
  if (full && !open) setFull(false);
  /** One after the other: of two presses the last one stands, whichever answer comes first. */
  const last = useRef<Promise<unknown>>(Promise.resolve());
  const send = useCallback(
    async (write: BomItemWrite) => {
      const key = ownItemKeyOf(write.item);
      const sent = { write, failed: false };
      setWanted((was) => new Map(was).set(key, sent));
      setFull(false);
      const answer = last.current.then(() =>
        repositories.bom.setItem(write).then(
          () => null,
          (failure: unknown) => failure,
        ),
      );
      last.current = answer;
      const error = await answer;
      const refused = error instanceof ApiError && error.status === 422;
      if (error === null) {
        const queryKey = queryKeys.studio.bomItems(tenantId);
        await client.cancelQueries({ queryKey });
        // What is saved stands in the list at once, also where the next read of it fails.
        client.setQueryData<BomItemsWire>(queryKey, (was) => was && listAfter(was, write));
        void client.invalidateQueries({ queryKey });
      }
      if (refused) setFull(true);
      setWanted((was) => {
        if (was.get(key) !== sent) return was;
        const next = new Map(was);
        if (error === null || refused) next.delete(key);
        else next.set(key, { write, failed: true });
        return next;
      });
    },
    [repositories, client, tenantId],
  );
  const items = useMemo((): BomItems => {
    const failed = [...wanted.values()].filter((each) => each.failed);
    return {
      used: read.kind === 'ready' ? usedOf(read.value.used) : [],
      every: mapRead(read, (wire) => {
        const every = everyOf(wire, wanted);
        return (item) => every.has(ownItemKeyOf(item));
      }),
      trouble: failed.length > 0 ? 'failed' : full ? 'full' : null,
      again: () => {
        for (const { write } of failed) void send(write);
      },
    };
  }, [read, wanted, full, send]);
  return {
    items,
    setEvery: ({ off: _off, ...item }, every) => void send({ item, every }),
    saving: worstSaving([...wanted.values()].map(({ failed }) => (failed ? 'failed' : 'saving'))),
  };
}
