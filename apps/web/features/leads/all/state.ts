'use client';
import type { Lead } from '@raylinea/contracts';
import type { LeadListState, ListControls } from '@raylinea/data/react';
import type { LeadLook } from '../../../lib/keep';
import { useRecords } from '../../shared';

/** What the leads are asked, and how they are looked at: all of it in the address. */
export interface LeadsState extends LeadListState {
  readonly look?: LeadLook;
}
export type LeadsList = ListControls<LeadsState>;

export function useLeadsList(): LeadsList {
  return useRecords<LeadsState>({
    view: 'open',
    search: '',
    boardId: undefined,
    people: undefined,
    territoryId: undefined,
    look: undefined,
  });
}

/** Whether anything narrows the leads; a view and a board are only parts of them. */
export const isNarrowed = ({ search, people, territoryId, filters }: LeadsState): boolean =>
  (search ?? '') !== '' || people !== undefined || territoryId !== undefined || filters.length > 0;

export const addressOfLead = ({ id, customer }: Pick<Lead, 'id' | 'customer'>) =>
  `/customers/${customer.id}?lead=${id}`;
