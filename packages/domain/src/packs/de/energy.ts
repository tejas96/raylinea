import type { EnergyPack } from '../../energy/pack';

/* More than 800 companies run a grid: the customer reads theirs off the bill. */
export const DE_ENERGY: EnergyPack = {
  asks: ['gridCompany', 'meterNumber', 'phases'],
  gridCompanies: [],
  useIs: 'year',
};
