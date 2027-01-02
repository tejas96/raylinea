import { readingOf } from '../../market/sources';

const { proven, unproven } = readingOf('2027-01-01');

const CALLS = 'https://www.law.cornell.edu/cfr/text/47/64.1200';

export const US_SOURCES = [
  proven('address.parts', 'https://pe.usps.com/text/pub28/28c2_009.htm'),
  proven('address.regions', 'https://pe.usps.com/text/pub28/28apb.htm'),
  proven('formats.phone.pattern', 'https://www.nanpa.com/about'),
  unproven(
    'tax.byRegion.rate',
    'https://taxfoundation.org/data/all/state/sales-tax-rates/',
    'As of January 2026, of a research body. Take the rate of a bill from the table of the state.',
  ),
  unproven(
    'tax.byRegion.homeSolar',
    'https://taxfoundation.org/data/all/state/sales-tax-rates/',
    'From the laws of the states that free it, and a trade list for the others.',
  ),
  proven(
    'tax.registrationTypes.US_EIN.usual',
    'https://www.irs.gov/businesses/small-businesses-self-employed/how-eins-are-assigned-and-valid-ein-prefixes',
  ),
  proven(
    'tax.fiscalYearStartMonth',
    'https://www.irs.gov/businesses/small-businesses-self-employed/tax-years',
  ),
  unproven('identity.registrations', null, 'Each state writes these numbers in its own way.'),
  unproven(
    'address.regions.timeZone',
    null,
    'Common knowledge. A state that is cut in two has none.',
  ),
  unproven('formats.timeZones', null, 'The zones of the IANA list with people in them.'),
  unproven(
    'identity.personalPapers',
    'https://codes.findlaw.com/ca/civil-code/civ-sect-1798-85/',
    'Read in a search result only. We keep no social security number of a customer.',
  ),
  proven('channels.adverts', CALLS),
  proven('channels.advertHours', CALLS),
  unproven('channels.advertHoursByRegion.TX', null, 'The page of the state was not read.'),
  proven(
    'channels.adverts.mail',
    'https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business',
  ),
  proven(
    'channels.adverts.whatsapp',
    'https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/marketing-templates/per-user-limits/',
  ),
  proven(
    'channels.recordingNeedsByRegion.CA',
    'https://california.public.law/codes/ca_penal_code_section_632.7',
  ),
  unproven('channels.recordingNeedsByRegion', null, 'Other states may also ask for all sides.'),
  unproven('channels.serviceHours', null, 'The hours of adverts, as a start value.'),
  unproven(
    'payments.accountFields.routingNumber.check',
    'https://commons.apache.org/validator/apidocs/org/apache/commons/validator/routines/checkdigit/ABANumberCheckDigit.html',
    'No page of the banks’ body was found.',
  ),
  unproven(
    'payments.cash.toldAbove',
    'https://www.irs.gov/instructions/i8300',
    'Read in a search result only.',
  ),
  unproven(
    'payments.surcharge',
    'https://oag.ca.gov/system/files/attachments/press-docs/SB%20478%20FAQ%20%28B%29.pdf',
    'Read for two states only.',
  ),
  unproven(
    'company.keepTimes',
    'https://irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records',
    'Read in a search result only. Some states ask for four years.',
  ),
  proven(
    'company.logTime',
    'https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records',
    'Seven years is the longest it names.',
  ),
  unproven(
    'company.withdrawal',
    null,
    'The federal rule for a sale at the door. States can give more.',
  ),
  proven(
    'company.withdrawal.byRegion.TX',
    'https://www.tdlr.texas.gov/media/pdf/RSR-at-a-glance.pdf',
  ),
  unproven(
    'energy.gridCompanies',
    null,
    'The large utilities of six states, from common knowledge. Others are typed.',
  ),
  unproven('payments.financing', null, 'The ways in common use.'),
  proven(
    'privacy.requestsByRegion.CA',
    'https://cppa.ca.gov/faq.html',
    'Only for companies over a size: 28,488,750 USD of sales, or the data of 100,000 people.',
  ),
  unproven('privacy.requestsByRegion.TX', null, '45 days: to be read in the law of Texas.'),
  unproven('privacy.leadKeep', null, 'A start value of 24 months.'),
];
