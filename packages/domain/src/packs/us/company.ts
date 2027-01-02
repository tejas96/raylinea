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
  numberLetters: {},
  /* The tax office can look back three years, six after a large mistake, seven for a bad debt. */
  logTime: {
    months: 84,
    from: 'event',
    delayMonths: 0,
    said: { en: '7 years' },
    law: 'IRS',
  },
};
