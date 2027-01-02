import type { CompanyPack } from '../../company/pack';

export const IN_COMPANY: CompanyPack = {
  mayChooseMoneyYear: false,
  keepTimes: [
    {
      record: 'invoice',
      name: { en: 'Invoices and tax books' },
      months: 72,
      law: 'CGST Act, section 36',
    },
  ],
  /* No law on a contract made at home was found. */
  withdrawal: null,
  numberLetters: {},
  /* 72 months after the yearly return, which is due on 31 December after the money year. */
  logTime: {
    months: 72,
    from: 'moneyYear',
    delayMonths: 9,
    said: { en: '6 years after the yearly GST return' },
    law: 'CGST Act, section 36',
  },
  invoiceNumber: { maxLength: 16, pattern: '^[A-Za-z0-9/-]{1,16}$' },
};
