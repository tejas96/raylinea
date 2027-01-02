/** What a bill of this market says of a connection, beside the use. */
export const CONNECTION_FACTS = [
  'gridCompany',
  'accountNumber',
  'meterNumber',
  'tariff',
  'phases',
  'load',
] as const;
export type ConnectionFact = (typeof CONNECTION_FACTS)[number];

/** How people there know what they use: from a bill of a month, one of a year, or twelve months side by side. */
export const USE_KINDS = ['month', 'year', 'twelveMonths'] as const;
export type UseKind = (typeof USE_KINDS)[number];

export interface GridCompany {
  /** As the bill writes it, in every language. Stored as it is. */
  readonly name: string;
  /** The codes of the regions that it serves. */
  readonly regions: readonly string[];
}

/** `pack.energy`: the connection of a house to the grid, as the people of this market know it. */
export interface EnergyPack {
  readonly asks: readonly ConnectionFact[];
  /** The ones we know. A region without one in the list has one all the same: it is typed then. */
  readonly gridCompanies: readonly GridCompany[];
  readonly useIs: UseKind;
}

/** What a pack stored before this key is read with: the plain questions, and no names. */
export const NO_ENERGY: EnergyPack = {
  asks: ['gridCompany', 'accountNumber', 'meterNumber', 'tariff', 'phases', 'load'],
  gridCompanies: [],
  useIs: 'month',
};
