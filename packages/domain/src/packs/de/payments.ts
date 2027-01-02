import { minorUnits } from '../../money/minor-units';
import type { PaymentsPack } from '../../payments/pack';

export const DE_PAYMENTS: PaymentsPack = {
  ways: [
    { id: 'transfer', name: { en: 'Bank transfer' }, notes: ['reference'], least: null },
    { id: 'directDebit', name: { en: 'Direct debit' }, notes: ['mandate'], least: null },
    { id: 'card', name: { en: 'Card' }, notes: ['reference'], least: null },
    { id: 'wallet', name: { en: 'Online payment service' }, notes: ['reference'], least: null },
    { id: 'loan', name: { en: 'Loan' }, notes: ['bank', 'reference'], least: null },
    { id: 'cash', name: { en: 'Cash' }, notes: [], least: null },
  ],
  financing: [
    { id: 'own', name: { en: 'Own money' }, hasLender: false },
    { id: 'loan', name: { en: 'Loan' }, hasLender: true },
    { id: 'lease', name: { en: 'Rent of the system' }, hasLender: true },
  ],
  payCode: 'giroCode',
  accountFields: [
    {
      name: 'holder',
      label: { en: 'Name on the account' },
      example: 'Sonnendach GmbH',
      isRequired: true,
      isHidden: false,
      keepsCase: false,
      pattern: null,
      format: null,
      check: 'none',
    },
    {
      name: 'bank',
      label: { en: 'Bank' },
      example: 'Sparkasse KölnBonn',
      isRequired: false,
      isHidden: false,
      keepsCase: false,
      pattern: null,
      format: null,
      check: 'none',
    },
    {
      name: 'iban',
      label: { en: 'IBAN' },
      example: 'DE89 3704 0044 0532 0130 00',
      isRequired: true,
      isHidden: true,
      keepsCase: false,
      pattern: '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$',
      format: { en: 'DE and 20 digits, as in DE89 3704 0044 0532 0130 00' },
      check: 'iban',
    },
  ],
  cash: { most: minorUnits(1_000_000), since: '2027-07-10', toldAbove: null },
  surcharge: 'forbidden',
};
