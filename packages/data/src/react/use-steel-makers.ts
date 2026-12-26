'use client';
import type { SteelFrameRow } from '@raylinea/contracts';
import {
  type OwnFrameTaken,
  type ReadKind,
  roofFrameOf,
  type SteelCable,
  type SteelFrame,
  type SteelInRoof,
  type SteelMarketFacts,
  steelFrameIdOf,
} from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { useAction } from './action';
import { useRepositories } from './context';
import { useRead } from './read';
import { useTenantId } from './use-tenant-id';

/**
 * The makers a company typed from their sheets: the cable frames and in-roof kits among
 * its own frames, which the Structure step alone offers; the app never sizes one itself. *Add a maker*
 * keeps a new table as the company's frame, for every design to take.
 */

/** A maker's table, as *Add a maker* sends it. */
export type MakerTyped =
  | { readonly ready: 'cable'; readonly cable: SteelCable }
  | { readonly ready: 'in_roof'; readonly inRoof: SteelInRoof };

export interface SteelMakers {
  readonly cable: SteelCable | null;
  readonly inRoof: SteelInRoof | null;
  /** The company's own frames as a design takes them; none while they are read or could not be. */
  readonly frames: readonly OwnFrameTaken[];
  /**
   * How the company's list of frames stands (`retry` asks again where it failed): a maker none typed
   * is said only once it is in.
   */
  readonly read: ReadKind;
  readonly retry: () => void;
  /**
   * The market's pack carries the rail a maker's frame stands on: without it a table can never be kept,
   * so *Add a maker* is not offered (never a send that fails each time).
   */
  readonly addable: boolean;
  /** Keeps a maker's table; `true` once the company keeps it. */
  readonly add: (typed: MakerTyped) => Promise<boolean>;
  /** A table is being sent: its button waits. */
  readonly adding: boolean;
  /** The last send failed: the sheet says so and keeps what was typed. */
  readonly failed: boolean;
}

const NO_RETRY = () => undefined;
const NO_FRAMES: readonly OwnFrameTaken[] = [];

/** A company frame as a design takes it. */
export const ownFrameOf = ({ id, name, frame, signed }: SteelFrameRow): OwnFrameTaken => ({
  ...{ id, name, frame },
  signed: signed !== null,
});

/** The first maker of a kind among the company's frames; `null` with none typed. */
function makerOf<Block>(
  rows: readonly SteelFrameRow[],
  pick: (row: SteelFrameRow) => Block | undefined,
) {
  for (const row of rows) {
    const block = pick(row);
    if (block !== undefined) return block;
  }
  return null;
}

/** Every page of the company's frames: a frame past the first page never vanishes. */
async function everyFrame(
  pageOf: (page: number) => Promise<{
    readonly items: readonly SteelFrameRow[];
    readonly totalCount: number;
  }>,
): Promise<readonly SteelFrameRow[]> {
  const items: SteelFrameRow[] = [];
  for (let page = 1; ; page++) {
    const read = await pageOf(page);
    items.push(...read.items);
    if (read.items.length === 0 || items.length >= read.totalCount) return items;
  }
}

/**
 * The company's own frames, read while `wanted`: one query for the makers on the card and the
 * frames' sheet, and how to read it again after a change.
 */
export function useCompanyFrames(wanted: boolean) {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const queryClient = useQueryClient();
  const queryKey = useMemo(
    () => [...queryKeys.studio.all(tenantId), 'steel-frames'] as const,
    [tenantId],
  );
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => everyFrame((page) => repositories.studio.steelFrames(page, signal)),
    enabled: tenantId !== '' && wanted,
  });
  const reread = useCallback(
    () => queryClient.invalidateQueries({ queryKey }),
    [queryClient, queryKey],
  );
  return { query, reread };
}

/** The frame a maker's table makes, for the company: a design gives its own copy an id of its own. */
function makerFrameOf(
  facts: SteelMarketFacts,
  ready: MakerTyped['ready'],
  typed: Partial<Pick<SteelFrame, 'cable' | 'inRoof'>> = {},
) {
  const id = steelFrameIdOf(1);
  return id === null ? null : roofFrameOf(ready, facts, id, typed);
}

export function useSteelMakers(wanted: boolean, facts: SteelMarketFacts): SteelMakers {
  const repositories = useRepositories();
  const { query, reread } = useCompanyFrames(wanted);
  const addable = useMemo(() => makerFrameOf(facts, 'cable') !== null, [facts]);
  const action = useAction(
    async (typed: MakerTyped) => {
      const made = makerFrameOf(facts, typed.ready, typed);
      // `addable` keeps the sheet from sending this: a pack with no rail section never gets here.
      if (made === null) throw new Error('The market pack has no rail section for this frame.');
      const { id: _id, ...frame } = made;
      const name = typed.ready === 'cable' ? typed.cable.maker : typed.inRoof.maker;
      return repositories.studio.addSteelFrame({ name, frame });
    },
    { onDone: () => reread() },
  );
  const rows = query.data;
  const makers = useMemo(
    () => ({
      cable: rows === undefined ? null : makerOf(rows, (row) => row.frame.cable),
      inRoof: rows === undefined ? null : makerOf(rows, (row) => row.frame.inRoof),
      frames: rows === undefined ? NO_FRAMES : rows.map(ownFrameOf),
    }),
    [rows],
  );
  const listed = useRead(query);
  const read = listed.kind;
  const retry = listed.kind === 'failed' ? listed.retry : NO_RETRY;
  const { run } = action;
  return useMemo(
    () => ({
      ...makers,
      read,
      retry,
      addable,
      add: async (typed: MakerTyped) => addable && (await run(typed)).kind === 'done',
      adding: action.pending,
      failed: action.failure !== null,
    }),
    [makers, read, retry, addable, run, action.pending, action.failure],
  );
}
