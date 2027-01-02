'use client';
import type { Customer, Lead } from '@raylinea/contracts';
import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import type { CustomerPageState, CustomerPanel } from './page-state';

const PARTS = ['overview', 'timeline', 'papers'] as const;

interface PageStateInput {
  readonly customer: Customer;
  readonly leads: readonly Lead[];
  readonly leadId: string | null;
}

/** What of the page is open. The part and the sale stand in the address, so a link shows the same. */
export function usePageState({ customer, leads, leadId }: PageStateInput): CustomerPageState {
  const pathname = usePathname();
  const address = useSearchParams();
  const asked = address.get('lead') ?? leadId;
  const part = PARTS.find((each) => each === address.get('part')) ?? 'overview';
  const lead = leads.find(({ id }) => id === asked) ?? leads[0] ?? null;
  const [panel, setPanel] = useState<CustomerPageState['panel']>(null);
  const [fact, setFact] = useState<string | null>(null);
  const open = useCallback(
    (name: CustomerPanel, of?: string) => setPanel({ name, of: of ?? null }),
    [],
  );
  const close = useCallback(() => setPanel(null), []);
  const setPart = useCallback(
    (next: string) => {
      const params = new URLSearchParams(window.location.search);
      if (next === 'overview') params.delete('part');
      else params.set('part', next);
      const text = params.toString();
      history.replaceState(null, '', text === '' ? pathname : `${pathname}?${text}`);
    },
    [pathname],
  );
  return useMemo(
    () => ({ customer, lead, leads, panel, open, close, fact, setFact, part, setPart }),
    [customer, lead, leads, panel, open, close, fact, part, setPart],
  );
}
