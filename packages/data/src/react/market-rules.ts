'use client';
import {
  type AccountCheck,
  type Address,
  type AddressPart,
  type AddressProblem,
  addressLines,
  addressProblems,
  checkAccount,
  checkOfficialNumber,
  isPhone,
  type MarketPack,
  missingAddressParts,
  type NumberCheck,
  type OfficialNumber,
  type PackLabel,
  type Read,
  type TermName,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { useCompanyPack } from './market';

/** A label of the pack and its word's name: `marketWords(label, name)` of `useReader` says it. */
export interface MarketTerm {
  readonly label: PackLabel;
  readonly name: string;
}

/** What a form asks of the company's market while a person types. The server asks the same again. */
export interface MarketRules {
  readonly pack: MarketPack;
  /** What the market calls a thing; `null` where it has no name of its own, and the product's word stands. */
  readonly term: (name: TermName) => MarketTerm | null;
  readonly checkNumber: (spec: OfficialNumber, typed: string) => NumberCheck;
  readonly addressProblems: (address: Address) => readonly AddressProblem[];
  readonly missingAddressParts: (address: Address) => readonly AddressPart[];
  readonly addressLines: (address: Address) => readonly string[];
  readonly isPhone: (e164: string) => boolean;
  readonly checkAccount: (typed: Readonly<Record<string, string>>) => AccountCheck;
}

function rulesOf(pack: MarketPack): MarketRules {
  return {
    pack,
    term: (name) => {
      const label = pack.terms[name];
      return label === undefined ? null : { label, name: `market.${pack.market}.term.${name}` };
    },
    checkNumber: checkOfficialNumber,
    addressProblems: (address) => addressProblems(pack.address, address),
    missingAddressParts: (address) => missingAddressParts(pack.address, address),
    addressLines: (address) => addressLines(pack.address, address),
    isPhone: (e164) => isPhone(pack.formats, e164),
    checkAccount: (typed) => checkAccount(pack.payments, typed),
  };
}

export function useMarketRules(): Read<MarketRules> {
  const read = useCompanyPack();
  const pack = read.kind === 'ready' ? read.value : null;
  const rules = useMemo(() => pack && rulesOf(pack), [pack]);
  if (read.kind !== 'ready') return read;
  return { kind: 'ready', value: rules ?? rulesOf(read.value) };
}
