'use client';
import type { Lead } from '@raylinea/contracts';
import type { DataTableColumn } from '@raylinea/ui';
import { type Filter, FilterButton, Text, useFormat } from '@raylinea/ui';
import { type ReactNode, useSyncExternalStore } from 'react';
import { type useFaces, useLanguageName, useMoment } from '../../shared';
import { useT } from '../words';
import { Person } from './Person';
import type { LeadsState } from './state';
import type { useLeadFacts } from './use-lead-facts';

type SortOf = NonNullable<LeadsState['sort']>;
type Column = DataTableColumn<Lead, SortOf>;

const KEPT_AS = 'raylinea.leads.columns';
const CHANGED = 'raylinea-lead-columns';
const NONE = '';

const readNow = () => {
  try {
    return localStorage.getItem(KEPT_AS) ?? NONE;
  } catch {
    return NONE;
  }
};
const listen = (onChange: () => void) => {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
};
function keep(columns: readonly string[]) {
  try {
    localStorage.setItem(KEPT_AS, columns.join(','));
  } catch {
    // A browser that keeps nothing shows the usual columns.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** The usual columns of the table, and those that this person added, with the button that adds them. */
export function useLeadColumns(
  facts: ReturnType<typeof useLeadFacts>,
  faceOf: ReturnType<typeof useFaces>,
): { readonly columns: readonly Column[]; readonly choice: ReactNode } {
  const t = useT();
  const kept = useSyncExternalStore(listen, readNow, () => NONE);
  const added = kept === NONE ? [] : kept.split(',');
  const more = useMoreColumns(facts, faceOf);
  const { names, next, worthOf } = facts;
  const usual: readonly Column[] = [
    {
      ...{ key: 'dueOn', head: t('leads.next'), sorts: 'up', folds: 'phone' },
      cell: (lead) => {
        const { short, isLate } = next(lead);
        return (
          <Text color={isLate ? 'danger' : 'primary'} oneLine>
            {short}
          </Text>
        );
      },
    },
    {
      ...{ key: 'stage', head: t('leadColumn.stage'), sorts: 'up', folds: 'phone' },
      cell: (lead) => names.stageName(lead.stageId),
    },
    {
      ...{ key: 'place', head: t('leadColumn.place'), folds: 'middle', skipsPhone: true },
      cell: (lead) => lead.place,
    },
    {
      ...{ key: 'value', head: t('leadColumn.value'), sorts: 'down', folds: 'middle' },
      ...{ skipsPhone: true, figure: true },
      cell: worthOf,
    },
    {
      ...{ key: 'owner', head: t('leadColumn.owner'), folds: 'middle', skipsPhone: true },
      cell: (lead) => <Person of={lead.owner} faceOf={faceOf} />,
    },
  ];
  const choice: Filter = {
    ...{ key: 'columns', label: t('leads.columns'), many: true },
    chosen: added.filter((key) => more.some((column) => column.key === key)),
    options: more.map(({ key, head }) => ({ value: key, label: head })),
    onChange: keep,
  };
  return {
    columns: [...usual, ...more.filter(({ key }) => added.includes(key))],
    choice: <FilterButton filter={choice} />,
  };
}

/** What a table can show besides, each at the end of it and never on a phone. */
function useMoreColumns(
  { names, sizeOf }: ReturnType<typeof useLeadFacts>,
  faceOf: ReturnType<typeof useFaces>,
): readonly Column[] {
  const t = useT();
  const format = useFormat();
  const languageOf = useLanguageName();
  const { dayOf } = useMoment();
  const dayIn = (at: string | null) => (at === null ? null : dayOf(format.dayAt(at)));
  const named = (code: string | null, nameOf: (code: string) => string) =>
    code === null ? null : nameOf(code);
  const last = { folds: 'middle', skipsPhone: true } as const;
  const ownOf = (value: unknown) => {
    if (value === undefined || value === null) return null;
    if (typeof value === 'boolean') return value ? t('ownField.yes') : t('ownField.no');
    return typeof value === 'number' ? format.number(value) : String(value);
  };
  return [
    {
      ...{ key: 'size', head: t('leadColumn.size'), sorts: 'down', figure: true, ...last },
      cell: sizeOf,
    },
    {
      ...{ key: 'arrivedAt', head: t('leadColumn.arrivedAt'), sorts: 'down', ...last },
      cell: ({ arrivedAt }) => dayIn(arrivedAt),
    },
    {
      ...{ key: 'lastTalkAt', head: t('leadColumn.lastTalkAt'), sorts: 'down', ...last },
      cell: ({ lastTalkAt }) => dayIn(lastTalkAt),
    },
    {
      ...{ key: 'phone', head: t('leadColumn.phone'), ...last },
      cell: ({ customer: { phone } }) =>
        phone === null ? null : <span dir="ltr">{format.phone(phone)}</span>,
    },
    {
      ...{ key: 'email', head: t('leadColumn.email'), ...last },
      cell: ({ customer }) => customer.email,
    },
    {
      ...{ key: 'source', head: t('leadColumn.source'), ...last },
      cell: ({ source }) => names.source(source),
    },
    {
      ...{ key: 'type', head: t('leadColumn.type'), ...last },
      cell: ({ customer: { type } }) => named(type, names.type),
    },
    {
      ...{ key: 'language', head: t('leadColumn.language'), ...last },
      cell: ({ customer: { language } }) => named(language, languageOf),
    },
    {
      ...{ key: 'designer', head: t('leadColumn.designer'), ...last },
      cell: ({ designer }) => <Person of={designer} faceOf={faceOf} />,
    },
    {
      ...{ key: 'partner', head: t('leadColumn.partner'), ...last },
      cell: ({ partner }) => <Person of={partner} faceOf={faceOf} />,
    },
    {
      ...{ key: 'pays', head: t('leadColumn.pays'), ...last },
      cell: ({ pays }) => named(pays, names.pays),
    },
    {
      ...{ key: 'closedAt', head: t('leadColumn.closedAt'), ...last },
      cell: ({ closedAt }) => dayIn(closedAt),
    },
    {
      ...{ key: 'lostReason', head: t('leadColumn.lostReason'), ...last },
      cell: ({ lostReason }) => named(lostReason, names.lostReason),
    },
    ...names.ownFields.map(
      ({ id, name }): Column => ({
        ...{ key: `own.${id}`, head: t('lead.fact', { said: name }), ...last },
        cell: ({ own }) => ownOf(own[id]),
      }),
    ),
  ];
}
