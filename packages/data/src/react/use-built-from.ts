'use client';
import type { VersionDrawing } from '@raylinea/contracts';
import type { SetAsk } from '@raylinea/domain/studio-kernel';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import type { StageSaid } from './after-build-view';
import { useRepositories } from './context';
import { missingOf } from './read';
import type { AskOfVersion } from './use-drawing-ask';
import { useTenantId } from './use-tenant-id';

/** Worked out at the first ask, and kept: a large design takes seconds. */
function once<T>(make: () => T): () => T {
  let made: { readonly value: T } | null = null;
  return () => {
    made ??= { value: make() };
    return made.value;
  };
}

/** For a set that is not as built. */
const NOT_BUILT = () => null;

/**
 * What the drawings as built are told against: the version that the crew built from, drawn for the market of now, and
 * what a person wrote.
 */
export function useBuiltFrom(
  designId: string,
  said: StageSaid | null,
  {
    isOpen,
    askOf,
  }: {
    readonly isOpen: boolean;
    /** What the drawings of another version are made of; `null` until the place is known. */
    readonly askOf: AskOfVersion | null;
  },
): {
  /** `null`: it is still read, or could not be. */
  readonly built: (() => SetAsk['built']) | null;
  readonly coming: boolean;
  /** It could not be read, or the device is offline: reads it again. `null`: it did not fail. */
  readonly retry: (() => void) | null;
} {
  const { designSign } = useRepositories();
  const tenantId = useTenantId();
  const asBuilt = isOpen && said?.stage === 'as_built' ? said : null;
  const from = asBuilt?.construction ?? null;
  const [version, day] = [from?.version ?? null, from?.at ?? null];
  const on = version !== null && tenantId !== '';
  const query = useQuery({
    queryKey: queryKeys.studio.versionDrawing(tenantId, designId, version ?? 0),
    queryFn: ({ signal }) => designSign.versionDrawing(designId, version ?? 0, signal),
    enabled: on,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const { data, refetch } = query;
  const kept: VersionDrawing | null = on ? (data ?? null) : null;
  const before = useMemo(
    () => (kept === null || askOf === null ? null : once(() => askOf(kept))),
    [kept, askOf],
  );
  const byHand = asBuilt?.changes ?? null;
  const built = useMemo((): (() => SetAsk['built']) | null => {
    if (byHand === null) return NOT_BUILT;
    if (version === null || day === null) return () => ({ before: null, byHand });
    return before && (() => ({ before: { since: { version, day }, ask: before() }, byHand }));
  }, [byHand, version, day, before]);
  const missing = on && kept === null ? missingOf(query) : null;
  const retry = useCallback(() => void refetch(), [refetch]);
  return {
    built,
    coming: missing === 'coming',
    retry: missing === null || missing === 'coming' ? null : retry,
  };
}
