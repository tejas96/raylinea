'use client';
import { useLeadMap } from '@raylinea/data/react';
import { type MapPin, SignalMap, useLastReady } from '@raylinea/ui';
import { useMemo } from 'react';
import { useGo, useMapTiles } from '../../shared';
import { useT } from './words';

const ALL_OPEN = { view: 'open', filters: [], page: 1, limit: 1 } as const;

/** The open leads on the land, of all areas or of one: so a hole between two areas is seen. */
export function AreasMap({ areaId }: { readonly areaId: string | null }) {
  const t = useT();
  const go = useGo();
  const tiles = useMapTiles();
  const shown = useLastReady(
    useLeadMap({ ...ALL_OPEN, ...(areaId === null ? {} : { territoryId: areaId }) }),
  );
  const marks = useMemo(
    () =>
      (shown?.pins ?? []).map(
        ({ id, name, place, latitude, longitude, urgency, isApproximate }): MapPin => ({
          ...{ key: id, name, latitude, longitude, isApproximate, signal: urgency },
          about: place ?? undefined,
        }),
      ),
    [shown],
  );
  if (shown === null || shown.pins.length === 0) return null;
  return (
    <SignalMap
      label={t('area.onMap')}
      tiles={tiles}
      instead={null}
      pins={marks}
      onOpen={(id) => go(`/leads/${id}`)}
    />
  );
}
