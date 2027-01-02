'use client';
import {
  useAccess,
  useAreas,
  useLeadCounts,
  useLeadSetUp,
  useLeadValues,
} from '@raylinea/data/react';
import type { Filter } from '@raylinea/ui';
import { useState } from 'react';
import { useDealNames } from '../../shared';
import { useT } from '../words';
import type { LeadsList } from './state';

const VIEWS = ['due', 'unanswered', 'won', 'lost', 'all'] as const;
/** More names than this are found by letters. */
const SHORT = 8;

/** The questions that most people ask of the leads. A board shows every stage, so it asks no view. */
export function useLeadFilters(list: LeadsList, { hasView }: { readonly hasView: boolean }) {
  const t = useT();
  const { can } = useAccess();
  const names = useDealNames();
  const setUp = useLeadSetUp();
  const areas = useAreas();
  const { state } = list;
  const counts = useLeadCounts(state);
  const count = counts.kind === 'ready' ? counts.value : null;
  const people = usePeople(list);
  const view: Filter = {
    key: 'view',
    label: t('leads.show'),
    any: t('leadView.open'),
    chosen: state.view === undefined || state.view === 'open' ? null : state.view,
    options: [
      ...VIEWS.map((each) => ({
        value: each,
        label: t(`leadView.${each}`),
        count: count?.[each],
      })),
      ...(can('lead.delete') ? [{ value: 'deleted', label: t('leadView.deleted') }] : []),
    ],
    onChange: (next) =>
      list.set({ view: [...VIEWS, 'deleted' as const].find((each) => each === next) ?? 'open' }),
  };
  const boards = setUp.kind === 'ready' ? setUp.value.boards : [];
  const board: Filter = {
    key: 'board',
    label: t('leadColumn.board'),
    any: t('leads.allBoards'),
    chosen: state.boardId ?? null,
    options: boards.map((each) => ({ value: each.id, label: names.board(each) })),
    onChange: (id) => list.set({ boardId: id ?? undefined }),
  };
  const places = areas.kind === 'ready' ? areas.value.items : [];
  const area: Filter = {
    key: 'area',
    label: t('leads.area'),
    any: t('leads.allAreas'),
    chosen: state.territoryId ?? null,
    options: places.map(({ id, name }) => ({ value: id, label: name })),
    onChange: (id) => list.set({ territoryId: id ?? undefined }),
  };
  return [
    ...(hasView ? [view] : []),
    ...(can('lead.seeAll') ? [people] : []),
    ...(hasView && boards.length > 1 ? [board] : []),
    ...(places.length > 0 ? [area] : []),
  ];
}

/** Whose leads: one's own, nobody's, or those of one person, each with how many. */
function usePeople(list: LeadsList): Filter {
  const t = useT();
  const { can } = useAccess();
  const [typed, setTyped] = useState('');
  const owners = useLeadValues(list.state, can('lead.seeAll') ? 'owner' : null);
  const all = owners.kind === 'ready' ? owners.value : [];
  const found = all.filter(({ name }) =>
    (name ?? '').toLocaleLowerCase().includes(typed.trim().toLocaleLowerCase()),
  );
  return {
    key: 'people',
    label: t('field.owner'),
    any: t('leads.everybody'),
    chosen: list.state.people ?? null,
    options: [
      ...(typed === ''
        ? [
            { value: 'mine', label: t('leads.mine') },
            { value: 'nobody', label: t('leads.nobody') },
          ]
        : []),
      ...found.map(({ value, name, count }) => ({ value, label: name ?? '', count })),
    ],
    finds:
      all.length > SHORT
        ? { placeholder: t('leads.findPerson'), onQuery: (query) => setTyped(query) }
        : undefined,
    onChange: (people) => {
      setTyped('');
      list.set({ people: people ?? undefined });
    },
  };
}
