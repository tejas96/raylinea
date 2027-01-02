'use client';
import type { LeadValues } from '@raylinea/contracts';
import { useCompanyDays, useLeadValues, useLogSpans, useMoneyText } from '@raylinea/data/react';
import type { ConditionColumn, ConditionSpan } from '@raylinea/ui';
import { useState } from 'react';
import { useDealNames, useLanguageName } from '../../shared';
import { useT } from '../words';
import type { LeadsList, LeadsState } from './state';

const WEEK_DAYS = 7;
/** Columns of people: their names come with the values. */
const PEOPLE = ['designer', 'partner'] as const;

type Values = LeadValues['items'];
type NameOf = (value: string) => string;

/** Every column of a lead that can be asked, each with the values it holds now and how many of each. */
export function useLeadConditions(
  list: LeadsList,
  /** The board whose stages are on the page; without one the stages of every board are. */
  boardId = list.state.boardId,
): {
  readonly columns: readonly ConditionColumn[];
  readonly onColumn: (column: string) => void;
} {
  const t = useT();
  const names = useDealNames();
  const languageOf = useLanguageName();
  const { keptOf, typedOf } = useMoneyText();
  const [asked, setAsked] = useState<string | null>(null);
  const spans = usePast();
  const ahead = useAhead();
  const valuesOf = useValues({ ...list.state, boardId }, asked);
  const plain: NameOf = (value) => value;
  const pick = (key: string, label: ConditionColumn['label'], nameOf: NameOf): ConditionColumn => ({
    ...{ key, label, kind: 'pick' },
    options: valuesOf(key).map(({ value, count, name }) => ({
      value,
      count,
      label: name ?? nameOf(value),
    })),
  });
  const own = names.ownFields.map(({ id, name, kind }): ConditionColumn => {
    const column = { key: `own.${id}`, label: t('lead.fact', { said: name }) };
    if (kind === 'number') return { ...column, kind: 'number' };
    if (kind === 'date') return { ...column, kind: 'days', spans };
    if (kind === 'text') return { ...column, kind: 'text' };
    const sayOf: NameOf = (value) =>
      kind === 'yesNo' ? (value === 'true' ? t('ownField.yes') : t('ownField.no')) : value;
    return pick(column.key, column.label, sayOf);
  });
  const stage: ConditionColumn = {
    ...{ key: 'stage', label: t('leadColumn.stage'), kind: 'pick' },
    options: names.stageOrder(valuesOf('stage')).map(({ value, count }) => ({
      ...{ value, count },
      label: names.stageOf(value, { withBoard: boardId === undefined }),
    })),
  };
  const columns: readonly ConditionColumn[] = [
    stage,
    pick('source', t('leadColumn.source'), names.source),
    pick('type', t('leadColumn.type'), names.type),
    { key: 'dueOn', label: t('leadColumn.dueOn'), kind: 'days', spans: ahead },
    { key: 'arrivedAt', label: t('leadColumn.arrivedAt'), kind: 'days', spans },
    { key: 'lastTalkAt', label: t('leadColumn.lastTalkAt'), kind: 'days', spans },
    { key: 'closedAt', label: t('leadColumn.closedAt'), kind: 'days', spans },
    {
      ...{ key: 'value', label: t('leadColumn.value'), kind: 'number', currency: true },
      ...{ keptOf, typedOf },
    },
    { key: 'size', label: t('leadColumn.size'), kind: 'number', unit: 'kWp' },
    pick('city', t('leadColumn.city'), plain),
    { key: 'pin', label: t('leadColumn.pin'), kind: 'presence' },
    pick('region', t('leadColumn.region'), plain),
    { key: 'postCode', label: t('leadColumn.postCode'), kind: 'text' },
    pick('gridCompany', t('leadColumn.gridCompany'), plain),
    { key: 'name', label: t('leadColumn.name'), kind: 'text' },
    { key: 'phone', label: t('leadColumn.phone'), kind: 'text' },
    { key: 'email', label: t('leadColumn.email'), kind: 'text' },
    pick('language', t('leadColumn.language'), languageOf),
    pick('designer', t('leadColumn.designer'), plain),
    pick('partner', t('leadColumn.partner'), plain),
    pick('pays', t('leadColumn.pays'), names.pays),
    pick('lostReason', t('leadColumn.lostReason'), names.lostReason),
    ...own,
  ];
  return { columns, onColumn: setAsked };
}

/** The values of the open column; those of the people also while they are asked, for their names. */
function useValues(state: LeadsState, asked: string | null): (column: string) => Values {
  const isOn = (field: string) =>
    asked === field || state.filters.some((filter) => filter.field === field);
  const [first, second] = PEOPLE;
  const isPerson = PEOPLE.some((each) => each === asked);
  const open = useLeadValues(state, isPerson ? null : asked);
  const designers = useLeadValues(state, isOn(first) ? first : null);
  const partners = useLeadValues(state, isOn(second) ? second : null);
  return (column) => {
    if (column === first) return designers.kind === 'ready' ? designers.value : [];
    if (column === second) return partners.kind === 'ready' ? partners.value : [];
    if (column === asked && open.kind === 'ready') return open.value;
    // What is ticked keeps its name while its column is closed.
    return state.filters.flatMap((filter) =>
      filter.field === column && filter.is === 'anyOf'
        ? filter.values.map((value) => ({ value, count: 0, name: null, sumAmount: null }))
        : [],
    );
  };
}

function usePast(): readonly ConditionSpan[] {
  const t = useT();
  return useLogSpans().map(({ key, from, to }) => ({
    ...{ key, from, to },
    label: t(`logSpan.${key}`),
  }));
}

/** The days of what is still to do: what is late stands first. */
function useAhead(): readonly ConditionSpan[] {
  const t = useT();
  const days = useCompanyDays();
  if (days === null) return [];
  const { today, after } = days;
  return [
    { key: 'late', label: t('leads.late'), from: null, to: after(-1) },
    { key: 'today', label: t('logSpan.today'), from: today, to: today },
    {
      key: 'week',
      label: t('leads.nextWeek'),
      from: today,
      to: after(WEEK_DAYS),
    },
  ];
}
