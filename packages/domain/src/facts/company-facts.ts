import type { FactLine } from './line';

export const COMPANY_FACTS = {
  'company.name': { kind: 'text' },
  'company.market': { kind: 'oneOf', options: 'markets' },
  'company.region': { kind: 'oneOf', options: 'regions' },
  'company.city': { kind: 'text' },
  'company.postCode': { kind: 'text' },
  'company.phone': { kind: 'text' },
  'company.email': { kind: 'text' },
  'company.hasTaxNumber': { kind: 'yesNo' },
} as const satisfies Readonly<Record<string, FactLine>>;
