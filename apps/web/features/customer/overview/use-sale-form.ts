'use client';
import type { Lead } from '@raylinea/contracts';
import { useLeadActs } from '@raylinea/data/react';
import type { ComboboxOption } from '@raylinea/ui';
import { useAutosave } from '../../shared';

export type OwnValue = string | number | boolean | null;

/** The sale as the page lets it be changed. */
export interface SaleForm {
  readonly source: string;
  readonly pays: string | null;
  readonly lender: string | null;
  readonly valueAmount: string | null;
  readonly sizeKwp: number | null;
  readonly designer: ComboboxOption | null;
  readonly partner: ComboboxOption | null;
  readonly siteId: string;
  /** The company's own fields, by their id. */
  readonly own: Readonly<Record<string, OwnValue>>;
}

const personOf = (face: Lead['designer']): ComboboxOption | null =>
  face === null ? null : { value: face.id, label: face.name };

const formOf = (lead: Lead): SaleForm => ({
  source: lead.source,
  pays: lead.pays,
  lender: lead.lender,
  valueAmount: lead.valueAmount,
  sizeKwp: lead.sizeKwp,
  designer: personOf(lead.designer),
  partner: personOf(lead.partner),
  siteId: lead.siteId,
  own: lead.own,
});

export function useSaleForm(lead: Lead) {
  const { change } = useLeadActs();
  const form = useAutosave<SaleForm>({
    saved: formOf(lead),
    version: lead.version,
    keepAs: `lead:${lead.id}`,
    inParts: ['own'],
    isFine: () => true,
    change: {
      ...change,
      run: ({ designer, partner, own, ...fields }) =>
        change.run({
          id: lead.id,
          ...fields,
          ...(designer === undefined ? {} : { designerId: designer?.value ?? null }),
          ...(partner === undefined ? {} : { partnerId: partner?.value ?? null }),
          ...(own === undefined ? {} : { own: { ...own } }),
        }),
    },
  });
  return {
    ...form,
    // A person is known by the name.
    crossed: form.crossed.map((each) =>
      each.field === 'designer' || each.field === 'partner'
        ? { ...each, theirs: labelOf(each.theirs), mine: labelOf(each.mine) }
        : each,
    ),
  };
}

const labelOf = (person: unknown) => (person as ComboboxOption | null)?.label ?? '';

export type SaleFormState = ReturnType<typeof useSaleForm>;
