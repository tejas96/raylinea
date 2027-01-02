'use client';
import type { Customer, NewLead } from '@raylinea/contracts';
import { useCustomer, useLead, useMarketRules, useMoneyText } from '@raylinea/data/react';
import { CUSTOMER_TYPES, type CustomerType } from '@raylinea/domain';
import type { ComboboxOption } from '@raylinea/ui';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { type Place, recordAt, useCheck, useDraft } from '../../shared';
import { useT } from './words';

export interface LeadTyped {
  readonly name: string;
  readonly phone: string;
  readonly email: string;
  readonly type: CustomerType | null;
  readonly language: string | null;
  readonly place: Place;
  readonly use: number | null;
  readonly bill: number | null;
  readonly source: string;
  readonly partner: ComboboxOption | null;
  readonly note: string;
}

const NOTHING: LeadTyped = {
  name: '',
  phone: '',
  email: '',
  type: null,
  language: null,
  place: { address: {}, pin: null },
  use: null,
  bill: null,
  source: 'unknown',
  partner: null,
  note: '',
};
const MAIL = /^\S+@\S+\.\S{2,}$/u;

const filledOf = (address: Readonly<Record<string, string>>) =>
  Object.fromEntries(Object.entries(address).filter(([, part]) => part.trim() !== ''));

/** The customer whose page is open: another wish of theirs needs no name and no number again. */
function useOpenCustomer(): Customer | null {
  const at = recordAt(usePathname());
  const lead = useLead(at?.kind === 'lead' ? at.id : null);
  const ofLead = lead.kind === 'ready' ? lead.value.customer.id : null;
  const read = useCustomer(at?.kind === 'customer' ? at.id : ofLead);
  return read.kind === 'ready' && read.value.clearedAt === null ? read.value : null;
}

/** What is typed of a new lead. It stays on the device until it is sent or given up. */
export function useNewLead(like: string | null) {
  const t = useT();
  const rules = useMarketRules();
  const { keptOf } = useMoneyText();
  const open = useOpenCustomer();
  const draft = useDraft<LeadTyped>(NOTHING, { keepAs: 'lead:new' });
  const check = useCheck<'name' | 'phone' | 'email'>();
  const [isForOpen, setForOpen] = useState(true);
  // A similar house is another person's: nothing of this one is taken over but the house.
  const customer = isForOpen && like === null ? open : null;
  const { value } = draft;
  const wrongOf = () => {
    if (customer !== null) return [];
    const hasNone = value.phone === '' && value.email.trim() === '';
    const isPhone = rules.kind !== 'ready' || rules.value.isPhone(value.phone);
    return [
      ['name', value.name.trim() === '' ? t('lead.nameMissing') : null],
      [
        'phone',
        hasNone
          ? t('lead.contactMissing')
          : value.phone !== '' && !isPhone
            ? t('lead.phoneWrong')
            : null,
      ],
      ['email', value.email !== '' && !MAIL.test(value.email.trim()) ? t('lead.emailWrong') : null],
    ] as const;
  };
  const ofPerson = () =>
    customer === null
      ? {
          name: value.name,
          phone: value.phone === '' ? null : value.phone,
          email: value.email.trim() === '' ? null : value.email.trim(),
          type: value.type,
          language: value.language,
        }
      : { name: customer.name, customerId: customer.id };
  const powerOf = () => {
    if (value.use === null && value.bill === null) return {};
    return {
      connection: {
        useKind: 'month' as const,
        useAmount: value.use,
        billAmount: value.bill === null ? null : keptOf(value.bill),
      },
    };
  };
  return {
    ...{ draft, value, check, rules, customer },
    /** Another person after all. */
    forSomebodyElse: () => setForOpen(false),
    passes: () => check.passes(wrongOf()),
    request: (isOther: boolean): NewLead => {
      const address = filledOf(value.place.address);
      return {
        ...ofPerson(),
        ...powerOf(),
        ...(Object.keys(address).length === 0 ? {} : { address }),
        pin: value.place.pin,
        source: value.source,
        partnerId: value.partner?.value ?? null,
        note: value.note.trim() === '' ? null : value.note,
        ...(like === null ? {} : { likeLeadId: like }),
        ...(isOther ? { isOther } : {}),
      };
    },
    clear: () => {
      draft.reset();
      setForOpen(true);
    },
  };
}
export type NewLeadForm = ReturnType<typeof useNewLead>;
export const typeOf = (key: string | null) => CUSTOMER_TYPES.find((each) => each === key) ?? null;
