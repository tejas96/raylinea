'use client';
import type { Lead } from '@raylinea/contracts';
import { useFormat } from '@raylinea/ui';
import { useAmount, useDealNames, useNextWords } from '../../shared';

/** What a card, a row and a pin say of a lead in a few words. */
export function useLeadFacts() {
  const names = useDealNames();
  const nextOf = useNextWords();
  const amount = useAmount();
  const format = useFormat();
  const sizeOf = ({ sizeKwp }: Lead) => (sizeKwp === null ? null : format.withUnit(sizeKwp, 'kWp'));
  const worthOf = ({ valueAmount }: Lead) => (valueAmount === null ? null : amount(valueAmount));
  return {
    names,
    sizeOf,
    worthOf,
    /** "Home, Wakad, 3 kWp": the kind, the place, and the worth or the size. */
    about: (lead: Lead) =>
      [
        lead.customer.type === null ? null : names.type(lead.customer.type),
        lead.place,
        worthOf(lead) ?? sizeOf(lead),
      ]
        .filter((fact) => fact !== null)
        .join(', '),
    next: (lead: Lead) =>
      nextOf(lead.next, { name: lead.customer.name, hasPhone: lead.channels.includes('call') }),
  };
}
