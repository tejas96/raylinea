'use client';
import type { Territories, Territory } from '@raylinea/contracts';
import { useAreaActs, useAreas } from '@raylinea/data/react';
import { Button, ConfirmDialog, EmptyState, Menu, PageHead, ReadFrame, Text } from '@raylinea/ui';
import { useState } from 'react';
import { later, useRegions, useSayFailure } from '../../shared';
import { AreasMap } from './AreasMap';
import { useT } from './words';

const AreaPanel = later(() => import('./AreaPanel').then((file) => file.AreaPanel));
const NEW = 'new';

/** The land that each person looks after. New leads from there are theirs first. */
export function AreasPart() {
  const t = useT();
  const read = useAreas();
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <div>
      <PageHead
        title={t('area.title')}
        lead={t('area.what')}
        act={<Button onClick={() => setOpened(NEW)}>{t('area.new')}</Button>}
      />
      <ReadFrame
        read={read}
        isNone={({ items }) => items.length === 0}
        empty={<EmptyState title={t('area.none')} description={t('area.noneWhat')} />}
        failed={t('settings.failed')}
      >
        {(value) => (value === null ? null : <Areas all={value} onOpen={setOpened} />)}
      </ReadFrame>
      <AreaPanel key={NEW} area={null} open={opened === NEW} onClose={() => setOpened(null)} />
      {read.kind === 'ready'
        ? read.value.items.map((each) => (
            <AreaPanel
              key={`${each.id}-${each.version}`}
              area={each}
              open={opened === each.id}
              onClose={() => setOpened(null)}
            />
          ))
        : null}
    </div>
  );
}

interface AreasProps {
  readonly all: Territories;
  readonly onOpen: (id: string) => void;
}

function Areas({ all: { items, leadsOutside }, onOpen }: AreasProps) {
  const t = useT();
  const sayFailure = useSayFailure();
  const { remove } = useAreaActs();
  const [shown, setShown] = useState<string | null>(null);
  const [asks, setAsks] = useState<Territory | null>(null);
  // Whoever has no other area sees all of them once this one is gone.
  const free =
    asks?.members.filter(
      ({ id }) =>
        !items.some((each) => each.id !== asks.id && each.members.some((one) => one.id === id)),
    ) ?? [];
  const drop = async ({ id }: Territory) => {
    setAsks(null);
    sayFailure(await remove.run(id));
  };
  return (
    <div className="flex flex-col gap-(--sp-6)">
      <AreasMap areaId={items.some(({ id }) => id === shown) ? shown : null} />
      <ul className="flex flex-col">
        {items.map((each) => (
          <AreaLine
            key={each.id}
            area={each}
            isShown={shown === each.id}
            onShow={() => setShown(shown === each.id ? null : each.id)}
            onOpen={() => onOpen(each.id)}
            onDelete={() => (each.members.length === 0 ? void drop(each) : setAsks(each))}
          />
        ))}
      </ul>
      {leadsOutside === 0 ? null : (
        <Text color="secondary">{t('area.outside', { count: leadsOutside })}</Text>
      )}
      <ConfirmDialog
        open={asks !== null}
        title={t('area.deleteAsk', { name: asks?.name ?? '' })}
        body={
          free.length === 0
            ? t('area.deleteStays')
            : t('area.deleteFree', { names: free.map(({ name }) => name).join(', ') })
        }
        confirm={t('area.delete')}
        cancel={t('save.cancel')}
        onConfirm={() => {
          if (asks !== null) void drop(asks);
        }}
        onCancel={() => setAsks(null)}
      />
    </div>
  );
}

interface AreaLineProps {
  readonly area: Territory;
  readonly isShown: boolean;
  readonly onShow: () => void;
  readonly onOpen: () => void;
  readonly onDelete: () => void;
}

function AreaLine({ area, isShown, onShow, onOpen, onDelete }: AreaLineProps) {
  const t = useT();
  const { nameOf } = useRegions();
  const { name, places, members, leads } = area;
  const said = places.map(({ kind, value }) =>
    kind === 'region'
      ? nameOf(value)
      : kind === 'postCode'
        ? t('area.code', { code: value })
        : value,
  );
  return (
    <li className="flex items-start gap-(--sp-3) border-0 border-b border-solid border-border py-(--sp-4) last:border-b-0">
      <span className="flex flex-1 flex-col wrap-anywhere gap-(--sp-1)">
        <Text variant="label">{name}</Text>
        <Text color="secondary">{said.length === 0 ? t('area.noPlaces') : said.join(', ')}</Text>
        <Text color="secondary">
          {members.length === 0
            ? t('area.noPeople')
            : t('area.people', { names: members.map((each) => each.name).join(', ') })}
        </Text>
      </span>
      <Text variant="caption" color="secondary">
        {t('area.leads', { count: leads })}
      </Text>
      <Menu
        label={t('area.moreOf', { name })}
        items={[
          { key: 'change', label: t('area.change'), onSelect: onOpen },
          {
            key: 'show',
            label: isShown ? t('area.showAll') : t('area.showOnMap'),
            onSelect: onShow,
          },
          { key: 'delete', label: t('area.delete'), destructive: true, onSelect: onDelete },
        ]}
      />
    </li>
  );
}
