'use client';
import type { CompanyProfile } from '@raylinea/contracts';
import { type MarketRules, useChangeCompany } from '@raylinea/data/react';
import type { MeasurementSystem, OfficialNumber } from '@raylinea/domain';
import { type Autosave, useAutosave } from '../../shared';

type Values = Readonly<Record<string, string>>;

/** The profile as its form holds it: a field that is empty is an empty word. */
export interface CompanyForm {
  readonly brandName: string;
  readonly legalName: string;
  readonly address: Values;
  readonly taxRegistrations: Values;
  readonly companyNumbers: Values;
  readonly hasNoTaxNumber: boolean;
  /** Questions about the numbers that somebody answered with a yes. */
  readonly answeredDoubts: readonly string[];
  readonly phoneE164: string | null;
  readonly email: string;
  readonly website: string;
  readonly timeZone: string;
  readonly measurementSystem: MeasurementSystem;
  readonly moneyYearStartMonth: number;
}

const formOf = (company: CompanyProfile): CompanyForm => ({
  brandName: company.brandName,
  legalName: company.legalName ?? '',
  address: company.address,
  taxRegistrations: company.taxRegistrations,
  companyNumbers: company.companyNumbers,
  hasNoTaxNumber: company.hasNoTaxNumber,
  answeredDoubts: company.answeredDoubts,
  phoneE164: company.phoneE164,
  email: company.email ?? '',
  website: company.website ?? '',
  timeZone: company.timeZone,
  measurementSystem: company.measurementSystem === 'imperial' ? 'imperial' : 'metric',
  moneyYearStartMonth: company.moneyYearStartMonth,
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SITE = /^(?:https?:\/\/)?[^\s/.]+(?:\.[^\s/.]+)+(?:\/\S*)?$/i;

/** People type `name.com`; an address in a link needs its beginning. */
const wholeSite = (typed: string) => (/^https?:\/\//i.test(typed) ? typed : `https://${typed}`);
const orNone = (typed: string | undefined) =>
  typed === undefined ? undefined : typed.trim() || null;

type Field = keyof CompanyForm;

/** Which fields cannot be saved as they are typed now. */
function wrongIn(form: CompanyForm, rules: MarketRules): readonly Field[] {
  const areRight = (specs: readonly OfficialNumber[], typed: Values) =>
    specs.every((spec) => {
      const value = typed[spec.type] ?? '';
      return value.trim() === '' || rules.checkNumber(spec, value).ok;
    });
  const { pack } = rules;
  const numbersAreRight =
    areRight(pack.tax.registrationTypes, form.taxRegistrations) &&
    areRight(pack.identity.companyNumbers, form.companyNumbers);
  const firm = {
    numbers: { ...form.taxRegistrations, ...form.companyNumbers },
    region: form.address.region ?? null,
  };
  const isWrong: Partial<Record<Field, boolean>> = {
    brandName: form.brandName.trim() === '',
    address: rules.addressProblems(form.address).length > 0,
    taxRegistrations: !numbersAreRight,
    answeredDoubts: rules.numberDoubts(firm, form.answeredDoubts).length > 0,
    phoneE164: form.phoneE164 !== null && !rules.isPhone(form.phoneE164),
    email: form.email.trim() !== '' && !EMAIL.test(form.email.trim()),
    website: form.website.trim() !== '' && !SITE.test(form.website.trim()),
  };
  return (Object.keys(isWrong) as Field[]).filter((field) => isWrong[field]);
}

export interface CompanyFormState {
  readonly form: Autosave<CompanyForm>;
  /** What is wrong, said only once the person stopped typing. */
  readonly wrong: readonly Field[];
}

/** The details of the company, saved while they are typed. */
export function useCompanyForm(company: CompanyProfile, rules: MarketRules): CompanyFormState {
  const change = useChangeCompany();
  const form = useAutosave<CompanyForm>({
    saved: formOf(company),
    version: company.version,
    keepAs: 'company',
    // One of them can be a person's own tax number, and a question names it.
    secret: ['companyNumbers', 'answeredDoubts'],
    inParts: ['address', 'taxRegistrations', 'companyNumbers'],
    isFine: (value) => wrongIn(value, rules).length === 0,
    change: {
      ...change,
      run: ({ legalName, email, website, answeredDoubts, ...typed }) =>
        change.run({
          ...typed,
          ...(answeredDoubts === undefined ? {} : { answeredDoubts: [...answeredDoubts] }),
          legalName: orNone(legalName),
          email: orNone(email),
          website: website?.trim() ? wholeSite(website.trim()) : orNone(website),
        }),
    },
  });
  return {
    form,
    wrong: form.isResting ? wrongIn(form.value, rules) : [],
  };
}
