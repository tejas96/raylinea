import {
  type CompanyCard,
  companyCardSchema,
  type DealCard,
  dealCardSchema,
  type ProposalDefaults,
  proposalDefaultsSchema,
} from '@raylinea/contracts';
import { theme } from '@raylinea/theme';

/** The one company, its people and its customers, by the ids of the product that this page plays. */
export const TEST_COMPANY = 'test-company';
export const TEST_PEOPLE = [
  { ref: 'editor', name: 'Meera Editor', access: 'editor', seesAll: true },
  { ref: 'viewer', name: 'Vijay Viewer', access: 'viewer', seesAll: true },
  { ref: 'own-deals', name: 'Omkar Own Deals', access: 'editor', seesAll: false },
] as const;
export type TestPerson = (typeof TEST_PEOPLE)[number]['ref'];

/** One roof in Sangli, and where the same site is after the product moved it. */
const PLACE = { latitude: 16.8524, longitude: 74.5815 };
const MOVED = { latitude: 16.9, longitude: 74.6 };

export const TEST_DEALS = [
  { ref: 'deal-1', name: 'Asha Patil', phone: '+919800000001', owner: 'editor' },
  { ref: 'deal-2', name: 'Ravi Kumar', phone: '+919800000002', owner: 'own-deals' },
] as const;
export type TestDeal = (typeof TEST_DEALS)[number]['ref'];

/** What the page can change, as a product's own people would. */
export interface TestChoices {
  readonly paused: boolean;
  readonly moved: boolean;
  /** The company's own colour, terms and payment plans; the standard ones without it. */
  readonly ownDefaults: boolean;
}

/** `number` only ever grows, so the studio takes each card that this page sends. */
export const companyCardOf = (number: number, { paused, ownDefaults }: TestChoices): CompanyCard =>
  companyCardSchema.parse({
    number,
    name: 'Test Solar',
    city: 'Pune',
    country: 'IN',
    timeZone: 'Asia/Kolkata',
    language: 'en',
    paused,
    people: TEST_PEOPLE,
    brandColour: ownDefaults ? theme.brand.teal : null,
  });

export const proposalDefaultsOf = (
  number: number,
  { ownDefaults }: TestChoices,
): ProposalDefaults =>
  proposalDefaultsSchema.parse(
    ownDefaults
      ? {
          number,
          about: 'Test Solar has put panels on roofs since 2012.',
          installedKw: 4200,
          happyCustomers: 640,
          citiesServed: 9,
          coverPicture: { kind: 'platform', key: 'factory' },
          terms: {
            version: 1,
            blocks: [{ type: 'p', spans: [{ text: 'Our price holds for 15 days.' }] }],
          },
          timeline: [
            { name: 'Survey', description: 'We measure the roof.' },
            { name: 'Work', description: 'We put up the panels.' },
          ],
          paymentPlans: [
            {
              name: 'Half and half',
              parts: [
                { label: 'Advance', percent: '50.00', dueOnStage: 'won' },
                { label: 'When it runs', percent: '50.00', dueOnStage: 'commissioned' },
              ],
            },
          ],
        }
      : { number },
  );

export function dealCardOf(number: number, ref: TestDeal, { moved }: TestChoices): DealCard {
  const deal = TEST_DEALS.find((row) => row.ref === ref) ?? TEST_DEALS[0];
  return dealCardSchema.parse({
    number,
    state: 'open',
    customer: { ref: `customer-${deal.ref}`, name: deal.name, phone: deal.phone, city: 'Sangli' },
    site: {
      address: 'B Industrial Estate, Sangli',
      area: { area: 'IN-MH', district: 'Sangli' },
      place: moved ? MOVED : PLACE,
      phase: 'three',
      loadKw: 10,
      roofType: 'rcc_flat',
    },
    segment: 'residential',
    monthlyBill: '3500',
    owner: deal.owner,
  });
}
