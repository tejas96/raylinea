'use client';
import {
  type Period,
  useAccess,
  useAnswerReport,
  useLogSpans,
  useSourceReport,
} from '@raylinea/data/react';
import { Avatar, Button, DataTable, EmptyState, Select, Text, useFormat } from '@raylinea/ui';
import { useState } from 'react';
import { later, useAmount, useDealNames, useFaces, useGo } from '../../shared';
import { useT } from '../words';
import { useWorkTime } from './use-work-time';

const CostPanel = later(() => import('./CostPanel').then((file) => file.CostPanel));

const FACE = 24;
const START = 'thisMonth';

/** Where the leads come from and what they cost, and how fast somebody answers them. */
export function LeadFigures() {
  const t = useT();
  const spans = useLogSpans();
  const [chosen, setChosen] = useState<string>(START);
  const span = spans.find(({ key }) => key === chosen) ?? null;
  const period = span === null ? null : { from: span.from, to: span.to };
  return (
    <div className="flex flex-col gap-(--sp-12)">
      <div className="grid grid-cols-1 md:grid-cols-3">
        <Select
          label={t('figures.time')}
          value={chosen}
          onChange={setChosen}
          options={spans.map(({ key }) => ({ value: key, label: t(`logSpan.${key}`) }))}
        />
      </div>
      <Sources period={period} />
      <Answers period={period} />
    </div>
  );
}

interface PartProps {
  readonly period: Period | null;
}

function Sources({ period }: PartProps) {
  const t = useT();
  const go = useGo();
  const format = useFormat();
  const amount = useAmount();
  const names = useDealNames();
  const { can } = useAccess();
  const report = useSourceReport(period);
  const [isTyping, setTyping] = useState(false);
  const rows = report.kind === 'ready' ? { ...report, value: report.value.items } : report;
  const money = (value: string | null) => (value === null ? null : amount(value));
  const addressOf = (source: string) => {
    const filters = [
      source === 'unknown'
        ? { field: 'source', is: 'empty' }
        : { field: 'source', is: 'anyOf', values: [source] },
      { field: 'arrivedAt', is: 'between', ...period },
    ];
    return `/leads?${new URLSearchParams({ look: 'list', view: 'all', filters: JSON.stringify(filters) })}`;
  };
  return (
    <section className="flex flex-col gap-(--sp-4)">
      <div className="flex flex-wrap items-center justify-between gap-(--sp-3)">
        <Text variant="heading" as="h2">
          {t('figures.sources')}
        </Text>
        {can('lead.seeAll') ? (
          <Button variant="secondary" onClick={() => setTyping(true)}>
            {t('figures.writeCosts')}
          </Button>
        ) : null}
      </div>
      <DataTable
        label={t('figures.sources')}
        rows={rows}
        keyOf={({ source }) => source}
        name={{
          key: 'source',
          head: t('leadColumn.source'),
          of: ({ source }) => names.source(source),
          href: ({ source }) => addressOf(source),
        }}
        onOpen={({ source }) => go(addressOf(source))}
        columns={[
          {
            key: 'leads',
            head: t('figures.leads'),
            figure: true,
            cell: (row) => format.number(row.leads),
          },
          {
            key: 'won',
            head: t('figures.won'),
            figure: true,
            cell: (row) => format.number(row.won),
          },
          {
            ...{ key: 'worth', head: t('figures.worth'), figure: true, folds: 'phone' },
            cell: (row) => (row.won === 0 ? null : amount(row.wonAmount)),
          },
          {
            ...{ key: 'paid', head: t('figures.paid'), figure: true, folds: 'phone' },
            cell: (row) => money(row.costAmount),
          },
          {
            ...{ key: 'perLead', head: t('figures.perLead'), figure: true, folds: 'phone' },
            cell: (row) => money(row.perLeadAmount),
          },
          {
            ...{ key: 'perWon', head: t('figures.perWon'), figure: true, folds: 'phone' },
            cell: (row) => money(row.perWonAmount),
          },
        ]}
        empty={<EmptyState title={t('figures.noSources')} />}
      />
      <CostPanel open={isTyping} onClose={() => setTyping(false)} />
    </section>
  );
}

function Answers({ period }: PartProps) {
  const t = useT();
  const format = useFormat();
  const go = useGo();
  const timeOf = useWorkTime();
  const report = useAnswerReport(period);
  const rows = report.kind === 'ready' ? { ...report, value: report.value.items } : report;
  const faceOf = useFaces(rows.kind === 'ready' ? rows.value.map(({ member }) => member) : []);
  const addressOf = (id: string | undefined) => `/leads?look=list&people=${id ?? 'nobody'}`;
  return (
    <section className="flex flex-col gap-(--sp-4)">
      <div className="flex flex-col gap-(--sp-1)">
        <Text variant="heading" as="h2">
          {t('figures.answers')}
        </Text>
        {report.kind === 'ready' ? (
          <Text color="secondary">
            {t('figures.goal', { time: timeOf(report.value.goalMinutes) })}
          </Text>
        ) : null}
      </div>
      <DataTable
        label={t('figures.answers')}
        rows={rows}
        keyOf={({ member }) => member?.id ?? 'nobody'}
        name={{
          key: 'who',
          head: t('leadColumn.owner'),
          of: ({ member }) => member?.name ?? t('leads.nobody'),
          href: ({ member }) => addressOf(member?.id),
          mark: ({ member }) =>
            member === null ? null : <Avatar {...faceOf(member)} size={FACE} />,
        }}
        onOpen={({ member }) => go(addressOf(member?.id))}
        columns={[
          {
            ...{ key: 'answered', head: t('figures.answered'), figure: true },
            cell: (row) => format.number(row.answered),
          },
          {
            ...{ key: 'inTime', head: t('figures.inTime'), figure: true },
            cell: (row) => format.number(row.inTime),
          },
          {
            ...{ key: 'minutes', head: t('figures.usual'), figure: true, folds: 'phone' },
            cell: (row) => (row.minutes === null ? null : timeOf(row.minutes)),
          },
          {
            ...{ key: 'waiting', head: t('figures.waiting'), figure: true },
            cell: (row) => (
              <Text color={row.waiting > 0 ? 'danger' : 'primary'}>
                {format.number(row.waiting)}
              </Text>
            ),
          },
        ]}
        empty={<EmptyState title={t('figures.noAnswers')} />}
      />
    </section>
  );
}
