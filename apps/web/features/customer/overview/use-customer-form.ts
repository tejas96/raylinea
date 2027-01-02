'use client';
import type { Customer } from '@raylinea/contracts';
import { useCustomerActs, useMarketRules } from '@raylinea/data/react';
import { CUSTOMER_TYPES, type CustomerType } from '@raylinea/domain';
import { useAutosave } from '../../shared';

/** The person as the page lets them be changed: each field saves by itself. */
export interface CustomerForm {
  readonly name: string;
  readonly type: CustomerType | null;
  readonly phone: string | null;
  readonly phone2: string | null;
  readonly email: string | null;
  readonly language: string | null;
  readonly isAccountLinked: boolean | null;
  /** By the kind of the paper. */
  readonly paperNames: Readonly<Record<string, string>>;
}

export const isMail = (typed: string) => /^\S+@\S+\.\S{2,}$/u.test(typed.trim());

const formOf = (customer: Customer): CustomerForm => ({
  name: customer.name,
  type: CUSTOMER_TYPES.find((each) => each === customer.type) ?? null,
  phone: customer.phone,
  phone2: customer.phone2,
  email: customer.email,
  language: customer.language,
  isAccountLinked: customer.isAccountLinked,
  paperNames: Object.fromEntries(
    (customer.names?.names ?? []).map(({ paper, name }) => [paper, name]),
  ),
});

export function useCustomerForm(customer: Customer) {
  const { change } = useCustomerActs();
  const rules = useMarketRules();
  const isPhone = (typed: string | null) =>
    typed === null || (rules.kind === 'ready' && rules.value.isPhone(typed));
  const wrongOf = ({ name, phone, phone2, email }: CustomerForm) => ({
    name: name.trim() === '',
    phone: !isPhone(phone),
    phone2: !isPhone(phone2),
    email: email !== null && !isMail(email),
  });
  const form = useAutosave<CustomerForm>({
    saved: formOf(customer),
    version: customer.version,
    keepAs: `customer:${customer.id}`,
    inParts: ['paperNames'],
    isFine: (value) => !Object.values(wrongOf(value)).some(Boolean),
    change: {
      ...change,
      run: ({ paperNames, ...fields }) =>
        change.run({
          id: customer.id,
          ...fields,
          ...(paperNames === undefined ? {} : { paperNames: { ...paperNames } }),
        }),
    },
  });
  return { ...form, wrong: wrongOf(form.value) };
}

export type CustomerFormState = ReturnType<typeof useCustomerForm>;
