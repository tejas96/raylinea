import type { CompanyPack } from '../../company/pack';

export const DE_COMPANY: CompanyPack = {
  mayChooseMoneyYear: true,
  keepTimes: [
    { record: 'book', name: { en: 'Books and yearly accounts' }, months: 120, law: '§ 147 AO' },
    { record: 'invoice', name: { en: 'Invoices and vouchers' }, months: 96, law: '§ 14b UStG' },
    { record: 'letter', name: { en: 'Business letters' }, months: 72, law: '§ 147 AO' },
  ],
  withdrawal: { days: 14, counts: 'days', byRegion: {}, law: '§ 355 BGB' },
  invoiceNumber: null,
};
