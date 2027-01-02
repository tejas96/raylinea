'use client';
import type { MarketRules } from '@raylinea/data/react';
import { useRef } from 'react';
import type { CompanyForm } from './use-company-form';

type Values = Readonly<Record<string, string>>;

interface ToldNumbersInput {
  readonly value: CompanyForm;
  readonly set: (part: Partial<CompanyForm>) => void;
  readonly rules: MarketRules;
  /** Who may not change the address is only asked about the state. */
  readonly mayChangeAddress: boolean;
}

const allOf = ({ taxRegistrations, companyNumbers }: CompanyForm): Values => ({
  ...taxRegistrations,
  ...companyNumbers,
});

/**
 * What one number says is filled into the others, so nobody types it twice: a field that is empty, or
 * that the last number filled on this page. What stood there before stays, and is asked about: an
 * address does not move to another state by itself.
 */
export function useToldNumbers({ value, set, rules, mayChangeAddress }: ToldNumbersInput) {
  const told = rules.toldByNumbers(allOf(value));
  const filledHere = useRef<{ region: string; numbers: Values }>({ region: '', numbers: {} });
  const setTax = (taxRegistrations: Values) => {
    const next = rules.toldByNumbers({ ...value.companyNumbers, ...taxRegistrations });
    const isFree = (given: string | undefined, before: string | undefined) =>
      !given?.trim() || given === before;
    const filled = Object.entries(next.numbers).filter(([type]) =>
      isFree(value.companyNumbers[type], filledHere.current.numbers[type]),
    );
    const { region } = value.address;
    const fillsRegion =
      next.region !== null && mayChangeAddress && isFree(region, filledHere.current.region);
    filledHere.current = {
      region: fillsRegion ? (next.region ?? '') : filledHere.current.region,
      numbers: { ...filledHere.current.numbers, ...Object.fromEntries(filled) },
    };
    const isSome = Object.values(taxRegistrations).some((number) => number.trim() !== '');
    set({
      taxRegistrations,
      ...(filled.length === 0
        ? {}
        : { companyNumbers: { ...value.companyNumbers, ...Object.fromEntries(filled) } }),
      ...(fillsRegion ? { address: { ...value.address, region: next.region ?? '' } } : {}),
      ...(isSome && value.hasNoTaxNumber ? { hasNoTaxNumber: false } : {}),
    });
  };
  return { told, setTax };
}
