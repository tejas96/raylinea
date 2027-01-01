import { minorUnits } from '../../money/minor-units';
import type { PaymentsPack } from '../../payments/pack';

export const US_PAYMENTS: PaymentsPack = {
  ways: [
    { id: 'check', name: { en: 'Check' }, notes: ['number'], least: null },
    { id: 'ach', name: { en: 'Bank transfer (ACH)' }, notes: ['reference'], least: null },
    { id: 'card', name: { en: 'Card' }, notes: ['reference'], least: null },
    { id: 'wire', name: { en: 'Wire transfer' }, notes: ['reference'], least: null },
    { id: 'lender', name: { en: 'Paid by the lender' }, notes: ['bank', 'reference'], least: null },
    {
      id: 'ownerCompany',
      name: { en: 'Paid by the lease company' },
      notes: ['reference'],
      least: null,
    },
    { id: 'cash', name: { en: 'Cash' }, notes: [], least: null },
  ],
  payCode: null,
  accountFields: [
    {
      name: 'holder',
      label: { en: 'Name on the account' },
      example: 'Bright Roof LLC',
      isRequired: true,
      isHidden: false,
      keepsCase: false,
      pattern: null,
      format: null,
      check: 'none',
    },
    {
      name: 'routingNumber',
      label: { en: 'Routing number' },
      example: '021000021',
      isRequired: true,
      isHidden: false,
      keepsCase: false,
      pattern: '^[0-9]{9}$',
      format: { en: 'Nine digits, as in 021000021' },
      check: 'routingNumber',
    },
    {
      name: 'accountNumber',
      label: { en: 'Account number' },
      example: '000123456789',
      isRequired: true,
      isHidden: true,
      keepsCase: false,
      pattern: '^[0-9]{4,17}$',
      format: { en: '4 to 17 digits' },
      check: 'none',
    },
  ],
  cash: { most: null, since: null, toldAbove: minorUnits(1_000_000) },
  surcharge: 'byRegion',
};
