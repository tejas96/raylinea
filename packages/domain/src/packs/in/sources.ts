import { readingOf } from '../../market/sources';

const { proven, unproven } = readingOf('2027-01-01');

const POST = 'https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/indEn.pdf';
const RATES = 'https://pib.gov.in/PressReleasePage.aspx?PRID=2167486';
const SPAM_RULES = 'https://www.trai.gov.in/sites/default/files/2026-09/PR_No119of2026.pdf';
const SPAM_TEXT = 'https://trai.gov.in/sites/default/files/2026-11/CR_10112026.pdf';

export const IN_SOURCES = [
  proven('address.parts', POST),
  unproven('address.postCode.firstDigit', null, 'Common knowledge: no code starts with 0.'),
  unproven('address.digipin', 'https://www.indiapost.gov.in/digipin', 'The page did not open.'),
  unproven(
    'address.regions.officeCode',
    null,
    'The codes agree in every private list. Compare them with the master list of the tax portal.',
  ),
  proven(
    'formats.phone.nsnLength',
    'https://www.trai.gov.in/sites/default/files/2025-02/Recommendation_06022025.pdf',
  ),
  unproven('formats.clock', null, 'CLDR writes en-IN, hi-IN and mr-IN as “9:00 am”.'),
  proven('tax.rates', RATES),
  proven('tax.mixes.solarSystem', RATES, 'Explanation to entry 437 of rate notification 9/2025.'),
  unproven(
    'tax.rates.partsAlone',
    RATES,
    'Open: a battery inside one contract with the system. Ask a tax adviser.',
  ),
  proven('tax.registrationTypes.IN_GST.pattern', 'https://cbic-gst.gov.in/gst-rules.html'),
  unproven(
    'tax.registrationTypes.IN_GST.check',
    null,
    'Every tool uses this sum; no office prints it.',
  ),
  unproven('tax.placeOfSupply', 'https://cbic-gst.gov.in/', 'The place of the site decides.'),
  proven('tax.fiscalYearStartMonth', 'https://www.incometaxindia.gov.in/w/section-3-1'),
  proven(
    'identity.companyNumbers.IN_PAN',
    'https://www.incometaxindia.gov.in/w/how-pan-is-formed-and-how-it-gets-its-unique-identity-',
  ),
  unproven(
    'identity.companyNumbers.printedOn',
    null,
    'Companies Act 2013, section 12: the CIN on letters. Udyam and PAN on invoices by use.',
  ),
  unproven('tax.registrationTypes.IN_GST.printedOn', null, 'The CIN and GSTIN on every letter.'),
  unproven(
    'identity.registrations',
    null,
    'How long a vendor registration lasts differs by network company.',
  ),
  unproven('identity.companyNumbers.IN_TAN', null, 'The shape in common use.'),
  unproven('identity.companyNumbers.IN_CIN', null, 'The shape in common use.'),
  unproven('identity.companyNumbers.IN_UDYAM', null, 'The shape in common use.'),
  proven('identity.personalPapers.aadhaar', 'https://www.uidai.gov.in/ovse-faq'),
  proven('channels.adverts.enquiryDays', SPAM_RULES),
  proven('channels.advertHours', SPAM_TEXT),
  proven('channels.askAgainAfterDays', SPAM_TEXT),
  proven(
    'channels.adverts.whatsapp',
    'https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in',
  ),
  unproven('channels.adverts.mail', null, 'The data law asks for a yes from May 2027 on.'),
  unproven('channels.recordingNeeds', null, 'No rule was read, so the stricter one is used.'),
  unproven('channels.serviceHours', null, 'No law names them: a start value.'),
  unproven('payments.ways.rtgs.least', 'https://www.rbi.org.in/', 'Common knowledge.'),
  unproven(
    'payments.accountFields.ifsc',
    'https://www.rbi.org.in/scripts/faqview.aspx?id=60',
    'Read in a search result only.',
  ),
  unproven(
    'payments.cash.most',
    'https://www.incometaxindia.gov.in/w/section-186-41',
    'Read in a search result only.',
  ),
  proven(
    'company.keepTimes.invoice',
    'https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter8/section36_v1.00.html',
  ),
  proven(
    'company.logTime',
    'https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_CGST_act/active/chapter8/section36_v1.00.html',
    '72 months after the due date of the yearly return, which is 31 December.',
  ),
  unproven(
    'company.withdrawal',
    null,
    'No law on days to step back from a sale at home was found.',
  ),
  unproven('company.invoiceNumber', 'https://cbic-gst.gov.in/gst-rules.html', 'Rule 46: 16 signs.'),
  unproven(
    'address.languageByRegion',
    null,
    'The official language of each state, of those we speak: Hindi and Marathi.',
  ),
  unproven(
    'energy.gridCompanies',
    null,
    'Names from the tariff orders of 13 states for 2026-27; those of Mumbai, Noida and Torrent from common knowledge. Other states are open.',
  ),
  unproven('payments.financing', null, 'The ways in common use.'),
  unproven(
    'identity.incentiveChecks',
    'https://pmsuryaghar.gov.in/',
    'The same name on all papers and an account tied to the ID: asked in practice. Ask a vendor of each state.',
  ),
  unproven(
    'privacy.requests',
    'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf',
    '90 days at most, in force from 13 May 2027.',
  ),
  unproven('privacy.leadKeep', null, 'No number in the law: a start value of 12 months.'),
  unproven('privacy.notice', 'https://www.taxmann.com/post/blog/privacy-notice-dpdp-act-rule-3'),
];
