import { minorUnits } from '../../money/minor-units';
import type { PaymentsPack } from '../../payments/pack';

const TEXT = {
  isHidden: false,
  keepsCase: false,
  pattern: null,
  format: null,
  check: 'none',
} as const;

export const IN_PAYMENTS: PaymentsPack = {
  ways: [
    { id: 'upi', name: { en: 'UPI' }, notes: ['reference'], least: null },
    { id: 'imps', name: { en: 'IMPS' }, notes: ['reference'], least: null },
    { id: 'neft', name: { en: 'NEFT' }, notes: ['reference'], least: null },
    { id: 'rtgs', name: { en: 'RTGS' }, notes: ['reference'], least: minorUnits(20_000_000) },
    { id: 'cheque', name: { en: 'Cheque' }, notes: ['number', 'bank', 'date'], least: null },
    { id: 'card', name: { en: 'Card' }, notes: ['reference'], least: null },
    {
      id: 'loan',
      name: { en: 'Loan paid by the bank' },
      notes: ['bank', 'reference'],
      least: null,
    },
    { id: 'cash', name: { en: 'Cash' }, notes: [], least: null },
  ],
  financing: [
    { id: 'own', name: { en: 'Own money' }, hasLender: false },
    { id: 'loan', name: { en: 'Loan' }, hasLender: true },
    { id: 'powerSale', name: { en: 'Pays for the power only (PPA)' }, hasLender: true },
  ],
  payCode: 'upi',
  accountFields: [
    {
      ...TEXT,
      name: 'holder',
      label: { en: 'Name on the account' },
      example: 'Sunrise Energy',
      isRequired: true,
    },
    {
      ...TEXT,
      name: 'bank',
      label: { en: 'Bank' },
      example: 'State Bank of India',
      isRequired: false,
    },
    {
      name: 'accountNumber',
      label: { en: 'Account number' },
      example: '002701234567',
      isRequired: true,
      isHidden: true,
      keepsCase: false,
      pattern: '^[0-9]{9,18}$',
      format: { en: '9 to 18 digits' },
      check: 'none',
    },
    {
      ...TEXT,
      name: 'ifsc',
      label: { en: 'IFSC' },
      example: 'HDFC0000123',
      isRequired: true,
      pattern: '^[A-Z]{4}0[A-Z0-9]{6}$',
      format: { en: 'Eleven characters, as in HDFC0000123' },
    },
    {
      ...TEXT,
      name: 'upiId',
      label: { en: 'UPI ID' },
      example: 'name@bank',
      isRequired: false,
      keepsCase: true,
      pattern: '^[A-Z0-9._-]{2,256}@[A-Z][A-Z0-9]{1,63}$',
      format: { en: 'As in name@bank' },
    },
  ],
  /* Two lakh from one person in a day, for one sale or one event is already forbidden. */
  cash: { most: minorUnits(19_999_900), since: null, toldAbove: null },
  surcharge: 'forbidden',
};
