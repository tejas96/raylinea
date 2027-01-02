import { type AccountField, NO_PAYMENTS, type PaymentsPack } from '../../payments/pack';

const FIELD = {
  example: '',
  isHidden: false,
  keepsCase: true,
  pattern: null,
  format: null,
  check: 'none',
} as const satisfies Partial<AccountField>;

export const ZZ_PAYMENTS: PaymentsPack = {
  ...NO_PAYMENTS,
  ways: [
    { id: 'transfer', name: { en: 'Bank transfer' }, notes: ['reference'], least: null },
    { id: 'card', name: { en: 'Card' }, notes: ['reference'], least: null },
    { id: 'cash', name: { en: 'Cash' }, notes: [], least: null },
  ],
  financing: [
    { id: 'own', name: { en: 'Own money' }, hasLender: false },
    { id: 'loan', name: { en: 'Loan' }, hasLender: true },
  ],
  accountFields: [
    { ...FIELD, name: 'holder', label: { en: 'Name on the account' }, isRequired: true },
    { ...FIELD, name: 'bank', label: { en: 'Bank' }, isRequired: false },
    {
      ...FIELD,
      name: 'accountNumber',
      label: { en: 'Account number or IBAN' },
      isRequired: true,
      isHidden: true,
    },
    { ...FIELD, name: 'bankCode', label: { en: 'Bank code or BIC' }, isRequired: false },
  ],
};
