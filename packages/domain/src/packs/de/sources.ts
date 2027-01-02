import { readingOf } from '../../market/sources';

const { proven, unproven } = readingOf('2027-01-01');

const LAW = 'https://www.gesetze-im-internet.de';
const POST = 'https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/deuEn.pdf';

export const DE_SOURCES = [
  proven('address.parts', POST),
  unproven(
    'address.regions',
    null,
    'Codes of the statistics office and ISO 3166-2, from common use.',
  ),
  proven('formats.phone.nsnLength', 'https://www.bundesnetzagentur.de/865780'),
  proven(
    'formats.phone.nsnMax',
    'https://www.bundesnetzagentur.de/DE/Fachthemen/Telekommunikation/Nummerierung/_DL/Nummernplan_nummernraum.pdf',
  ),
  unproven(
    'formats.phone.areaCode',
    null,
    'Eastern codes of four and five digits are not told apart. Load the official list.',
  ),
  proven('tax.rates.solarZero', `${LAW}/ustg_1980/__12.html`),
  proven('tax.rates.standard', `${LAW}/ustg_1980/__12.html`),
  proven(
    'tax.registrationTypes.DE_TAX',
    'https://download.elster.de/download/schnittstellen/Pruefung_der_Steuer_und_Steueridentifikatsnummer.pdf',
  ),
  proven(
    'tax.registrationTypes.DE_VAT',
    'https://download.elster.de/download/schnittstellen/Pruefung_der_Steuer_und_Steueridentifikatsnummer.pdf',
    'The sum is printed there for the tax number of a person; the VAT number uses the same one.',
  ),
  proven('tax.fiscalYearStartMonth', `${LAW}/estg/__4a.html`),
  proven(
    'identity.companyNumbers.DE_WID',
    'https://www.bzst.de/DE/Unternehmen/Identifikationsnummern/Wirtschafts-Identifikationsnummer/wirtschaftsidentifikationsnummer_node.html',
  ),
  unproven('identity.companyNumbers.DE_REGISTER', null, 'The shape in common use.'),
  unproven(
    'identity.companyNumbers.printedOn',
    `${LAW}/gmbhg/__35a.html`,
    'Legal form, seat, court, number and all directors on a letter. The page did not open.',
  ),
  unproven('identity.registrations', null, 'The network company and the chamber name them.'),
  unproven('address.regions.officeCode', null, 'The first two digits of a municipality key.'),
  unproven(
    'identity.personalPapers',
    `${LAW}/pauswg/__20.html`,
    'Read in a search result only. We keep no copy of an identity card.',
  ),
  proven('channels.adverts', `${LAW}/uwg_2004/__7.html`),
  unproven('channels.adverts.whatsapp', null, 'Open: WhatsApp in a company. Ask a data officer.'),
  proven('channels.proofMonths', `${LAW}/uwg_2004/__7a.html`),
  proven(
    'channels.yesFadesAfterMonths',
    'https://datenschutzkonferenz-online.de/media/oh/OH-Werbung_Februar%202022_final.pdf',
    'Advice of the data offices, not law.',
  ),
  proven('channels.recordingNeeds', `${LAW}/stgb/__201.html`),
  unproven('channels.advertHours', null, 'No law names them: a start value.'),
  unproven('channels.serviceHours', null, 'No law names them: a start value.'),
  proven('payments.surcharge', `${LAW}/bgb/__270a.html`),
  unproven(
    'payments.payCode',
    'https://europeanpaymentscouncil.eu/sites/default/files/kb/file/2022-09/EPC069-12%20v3.0%20Quick%20Response%20Code%20-%20Guidelines%20to%20Enable%20the%20Data%20Capture%20for%20the%20Initiation%20of%20an%20SCT_0.pdf',
    'Read in a search result only.',
  ),
  unproven(
    'payments.accountFields.iban',
    'https://www.swift.com/standards/data-standards/iban-international-bank-account-number',
    'The registry itself did not open. Two public lists made from edition 99 agree on the length of all 89 countries.',
  ),
  unproven(
    'payments.cash.most',
    'https://www.springlex.eu/en/packages/aml/amlr-regulation/article-80/',
    'A copy of the regulation, from July 2027.',
  ),
  proven('company.keepTimes', `${LAW}/ao_1977/__147.html`),
  proven('company.keepTimes.invoice', `${LAW}/ustg_1980/__14b.html`),
  proven('company.logTime', `${LAW}/ustg_1980/__14b.html`),
  unproven('company.numberLetters', null, 'The words in common use.'),
  unproven(
    'company.withdrawal',
    `${LAW}/bgb/__355.html`,
    'A lawyer should confirm it for a contract made at home.',
  ),
  unproven('energy', null, 'Use is asked for a year, as the bill comes once a year.'),
  unproven('payments.financing', null, 'The ways in common use.'),
  proven(
    'privacy.requests',
    'https://www.datenschutzkonferenz-online.de/media/kp/dsk_kpnr_6.pdf',
    'Art. 12 GDPR: one month, two more when the person is told so in the first.',
  ),
  unproven('privacy.leadKeep', null, 'No number in the law: a start value of 6 months.'),
  proven(
    'privacy.notice',
    'https://datenschutzkonferenz-online.de/media/oh/OH-Werbung_Februar%202022_final.pdf',
    'Art. 13 and 14 GDPR.',
  ),
];
