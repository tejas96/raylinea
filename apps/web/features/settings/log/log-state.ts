import type { ListState } from '@raylinea/data/react';
import { EVENT_ACTIONS } from '@raylinea/domain';

export interface LogState extends ListState {
  readonly memberId: string;
  readonly area: string;
  readonly action: string;
  readonly from: string;
  readonly to: string;
  readonly subjectId: string;
}

/** The log as it opens: everything, the newest line first. */
export const logStart = {
  ...{ memberId: '', area: '', action: '', from: '', to: '', subjectId: '', search: '' },
  direction: 'desc',
} as const;

export const isDay = (text: string) => /^\d{4}-\d{2}-\d{2}$/.test(text);

/** Only what is asked for: an empty value would ask for nothing. */
export function filterOf({ search = '', memberId, area, action, from, to, subjectId }: LogState) {
  const known = EVENT_ACTIONS.find((each) => each === action);
  return {
    ...(search === '' ? {} : { search }),
    ...(memberId === '' ? {} : { memberId }),
    ...(area === '' ? {} : { area }),
    ...(known === undefined ? {} : { action: known }),
    ...(subjectId === '' ? {} : { subjectId }),
    ...(isDay(from) ? { from } : {}),
    ...(isDay(to) ? { to } : {}),
  };
}
