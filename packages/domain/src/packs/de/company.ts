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
  /* Schnellangebot, Angebot, Projekt, Proforma, Rechnung, Rechnungskorrektur, Quittung. */
  numberLetters: {
    quote: 'SA',
    proposal: 'AN',
    project: 'PR',
    proforma: 'PF',
    invoice: 'RE',
    creditNote: 'RK',
    receipt: 'QU',
  },
  logTime: {
    months: 96,
    from: 'calendarYear',
    delayMonths: 0,
    said: { en: '8 years after the end of the year' },
    law: '§ 14b UStG',
  },
};
