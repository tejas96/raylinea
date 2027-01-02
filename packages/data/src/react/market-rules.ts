'use client';
import {
  type AccountCheck,
  type Address,
  type AddressPart,
  type AddressProblem,
  addressLines,
  addressProblems,
  type CompanyPaper,
  checkAccount,
  checkOfficialNumber,
  checkRegistration,
  companyPaper,
  dayAt,
  isPhone,
  isRegistrationOver,
  type MarketPack,
  missingAddressParts,
  type NumberBook,
  type NumberCheck,
  type NumberDoubt,
  type NumberedFirm,
  numberDoubts,
  type OfficialNumber,
  type PackLabel,
  type Read,
  type Registration,
  type RegistrationProblem,
  type TermName,
  type ToldByNumbers,
  toldByNumbers,
} from '@raylinea/domain';
import { useMemo } from 'react';
import { useCompanyPack } from './market';

/** A label of the pack and its word's name: `marketWords(label, name)` of `useReader` says it. */
export interface MarketTerm {
  readonly label: PackLabel;
  readonly name: string;
}

type Values = Readonly<Record<string, string>>;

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
  readonly checkAccount: (typed: Values) => AccountCheck;
  /** What the numbers of a firm say by themselves: its state, its PAN, and what kind of holder it is. */
  readonly toldByNumbers: (numbers: Values) => ToldByNumbers;
  /** What does not fit together in them and was not answered for. A person is asked about each. */
  readonly numberDoubts: (
    firm: NumberedFirm,
    answered: readonly string[],
  ) => readonly NumberDoubt[];
  readonly registrationProblems: (typed: Registration) => readonly RegistrationProblem[];
  /** Whether its last day is over, on the company's clock. */
  readonly isOver: (registration: Pick<Registration, 'validUntil'>) => boolean;
  /** Which numbers stand where on a paper of the company. */
  readonly paperOf: (company: Parameters<typeof companyPaper>[1]) => CompanyPaper;
}

const bookOf = ({ tax, identity, address }: MarketPack): NumberBook => ({
  specs: [...tax.registrationTypes, ...identity.companyNumbers],
  regions: address.regions,
});

function rulesOf(pack: MarketPack): MarketRules {
  const book = bookOf(pack);
  const today = () => dayAt(pack.formats, Date.now());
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
    toldByNumbers: (numbers) => toldByNumbers(book, numbers),
    numberDoubts: (firm, answered) => numberDoubts(book, firm, answered),
    registrationProblems: (typed) =>
      checkRegistration(pack.identity.registrations, pack.address.regions, typed).problems,
    isOver: (registration) => isRegistrationOver(registration, today()),
    paperOf: (company) => companyPaper(pack, company, today()),
  };
}

export function useMarketRules(): Read<MarketRules> {
  const read = useCompanyPack();
  const pack = read.kind === 'ready' ? read.value : null;
  const rules = useMemo(() => pack && rulesOf(pack), [pack]);
  if (read.kind !== 'ready') return read;
  return { kind: 'ready', value: rules ?? rulesOf(read.value) };
}
