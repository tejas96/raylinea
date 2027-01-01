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
  invoiceNumber: { maxLength: 16, pattern: '^[A-Za-z0-9/-]{1,16}$' },
};
