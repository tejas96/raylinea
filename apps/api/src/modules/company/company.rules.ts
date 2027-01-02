import { HttpStatus } from '@nestjs/common';
import type { CompanyChange } from '@raylinea/contracts';
import {
  addressProblems,
  checkOfficialNumber,
  type EventChanges,
  hiddenNumber,
  isPhone,
  isSecretNumber,
  isTimeZone,
  type MarketPack,
  type NumberBook,
  numberDoubts,
  type OfficialNumber,
  type PlainValue,
} from '@raylinea/domain';
import { ContractException } from '../../common/errors/contract-exception';
import { refuse } from '../../common/errors/refuse';

type Values = Readonly<Record<string, string>>;
type Fields = Omit<CompanyChange, 'version'>;

interface Problem {
  readonly path: string;
  readonly issue: string;
}

/** What a person sent, without the lines left empty. */
function filled(values: Values): Record<string, string> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ''));
}

/** Each number as its office writes it, and the ones that cannot be right. */
function numbersOf(specs: readonly OfficialNumber[], field: string, sent: Values) {
  const values: Record<string, string> = {};
  const problems: Problem[] = [];
  for (const [type, typed] of Object.entries(filled(sent))) {
    const spec = specs.find((each) => each.type === type);
    const checked = spec === undefined ? null : checkOfficialNumber(spec, typed);
    if (checked?.ok === true) values[type] = checked.value;
    else problems.push({ path: `${field}.${type}`, issue: checked?.reason ?? 'unknownType' });
  }
  return { values, problems };
}

/** The fields that one value is enough to judge. */
function singleProblems(pack: MarketPack, sent: Fields): Problem[] {
  const { timeZone, phoneE164, moneyYearStartMonth: opens } = sent;
  const isOwnYear = opens != null && opens !== pack.tax.fiscalYearStartMonth;
  return [
    timeZone !== undefined && !isTimeZone(timeZone) && { path: 'timeZone', issue: 'unknownZone' },
    phoneE164 != null &&
      !isPhone(pack.formats, phoneE164) && { path: 'phoneE164', issue: 'malformed' },
    isOwnYear &&
      !pack.company.mayChooseMoneyYear && { path: 'moneyYearStartMonth', issue: 'notAllowed' },
  ].filter((problem) => problem !== false);
}

/** What is stored of a change of the profile, by the rules of the market, or a refusal that names every wrong field. */
export function storedFields(pack: MarketPack, sent: Fields): Fields {
  const problems = singleProblems(pack, sent);
  const stored: Fields = { ...sent };
  if (sent.address !== undefined) {
    stored.address = filled(sent.address);
    for (const { part, reason } of addressProblems(pack.address, stored.address)) {
      problems.push({ path: `address.${part}`, issue: reason });
    }
  }
  if (sent.taxRegistrations !== undefined) {
    const specs = pack.tax.registrationTypes;
    const numbers = numbersOf(specs, 'taxRegistrations', sent.taxRegistrations);
    stored.taxRegistrations = numbers.values;
    problems.push(...numbers.problems);
  }
  if (sent.companyNumbers !== undefined) {
    const specs = pack.identity.companyNumbers;
    const numbers = numbersOf(specs, 'companyNumbers', sent.companyNumbers);
    stored.companyNumbers = numbers.values;
    problems.push(...numbers.problems);
  }
  if (problems.length === 0) return stored;
  throw new ContractException(
    'VALIDATION_FAILED',
    'Some fields need attention.',
    HttpStatus.BAD_REQUEST,
    problems,
  );
}

/** The numbers that the market knows a company by, and the regions whose offices give them. */
export const numberBookOf = ({ tax, identity, address }: MarketPack): NumberBook => ({
  specs: [...tax.registrationTypes, ...identity.companyNumbers],
  regions: address.regions,
});

interface Numbered {
  readonly address: Values;
  readonly taxRegistrations: Values;
  readonly companyNumbers: Values;
}

const NUMBER_FIELDS = ['taxRegistrations', 'companyNumbers', 'answeredDoubts', 'hasNoTaxNumber'];
/** The fields that are the numbers of the company: `company.numbers` is their right. */
export const isNumberField = (field: string): boolean => NUMBER_FIELDS.includes(field);

/**
 * The answers that still have a question, after a refusal of numbers that do not fit together and were not
 * answered for: a wrong one stands on every invoice and costs the customer their tax back.
 */
export function answersFor(
  pack: MarketPack,
  { address, taxRegistrations, companyNumbers }: Numbered,
  answered: readonly string[],
): string[] {
  const numbers = { ...taxRegistrations, ...companyNumbers };
  const doubts = numberDoubts(numberBookOf(pack), { numbers, region: address.region ?? null });
  const open = doubts.find(({ key }) => !answered.includes(key));
  if (open !== undefined) {
    refuse('NUMBERS_DIFFER', 'These numbers do not fit together. Say that they are right.', {
      type: open.type,
    });
  }
  return doubts.map(({ key }) => key);
}

/** A company's numbers for who may not edit them, and for the log: a person's own shows its last signs. */
export function shownNumbers(pack: MarketPack, numbers: Values): Record<string, string> {
  const specs = pack.identity.companyNumbers;
  return Object.fromEntries(
    Object.entries(numbers).map(([type, value]) => {
      const spec = specs.find((each) => each.type === type);
      const isSecret = spec === undefined || isSecretNumber(spec, value);
      return [type, isSecret ? hiddenNumber(value) : value];
    }),
  );
}

const isValues = (value: PlainValue): value is Values =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** The changes as the log may keep them. */
export function loggedChanges(pack: MarketPack, changes: EventChanges): EventChanges {
  // An answer repeats the numbers themselves, and the change of the numbers says enough.
  const { companyNumbers, answeredDoubts: _, ...others } = changes;
  if (companyNumbers === undefined) return others;
  const shown = (value: PlainValue) => (isValues(value) ? shownNumbers(pack, value) : value);
  return {
    ...others,
    companyNumbers: { from: shown(companyNumbers.from), to: shown(companyNumbers.to) },
  };
}
