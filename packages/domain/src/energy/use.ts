import type { EnergyPack, GridCompany, UseKind } from './pack';

const MONTHS = 12;

/** What is known of the use of one connection. Both ways of saying it are kept, one of them counts. */
export interface ConnectionUse {
  readonly useKind: UseKind;
  /** kWh of the usual month or of the whole year, as `useKind` says. */
  readonly useAmount: number | null;
  /** kWh from January to December; `null` for a month that nobody knows. */
  readonly useMonths: readonly (number | null)[] | null;
}

/** kWh of one year, or `null` while it is not known. Months that are missing count as the mean of the others. */
export function yearlyUseOf({ useKind, useAmount, useMonths }: ConnectionUse): number | null {
  if (useKind === 'year') return useAmount;
  if (useKind === 'month') return useAmount === null ? null : useAmount * MONTHS;
  const known = (useMonths ?? []).filter((each): each is number => each !== null);
  if (known.length === 0) return null;
  return Math.round((known.reduce((sum, each) => sum + each, 0) / known.length) * MONTHS);
}

/** The twelve months of a year, for a picture; `null` when only a sum is known. */
export const monthsOf = ({ useKind, useMonths }: ConnectionUse) =>
  useKind === 'twelveMonths' ? useMonths : null;

/** The grid companies of a region, the one alone first: then there is nothing to choose. */
export const gridCompaniesIn = (pack: EnergyPack, region: string | null): readonly GridCompany[] =>
  region === null ? [] : pack.gridCompanies.filter(({ regions }) => regions.includes(region));

/** The one that fills itself in, or `null` where a person has to look at the bill. */
export function onlyGridCompanyIn(pack: EnergyPack, region: string | null): string | null {
  const [first, ...others] = gridCompaniesIn(pack, region);
  return first !== undefined && others.length === 0 ? first.name : null;
}
