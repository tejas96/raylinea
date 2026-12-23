'use client';
import type { ResolvedCatalogItemWire } from '@raylinea/contracts';
import type { CatalogRowAct } from '@raylinea/domain';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import type { Repositories } from '../data-layer';
import { ApiError } from '../errors/errors';
import { useAction } from './action';
import { useRepositories } from './context';
import { useSession } from './use-session';

type Item = ResolvedCatalogItemWire;

/** What a row act was: the failed line names it, and *Retry* sends it again. */
/** A row's act in place: `packages/domain`'s vocabulary. */
export type CatalogAct = CatalogRowAct;

/** A row whose write is out, or came back failed with nothing changed. */
export type CatalogRowState =
  | { readonly state: 'saving'; readonly act: CatalogAct }
  | { readonly state: 'failed'; readonly act: CatalogAct; retry(): void; dismiss(): void };

/**
 * The price editor's save, as the person sets it: an amount and a tax, each cleared by `null`. An
 * amount left `undefined` is unchanged and writes no ledger entry.
 */
export interface CatalogPrice {
  readonly amount: string | null | undefined;
  /** A platform item's override tax; an own SKU carries none. */
  readonly taxPct?: string | null;
  /** A platform item's picker switches, saved with its price as one override. */
  readonly hidden?: boolean;
  readonly preferred?: boolean;
}

export type CatalogSaveOutcome = 'saved' | 'refused' | 'failed';

/** One row's write as it is sent, and sent again by *Retry*. */
interface RowWrite {
  readonly item: Item;
  readonly act: CatalogAct;
  readonly write: () => Promise<unknown>;
  readonly landed: () => void;
}

/** What the screen tells the person once a write lands. */
export type CatalogActNote =
  | { readonly kind: 'archived'; readonly item: Item; undo(): void }
  | { readonly kind: 'restored'; readonly item: Item }
  | { readonly kind: 'undo-failed'; readonly item: Item };

export interface CatalogActs {
  readonly rows: Readonly<Record<string, CatalogRowState>>;
  togglePreferred(item: Item): void;
  toggleHidden(item: Item): void;
  savePrice(item: Item, price: CatalogPrice): Promise<CatalogSaveOutcome>;
  /** The drafts still naming an own SKU, read before *Archive* asks. */
  draftsNaming(item: Item): Promise<number>;
  archive(item: Item): void;
  restore(item: Item): void;
}

/**
 * Catalog settings' row acts: each write is sent once per tap, a row
 * shows it is working, a failure keeps the old value and offers *Retry* in place, and every
 * success refreshes the catalog's prefix — prices, layers, counts and the next release move
 * together. A toggle flips from the value last asked for, never the one a control hands back.
 */
export function useCatalogActs(onNote: (note: CatalogActNote) => void): CatalogActs {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const tenantId = useSession().user?.tenant?.id ?? '';
  const [rows, setRows] = useState<Record<string, CatalogRowState>>({});
  const asked = useRef(new Map<string, boolean>());

  const settleRow = useCallback((id: string) => {
    setRows(({ [id]: _settled, ...rest }) => rest);
  }, []);

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.catalog.all(tenantId) }),
    [queryClient, tenantId],
  );

  /* One write per row at a time: a second tap on a row whose write is out sends nothing. */
  const rowWrite = useAction(
    async (ask: RowWrite) => {
      setRows((now) => ({ ...now, [ask.item.id]: { state: 'saving', act: ask.act } }));
      await ask.write();
      settleRow(ask.item.id);
      await refresh();
      ask.landed();
    },
    {
      key: (ask) => ask.item.id,
      onFailed: (_error, ask) =>
        setRows((now) => ({
          ...now,
          [ask.item.id]: {
            state: 'failed',
            act: ask.act,
            retry: () => void rowWrite.run(ask),
            dismiss: () => settleRow(ask.item.id),
          },
        })),
    },
  );
  const send = (
    item: Item,
    act: CatalogAct,
    write: () => Promise<unknown>,
    landed: () => void = () => undefined,
  ): Promise<boolean> =>
    rowWrite.run({ item, act, write, landed }).then((answer) => answer.kind === 'done');

  const flip = (item: Item, field: 'preferred' | 'hidden') => {
    const key = `${field}:${item.id}`;
    const next = !(asked.current.get(key) ?? item[field]);
    asked.current.set(key, next);
    const write =
      item.source === 'own_item'
        ? () =>
            repositories.catalog.saveItem(item.id, {
              brand: item.brand,
              model: item.model,
              spec: item.spec,
              certifications: item.certifications,
              preferred: next,
            })
        : () => repositories.catalog.saveOverride(item.id, { [field]: next });
    void send(item, field, write).then((landed) => {
      if (!landed) asked.current.delete(key);
    });
  };

  return {
    rows,
    togglePreferred: (item) => flip(item, 'preferred'),
    toggleHidden: (item) => {
      if (item.source === 'platform_item') flip(item, 'hidden');
    },
    async savePrice(item, price) {
      try {
        await writePrice(repositories, item, price);
        await refresh();
        return 'saved';
      } catch (error) {
        return error instanceof ApiError && error.status === 422 ? 'refused' : 'failed';
      }
    },
    draftsNaming: async (item) => (await repositories.catalog.item(item.id)).openDraftCount,
    archive(item) {
      const undo = () =>
        void repositories.catalog
          .unarchive(item.id)
          .then(refresh)
          .catch(() => onNote({ kind: 'undo-failed', item }));
      void send(
        item,
        'archive',
        () => repositories.catalog.archive(item.id),
        () => onNote({ kind: 'archived', item, undo }),
      );
    },
    restore(item) {
      void send(
        item,
        'restore',
        () => repositories.catalog.unarchive(item.id),
        () => onNote({ kind: 'restored', item }),
      );
    },
  };
}

/** An own SKU's price is a dated entry; a platform item's lives on its override. */
async function writePrice(repositories: Repositories, item: Item, price: CatalogPrice) {
  if (item.source === 'own_item') {
    if (price.amount !== undefined) {
      await repositories.catalog.recordRate(item.id, { amount: price.amount });
    }
    return;
  }
  await repositories.catalog.saveOverride(item.id, {
    ...(typeof price.amount === 'string' ? { rate: { amount: price.amount } } : {}),
    ...(price.taxPct === undefined ? {} : { taxPct: price.taxPct }),
    ...(price.hidden === undefined ? {} : { hidden: price.hidden }),
    ...(price.preferred === undefined ? {} : { preferred: price.preferred }),
  });
  /* An override's rate is never null: a cleared price is a dated absence in its ledger. */
  if (price.amount === null && item.rate) {
    await repositories.catalog.recordRate(item.id, { amount: null });
  }
}
