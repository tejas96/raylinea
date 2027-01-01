import type { CompanyPack } from '../../company/pack';

export const US_COMPANY: CompanyPack = {
  mayChooseMoneyYear: true,
  keepTimes: [
    { record: 'invoice', name: { en: 'Invoices and tax records' }, months: 36, law: 'IRS' },
    { record: 'payroll', name: { en: 'Payroll tax records' }, months: 48, law: 'IRS' },
  ],
  withdrawal: {
    days: 3,
    counts: 'businessDays',
    byRegion: { TX: 5 },
    law: '16 CFR Part 429',
  },
  invoiceNumber: null,
};
