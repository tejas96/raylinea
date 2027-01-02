import type { FactLine } from './line';

/** What is known of a customer, the house and the wish. A later part asks by these names. */
export const LEAD_FACTS = {
  'customer.name': { kind: 'text' },
  'customer.type': { kind: 'oneOf', options: 'customerTypes' },
  'customer.language': { kind: 'oneOf', options: 'languages' },
  'lead.source': { kind: 'oneOf', options: 'sources' },
  'lead.stage': { kind: 'oneOf', options: 'stages' },
  'lead.outcome': { kind: 'oneOf', options: ['open', 'won', 'lost'] },
  'lead.owner': { kind: 'oneOf', options: 'members' },
  'lead.designer': { kind: 'oneOf', options: 'members' },
  'lead.partner': { kind: 'oneOf', options: 'members' },
  'lead.value': { kind: 'money' },
  'lead.size': { kind: 'number' },
  'lead.arrivedAt': { kind: 'date' },
  'lead.lastTalkAt': { kind: 'date' },
  'lead.pays': { kind: 'oneOf', options: 'financing' },
  'site.region': { kind: 'oneOf', options: 'regions' },
  'site.city': { kind: 'text' },
  'site.postCode': { kind: 'text' },
  'connection.gridCompany': { kind: 'text' },
  'connection.load': { kind: 'number' },
  'connection.yearlyUse': { kind: 'number', unit: 'kWh' },
} as const satisfies Readonly<Record<string, FactLine>>;
