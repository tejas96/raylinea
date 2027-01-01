'use client';
import {
  type ListControls,
  type ListStart,
  type ListState,
  useListState,
} from '@raylinea/data/react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';

/**
 * The state of a list page, kept in the page's address: a filtered list can be sent to somebody, and it
 * is there again after Back. The server is not asked for the page again.
 */
export function useRecords<S extends ListState>(start: ListStart<S>): ListControls<S> {
  const pathname = usePathname();
  const address = useSearchParams().toString();
  const place = useMemo(
    () => ({
      address,
      write: (next: string, isStep: boolean) => {
        const href = next === '' ? pathname : `${pathname}?${next}`;
        if (isStep) history.pushState(null, '', href);
        else history.replaceState(null, '', href);
      },
    }),
    [address, pathname],
  );
  return useListState(start, place);
}
