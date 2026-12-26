'use client';
import type { DesignDetail } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import { type UseQueryResult, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { queryKeys } from '../cache/keys';
import { isGone } from '../errors/errors';
import { useRepositories } from './context';
import { useRecordRead } from './read';
import { useTenantId } from './use-tenant-id';

/** The design read — never empty — or `unavailable` where nothing is there for this reader (`isGone`). */
export type DesignRead =
  | Exclude<Read<DesignDetail>, { readonly kind: 'empty' }>
  | { readonly kind: 'unavailable' };

/** The lead a design leads back to; `null` for a reader who opens the design and not its lead. */
export const leadToOpen = ({
  leadId,
  mayOpenLead = true,
}: Pick<DesignDetail['subject'], 'leadId' | 'mayOpenLead'>): string | null =>
  mayOpenLead ? leadId : null;

export interface DesignScreen {
  readonly read: DesignRead;
}

/**
 * One design's own page, the web's and the phone's alike: the design, the site it
 * is for and who it is for. The studio's steps are read here as each is built.
 */
export function useDesignScreen(designId: string): DesignScreen {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const query = useQuery({
    queryKey: queryKeys.studio.design(tenantId, designId),
    queryFn: ({ signal }) => repositories.studio.design(designId, signal),
    enabled: tenantId !== '',
  });
  /* Gone wins over a design already shown: a lead moved away leaves nothing this reader may see. */
  const gone = isGone(query.error);
  const record = useRecordRead(query);
  return useMemo<DesignScreen>(
    () => ({ read: gone ? { kind: 'unavailable' } : record }),
    [gone, record],
  );
}

/**
 * The design as the studio opens it: ready once its drawing is read too (`drawn`), for the step a person
 * comes back to is known only from it. A design with no place yet has nothing to draw on, and waits for none.
 */
export function useDrawnRead(
  read: DesignRead,
  drawing: UseQueryResult<unknown>,
  drawn: boolean,
): DesignRead {
  const record = useRecordRead(drawing);
  const waits = read.kind === 'ready' && read.value.site.pin !== null && !drawn;
  const gone = isGone(drawing.error);
  return useMemo<DesignRead>(() => {
    if (!waits) return read;
    if (gone) return { kind: 'unavailable' };
    return record.kind === 'failed' ? record : { kind: 'loading' };
  }, [waits, gone, read, record]);
}
