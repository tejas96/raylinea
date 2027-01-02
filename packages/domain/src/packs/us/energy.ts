import type { EnergyPack } from '../../energy/pack';

export const US_ENERGY: EnergyPack = {
  asks: ['gridCompany', 'accountNumber', 'meterNumber', 'tariff', 'phases'],
  gridCompanies: [
    { name: 'PG&E', regions: ['CA'] },
    { name: 'SCE', regions: ['CA'] },
    { name: 'SDG&E', regions: ['CA'] },
    { name: 'LADWP', regions: ['CA'] },
    { name: 'SMUD', regions: ['CA'] },
    { name: 'Con Edison', regions: ['NY'] },
    { name: 'National Grid', regions: ['NY', 'MA'] },
    { name: 'NYSEG', regions: ['NY'] },
    { name: 'RG&E', regions: ['NY'] },
    { name: 'Central Hudson', regions: ['NY'] },
    { name: 'Orange & Rockland', regions: ['NY'] },
    { name: 'PSEG Long Island', regions: ['NY'] },
    { name: 'FPL', regions: ['FL'] },
    { name: 'Duke Energy', regions: ['FL', 'NC', 'SC'] },
    { name: 'Tampa Electric', regions: ['FL'] },
    { name: 'Oncor', regions: ['TX'] },
    { name: 'CenterPoint Energy', regions: ['TX'] },
    { name: 'AEP Texas', regions: ['TX'] },
    { name: 'TNMP', regions: ['TX'] },
  ],
  useIs: 'twelveMonths',
};
