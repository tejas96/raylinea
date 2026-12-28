'use client';
import type { EnergyStartWire } from '@raylinea/contracts';
import { type EnergyHand, mapRead, type Read } from '@raylinea/domain';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { billingRefused } from './action';
import { useRepositories } from './context';
import type { EnergyEvery } from './energy-view';
import { useRead } from './read';
import type { SideSaving } from './studio-save-queue';
import { useTenantId } from './use-tenant-id';

type Losses = EnergyStartWire['losses'];
const NONE: Losses = {};

const sameLosses = (one: Losses, other: Losses) =>
  Object.keys({ ...one, ...other }).every((name) => one[name] === other[name]);

/** A change on its way, or one that was not saved: it stands as the person wants it. */
interface Wanted {
  readonly losses: Losses;
  readonly failed: boolean;
}

/** How what the company gives stands against a design's own; `null`: neither has any. */
function standsOf(own: Losses, given: Losses): EnergyEvery['stands'] | null {
  const some = Object.keys(given).length > 0;
  if (sameLosses(own, given)) return some ? 'these' : null;
  return some ? 'others' : 'none';
}

/**
 * The losses that a company gives every new design. Ticked, they are this design's, all of them; one more
 * change here is not theirs until a person ticks again.
 */
export function useEnergyStart(
  open: boolean,
  hand: EnergyHand | undefined,
): {
  readonly every: Read<EnergyEvery> | null;
  readonly saving: SideSaving;
  readonly again: () => void;
} {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.studio.energyStart(tenantId),
    queryFn: ({ signal }) => repositories.energy.start(signal),
    enabled: open && tenantId !== '',
    staleTime: 0,
  });
  const read = useRead(query);
  const [wanted, setWanted] = useState<Wanted | null>(null);
  /** One after the other: of two presses the last one stands, whichever answer comes first. */
  const last = useRef<Promise<unknown>>(Promise.resolve());
  const send = useCallback(
    async (losses: Losses) => {
      const sent: Wanted = { losses, failed: false };
      setWanted(sent);
      const answer = last.current.then(() =>
        repositories.energy.setStart({ losses }).then(
          () => null,
          (failure: unknown) => failure,
        ),
      );
      last.current = answer;
      const error = await answer;
      if (error === null) {
        const queryKey = queryKeys.studio.energyStart(tenantId);
        await client.cancelQueries({ queryKey });
        client.setQueryData<EnergyStartWire>(queryKey, { losses });
      }
      const over = error === null || billingRefused(error);
      setWanted((was) => (was !== sent ? was : over ? null : { losses, failed: true }));
    },
    [repositories, client, tenantId],
  );
  const again = useCallback(() => {
    if (wanted?.failed) void send(wanted.losses);
  }, [wanted, send]);
  const own = hand?.losses ?? NONE;
  const every = useMemo((): Read<EnergyEvery> | null => {
    const stood: Read<Losses> =
      wanted === null
        ? mapRead(read, ({ losses }) => losses)
        : { kind: 'ready', value: wanted.losses };
    const stands = stood.kind === 'ready' ? standsOf(own, stood.value) : 'none';
    // With nothing said, here or there, the tick changes nothing; one just made stands until it is saved.
    if (stands === null && wanted === null) return null;
    return mapRead(stood, () => ({
      ...{ stands: stands ?? 'these', failed: wanted?.failed ?? false, again },
      set: (on) => void send(on ? { ...own } : NONE),
    }));
  }, [own, wanted, read, send, again]);
  return {
    ...{ every: open ? every : null, again },
    saving: wanted === null ? 'saved' : wanted.failed ? 'failed' : 'saving',
  };
}
