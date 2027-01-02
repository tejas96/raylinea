'use client';
import { useLeadMap } from '@raylinea/data/react';
import {
  Button,
  EmptyState,
  FailedRead,
  type MapPin,
  SignalMap,
  Text,
  useFormat,
  useLastReady,
} from '@raylinea/ui';
import { useMemo, useRef, useState } from 'react';
import { AppLink, RecordBar, useDealNames, useGo, useMapTiles } from '../../shared';
import { useT } from '../words';
import { StageSums } from './StageSums';
import type { LeadsList } from './state';
import { useLeadConditions } from './use-lead-conditions';
import { useLeadFilters } from './use-lead-filters';

/** More names beside the map are a list, and the list is one press away. */
const BESIDE_MAX = 30;

/** The leads where they stand. Beside the map: who is in view, and how many it cannot show. */
export function LeadsMap({ list }: { readonly list: LeadsList }) {
  const t = useT();
  const filters = useLeadFilters(list, { hasView: true });
  const { columns, onColumn } = useLeadConditions(list);
  const frame = useRef<HTMLDivElement>(null);
  const read = useLeadMap(list.state);
  const shown = useLastReady(read);
  return (
    <div ref={frame} tabIndex={-1} className="flex flex-col gap-(--sp-4)">
      <RecordBar
        label={t('leads.title')}
        list={list}
        search={t('leads.search')}
        filters={filters}
        conditions={columns}
        onColumn={onColumn}
      />
      <StageSums list={list} />
      {read.kind === 'failed' ? (
        <FailedRead
          title={t('leads.mapFailed')}
          failure={read.failure}
          onRetry={read.retry}
          focusAfter={frame}
        />
      ) : null}
      {read.kind === 'failed' ? null : (
        <Land list={list} {...(shown ?? NOT_YET)} isReady={shown !== null} />
      )}
    </div>
  );
}

type MapValue = Extract<ReturnType<typeof useLeadMap>, { kind: 'ready' }>['value'];
/** The land comes at once, and the houses on it when they are known. */
const NOT_YET: MapValue = { pins: [], withoutPin: 0, totalCount: 0, towns: [] };

function Land({
  list,
  pins,
  withoutPin,
  totalCount,
  towns,
  isReady,
}: MapValue & { readonly list: LeadsList; readonly isReady: boolean }) {
  const t = useT();
  const go = useGo();
  const tiles = useMapTiles();
  const names = useDealNames();
  const [inView, setInView] = useState<ReadonlySet<string> | null>(null);
  const [isAway, setAway] = useState(tiles === null);
  const marks = useMemo(
    () =>
      pins.map(
        ({ id, name, place, latitude, longitude, urgency, isApproximate }): MapPin => ({
          ...{ key: id, name, latitude, longitude, isApproximate, signal: urgency },
          about: place ?? undefined,
        }),
      ),
    [pins],
  );
  if (isReady && totalCount === 0) {
    return <EmptyState title={t('records.noneFound')} description={t('records.noneFoundWhat')} />;
  }
  const addressOf = (id: string) =>
    `/customers/${pins.find((pin) => pin.id === id)?.customerId ?? ''}?lead=${id}`;
  const seen = inView === null ? pins : pins.filter(({ id }) => inView.has(id));
  const toMissing = () =>
    list.set({
      look: 'list',
      filters: [
        ...list.state.filters.filter(({ field }) => field !== 'pin'),
        { field: 'pin', is: 'empty' },
      ],
    });
  return (
    <div className="grid grid-cols-1 gap-(--sp-4) lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <SignalMap
        label={t('leads.onMap')}
        tiles={tiles}
        instead={<Towns towns={towns} onPick={(city) => list.set(listOf(list, city))} />}
        pins={marks}
        onOpen={(id) => go(addressOf(id))}
        onView={(keys) => setInView(new Set(keys))}
        onAway={() => {
          setAway(true);
          setInView(null);
        }}
      />
      <div className="flex flex-col gap-(--sp-3)">
        {isReady && !isAway ? (
          <Text variant="label">
            {t('leads.inView', { count: seen.length, others: pins.length - seen.length })}
          </Text>
        ) : null}
        {withoutPin === 0 ? null : (
          <span className="flex flex-wrap items-center gap-(--sp-2)">
            <Text variant="body" color="secondary">
              {t('leads.notOnMap', { count: withoutPin })}
            </Text>
            <Button variant="secondary" onClick={toMissing}>
              {t('leads.showThem')}
            </Button>
          </span>
        )}
        <ul className="flex flex-col gap-(--sp-3)">
          {seen.slice(0, BESIDE_MAX).map(({ id, name, place, stageId, isApproximate }) => (
            <li key={id} className="flex flex-col">
              <AppLink href={addressOf(id)}>{name}</AppLink>
              <Text variant="caption" color="secondary">
                {[place, names.stageName(stageId), isApproximate ? t('leads.about') : null]
                  .filter((fact) => fact !== null && fact !== '')
                  .join(', ')}
              </Text>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const listOf = ({ state }: LeadsList, city: string) => ({
  look: 'list' as const,
  filters: [
    ...state.filters.filter(({ field }) => field !== 'city'),
    { field: 'city', is: 'anyOf' as const, values: [city] },
  ],
});

interface TownsProps {
  readonly towns: MapValue['towns'];
  readonly onPick: (city: string) => void;
}

/** What stands in for a map that cannot be drawn: how many in each town. */
function Towns({ towns, onPick }: TownsProps) {
  const t = useT();
  const format = useFormat();
  return (
    <div className="flex flex-col gap-(--sp-3)">
      <Text color="secondary">{t('leads.mapAway')}</Text>
      <ul className="flex flex-col gap-(--sp-1)">
        {towns.map(({ name, count }) => (
          <li key={name ?? ''} className="flex items-center gap-(--sp-3)">
            {name === null ? (
              <Text color="secondary">{t('leads.noTown')}</Text>
            ) : (
              <Button variant="ghost" onClick={() => onPick(name)}>
                {t('lead.fact', { said: name })}
              </Button>
            )}
            <Text color="secondary">{format.number(count)}</Text>
          </li>
        ))}
      </ul>
    </div>
  );
}
